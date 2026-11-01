// Agrupamentos novos para a ligação: em vez de aceitar as linhas que vêm prontas dos blocos, junta as máquinas de
// origem em linhas de `a` máquinas (inteiro, ou k + 1/2 e k + 1/3: uma máquina dividida por um Splitter de 2 ou 3
// entre as linhas vizinhas) e as de destino em linhas de `b`, e dá uma nota rápida (sem simulação) a cada um.
// O computePlan avalia de verdade só os melhores.
import { t, fmt } from '../i18n/index.js';
import { EPS, summarizeRates } from './belts.js';

// Uma linha comprida a mais (de origem ou de destino) custa como 2 peças: é esteira que atravessa entre as etapas.
// Linha de resto (menor que as outras) é só desempate: módulos iguais são mais fáceis de copiar.
export const LINE_COST = 2, REST_COST = 0.1;
const MAX = 4, MAX_LINES = 60;

const r4 = v => Math.round(v * 1e4) / 1e4;

// Tamanhos o mais iguais possível: n máquinas em linhas de no máximo `max`.
function evenSizes(n, max) {
  if (n <= 0) return [];
  const k = Math.ceil(n / max - EPS), q = Math.floor(n / k), big = n - q * k;
  return Array.from({ length: k }, (_, i) => (i < big ? q + 1 : q));
}

const line = (machines, rate, partial, share) => ({
  machines, rate: machines * rate, partial, comp: [{ gi: 0, count: machines, rate }], ...(share ? { share } : {}),
});

function built(lines, info) {
  return { lines, groups: [info], packed: 0, warnings: [], total: lines.reduce((s, l) => s + l.rate, 0) };
}

const sideInfo = (g, extra) => ({
  gi: 0, continuous: false, N: g.N, n: g.N, clock: g.clock, perMachine: g.rate, eff: g.rate, nominal: g.nominal, ...extra,
});

// Origem em linhas de a = k + 1/q (q = 1: inteiro). Uma unidade são q linhas que dividem uma máquina (q·k + 1).
function srcLines(g, k, q, cap) {
  const aMax = Math.floor(cap / g.rate + EPS), a = k + (q > 1 ? 1 / q : 0);
  const unitM = q > 1 ? q * k + 1 : k, units = Math.floor(g.N / unitM + EPS);
  if (!units) return null;
  const rest = g.N - units * unitM, lines = [];
  for (let i = 0; i < units * (q > 1 ? q : 1); i++) lines.push(line(a, g.rate, false, q > 1 ? q : 0));
  const restSizes = evenSizes(rest, aMax);
  for (const m of restSizes) lines.push(line(m, g.rate, true, 0));
  const sizes = lines.map(l => l.machines);
  return {
    a, q, k, units, shared: q > 1 ? units : 0,
    built: built(lines, sideInfo(g, {
      perLine: a, fullLines: lines.length - restSizes.length, lineRate: a * g.rate, rem: rest, sizes,
      regroup: { a, q, k, units, rest },
    })),
  };
}

// Destino em linhas de b (o resto em linhas iguais) ou em `count` linhas iguais.
function dstLines(g, cap, b, count) {
  const bMax = Math.floor(cap / g.rate + EPS);
  let sizes;
  if (count) {
    sizes = evenSizes(g.N, Math.ceil(g.N / count - EPS));
    if (sizes[0] > bMax) return null;
  } else {
    if (b < 1 || b > bMax) return null;
    const full = Math.floor(g.N / b + EPS);
    if (!full) return null;
    sizes = Array(full).fill(b).concat(evenSizes(g.N - full * b, bMax));
  }
  const top = sizes[0], lines = sizes.map(m => line(m, g.rate, m !== top, 0));
  const fullLines = sizes.filter(m => m === top).length;
  return built(lines, sideInfo(g, { perLine: top, fullLines, lineRate: top * g.rate, rem: g.N - fullLines * top, sizes }));
}

const sig = (s, d) => [s, d].map(b => b.lines.map(l => r4(l.rate)).sort((x, y) => y - x).join(',')).join('|');
// Linhas iguais: mesma taxa e mesmo número de máquinas (a origem contínua tem machines 0 em todas).
const uniform = b => b.lines.every(l => l.machines === b.lines[0].machines && Math.abs(l.rate - b.lines[0].rate) < 1e-6);

// Pareando linha a linha (as maiores com as maiores): quanto o destino recebe só ligando direto.
function servedDirect(s, d) {
  const a = s.lines.map(l => l.rate).sort((x, y) => y - x), b = d.lines.map(l => l.rate).sort((x, y) => y - x);
  let sum = 0;
  for (let i = 0; i < Math.min(a.length, b.length); i++) sum += Math.min(a[i], b[i]);
  return sum;
}

