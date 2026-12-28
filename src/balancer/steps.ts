// O passo a passo do plano em texto, sem React: a página Balancer, e o modo construção da Fábrica (no worker).
import { t, srcTag, dstTag, fmt } from '../i18n/index.js';
import { sizeParts, lineComp, describeTree, designName, planFor, regroupSteps, clockHint } from '../logic/index.js';

/* eslint-disable @typescript-eslint/no-explicit-any -- o plano vem do computePlan (src/logic, JS, coberto pelos testes) */
type Plan = any;
type Alt = any;
type Line = { id: number };
const O = (l: Line) => srcTag(l.id) as string;
const Dn = (l: Line) => dstTag(l.id) as string;

function groupSteps(side: 'src' | 'dst', built: any, conv: string, fluid: boolean): string[] {
  const note = conv === 'k' ? 'k' : 'k−1';
  const head = t(side === 'src' ? 'headSrc' : 'headDst');
  return built.groups.map((g: any) => {
    const lbl = t('stepLbl', head, built.groups.length > 1 ? g.gi + 1 : null);
    if (g.continuous) return lbl + t(fluid ? 'stepContinuousPipe' : 'stepContinuous', fmt(g.total, 2), g.lines);
    const clk = Math.abs(g.clock - 1) > 1e-4 ? t('stepClock', fmt(g.clock * 100, 2)) : '';
    const per = fmt(g.perMachine, 2);
    if (!g.fullLines) return lbl + t('stepNoFull', g.N, clk, per);
    if (g.balanced && g.fullLines < g.sizes.length) {
      return lbl + t('stepBalanced', { N: g.N, clk, per, lines: g.sizes.length, parts: t('lineParts', sizeParts(g.sizes, g.eff)), src: side === 'src', note, fluid });
    }
    return lbl + t('stepGroup', { N: g.N, clk, per, full: g.fullLines, perLine: g.perLine, lineRate: fmt(g.lineRate), src: side === 'src', note, rem: g.rem, fluid });
  });
}

// O plano de conexão em texto, passo a passo. linkOnly: só a ligação (a coleta e a distribuição de hoje ficam com quem
// monta as fileiras; as reagrupadas, que a ligação escolheu, entram) e sem a sugestão de clock.
export function planSteps(base: Plan, a: Alt, linkOnly = false): string[] {
  const steps: string[] = [];
  const p = planFor(base, a), rs = regroupSteps(base, a);
  const fl = (e: number) => a.sim.flow[e];
  if (rs.src) steps.push(rs.src);
  else if (!linkOnly) steps.push(...groupSteps('src', p.src, p.conv, p.fluid));
  const mixed = p.src.lines.map((l: any, i: number) => ({ ...l, id: i })).filter((l: any) => l.partial && l.comp && l.comp.length > 1);
  if (mixed.length) steps.push(t('stepMixed', mixed.map((l: any) => `${O(l)} = ${lineComp(l)} (${fmt(l.rate)}/min)`).join('; ')));
  if (rs.dst) steps.push(rs.dst);
  else if (!linkOnly) steps.push(...groupSteps('dst', p.dst, p.conv, p.fluid));
  for (const v of a.view.groups) {
    const gr = v.gr, d = gr.division;
    const who = gr.members.map(dstTag).join(', ');
    if (gr.p === 1) steps.push(t('stepDonorWhole', O(gr.donor), who));
    else if (gr.mode === 'direct') steps.push(t('stepDonorDirect', O(gr.donor), fmt(gr.donor.rate), describeTree(d.tree), who));
    else if (gr.mode === 'sink') steps.push(t('stepDonorSink', O(gr.donor), describeTree(d.tree), gr.p, who, d.sink.sinkParts));
    else steps.push(t('stepDonorLoop', O(gr.donor), gr.p, describeTree(d.tree), d.loop.recirculate, who));
  }
  if (a.view.bal) {
    const d = a.view.bal.design;
    steps.push(t('stepBal', a.bal.inputs.map(O).join(', '), d.N, d.M, designName(d), fmt(d.perOut)));
  }
  for (const sv of a.view.splits || []) {
    steps.push(t('stepHeaderSplit', O(sv.sp.line), sv.sp.headers.map((i: number) => a.view.headers[i].h.members.map(Dn).join(' + ')).join(' / '), sv.junctions));
  }
  for (const hv of a.view.headers || []) {
    steps.push(t('stepHeader', hv.h.inputs.map(O).join(' + '), hv.h.members.map(Dn).join(', '), hv.junctions, fmt(hv.inEdges.reduce((s: number, e: number) => s + fl(e), 0))));
  }
  // Destinos cheios por uma linha só, sem peça: um passo para todos os de mesma taxa, em vez de um por linha.
  const same = new Map<string, { at: number; pairs: string[] }>();
  for (const fv of a.view.bal || a.view.headers ? [] : a.view.feeds.slice().sort((x: any, y: any) => x.f.dst.id - y.f.dst.id)) {
    const f = fv.f, ds = a.dests.get(f.dst.id);
    const mains = f.mains.map((l: Line, i: number) => {
      const held = a.sources.get(l.id).held;
      return t('stepMainPass', O(l), fmt(fl(fv.mainEdges[i])), held > 0.05 ? fmt(held) : null);
    }).join(' + ');
    if (f.mains.length === 1 && fv.overflowNode === null && fv.partEdge === null && !fv.inbound.length && ds.short <= 0.05) {
      const rate = fmt(f.dst.rate), pair = `${O(f.mains[0])} → ${Dn(f.dst)}`, g = same.get(rate);
      if (g) g.pairs.push(pair); else same.set(rate, { at: steps.push('') - 1, pairs: [pair] });
      continue;
    }
    let s = t('stepDstHead', Dn(f.dst), fmt(f.dst.rate));
    if (fv.overflowNode !== null) {
      const toD = fv.overflowTo === null ? null : dstTag(fv.overflowTo);
      s += t('stepOverflow', f.mains.map(O).join(' + '), fmt(fl(fv.outEdge)), fmt(fl(fv.overflowTo === null ? fv.sinkEdge : fv.overflowEdge)), toD);
    } else {
      const extras: string[] = [];
      if (fv.partEdge !== null) extras.push(t('stepPartDonor', fmt(fl(fv.partEdge))));
      fv.inbound.forEach((ib: any) => extras.push(t('stepExcessFrom', dstTag(ib.from), fmt(fl(ib.edge)))));
      if (extras.length) s += t('stepMerged', mains, extras.join(' + '), fv.mergers);
      else if (f.mains.length > 1) s += t('stepJoined', mains, fv.mergers);
      else s += t('stepDirect', mains);
    }
    s += ds.short > 0.05 ? t('stepShort', fmt(ds.short)) : t('stepFull');
    steps.push(s);
  }
  for (const [rate, g] of same) steps[g.at] = t('stepDirectMany', g.pairs.join(', '), rate);
  if (a.view.drains.length) {
    const tot = a.view.drains.reduce((acc: number, d: any) => acc + fl(d.sinkEdge), 0);
    steps.push(t('stepDrain', a.view.drains.map((d: any) => O(d.line)).join(', '), a.view.drains.length, fmt(tot)));
  }
  for (const d of a.unfed) steps.push(t('stepUnfed', Dn(d)));
  if (a.view.leftovers.length) {
    const names = a.view.leftovers.map((l: any) => O(l.line)).join(', ');
    const tot = a.view.leftovers.reduce((s: number, l: any) => s + l.line.rate, 0);
    steps.push(t('stepLeftover', names, a.view.leftovers.length, fmt(tot), a.policy));
  }
  // O clock que faz cada linha fechar exato, comparado ao do destino digitado.
  const hint = !linkOnly && a.regroup && clockHint(a.regroup.exactClock, base.dst.groups[0]?.clock * 100);
  if (hint) steps.push(t('regroupClock', fmt(hint, 4)));
  return steps;
}