// src, dst: { N, rate, nominal, clock } (N máquinas inteiras a `rate` cada; nominal a 100 %) ou null (lado fixo:
// usa opts.baseSrc / opts.baseDst, as linhas do buildLines). Devolve os `max` melhores pela nota rápida.
export function regroupCandidates(src, dst, cap, opts = {}) {
  const { baseSrc = null, baseDst = null, max = MAX, maxLines = MAX_LINES } = opts;
  if ((!src && !dst) || (!src && !baseSrc) || (!dst && !baseDst)) return [];
  const seen = new Set();
  if (baseSrc && baseDst) seen.add(sig(baseSrc, baseDst));
  const out = [];

  // Opções de origem: cada a possível; lado fixo = as linhas base.
  const srcOpts = [];
  if (src) {
    const aMax = Math.floor(cap / src.rate + EPS);
    for (let k = 1; k <= aMax; k++) {
      for (const q of [1, 2, 3]) {
        if (q > 1 && (k + 1 / q) * src.rate > cap + EPS) continue;
        const o = srcLines(src, k, q, cap);
        if (o) srcOpts.push({ ...o, tag: `${k}${q === 2 ? 'h' : q === 3 ? 't' : ''}` });
      }
    }
  } else srcOpts.push({ a: null, q: 1, k: 0, units: 0, shared: 0, built: baseSrc, tag: 'b' });

  for (const so of srcOpts) {
    const S = so.built;
    if (S.lines.length > maxLines) continue;
    const dOpts = [];
    if (dst) {
      const L = so.a !== null ? so.a * src.rate : Math.max(...S.lines.map(l => l.rate));
      const b0 = Math.floor(L / dst.rate + EPS);
      for (const b of [b0, b0 + 1]) { const D = dstLines(dst, cap, b); if (D) dOpts.push({ D, b }); }
      const E = dstLines(dst, cap, 0, S.lines.length);
      if (E) dOpts.push({ D: E, b: uniform(E) ? E.lines[0].machines : 'eq' });
    } else dOpts.push({ D: baseDst, b: null });
    for (const { D, b } of dOpts) {
      if (D.lines.length > maxLines) continue;
      const s = sig(S, D);
      if (seen.has(s)) continue;
      seen.add(s);
      const restless = so.a !== null ? so.built.groups[0].rem === 0 : uniform(S);
      const L = so.a !== null ? so.a * src.rate : S.lines[0].rate;
      const exactClock = dst && restless && typeof b === 'number' && uniform(D) && dst.nominal > 0 ? r4(100 * L / (b * dst.nominal)) : null;
      out.push({
        key: `r${so.tag}x${b ?? 'b'}`, src: S, dst: D, shared: so.shared, a: so.a, q: so.q, b, units: so.units, exactClock,
        rest: [...S.lines, ...D.lines].filter(l => l.partial).length,
        score: [servedDirect(S, D), so.shared + LINE_COST * (S.lines.length + D.lines.length)],
      });
    }
  }
  out.sort((x, y) => (Math.abs(y.score[0] - x.score[0]) > 0.05 ? y.score[0] - x.score[0] : x.score[1] - y.score[1]));
  return out.slice(0, max);
}

// O clock exato vale a sugestão quando cabe no jogo (1–250 %) e muda de verdade, sem ser um salto (até 10 pontos).
export function clockHint(exact, current) {
  if (typeof exact !== 'number' || !Number.isFinite(exact) || exact < 1 || exact > 250) return null;
  const d = Math.abs(exact - current);
  return d < 0.01 || d > 10 ? null : r4(exact);
}

// O passo a passo da coleta e da distribuição de uma alternativa reagrupada; null no lado que ficou como veio (ou na
// alternativa do agrupamento de hoje): esse lado usa o texto de sempre.
export function regroupSteps(p, a) {
  const r = a && a.regroup;
  if (!r) return { src: null, dst: null };
  const restOf = b => {
    const rest = b.lines.filter(l => l.partial);
    return { rest: rest.reduce((s, l) => s + l.machines, 0), restRates: rest.length ? summarizeRates(rest) : '' };
  };
  let src = null, dst = null;
  if (r.a !== null) {
    const g = a.src.groups[0], full = a.src.lines.filter(l => !l.partial);
    src = t('stepRegroupSrc', {
      N: g.N, q: r.q, k: Math.floor(r.a), units: r.units, unitM: r.q > 1 ? r.q * Math.floor(r.a) + 1 : Math.floor(r.a),
      lines: full.length, rate: fmt(r.a * g.perMachine), ...restOf(a.src),
    });
  }
  if (r.b !== null) {
    const g = a.dst.groups[0], top = a.dst.lines[0];
    dst = t('stepRegroupDst', { M: g.N, lines: a.dst.lines.filter(l => !l.partial).length, b: top.machines, rate: fmt(top.rate), ...restOf(a.dst) });
  }
  return { src, dst };
}
