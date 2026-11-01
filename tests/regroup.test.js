// Agrupamentos candidatos da ligação (src/logic/regroup.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { regroupCandidates, clockHint, buildLines } from '../src/logic/index.js';

const close = (a, b, msg) => assert.ok(Math.abs(a - b) < 1e-3, `${msg || ''} ${a} ≈ ${b}`);
const REAL_SRC = { N: 42, rate: 130, nominal: 130, clock: 1 };
const REAL_DST = { N: 96, rate: 56.875, nominal: 60, clock: 0.947917 };
const machines = b => b.lines.reduce((s, l) => s + l.machines, 0);

test('caso real: 42 × 130 → 96 × 56,875, Mk4 tem r3hx8 com 12 linhas de 455 → 12 de 8, 6 splitters', () => {
  const gs = regroupCandidates(REAL_SRC, REAL_DST, 480, {});
  const g = gs.find(x => x.key === 'r3hx8');
  assert.ok(g, `r3hx8 entre os melhores (tem: ${gs.map(x => x.key).join(', ')})`);
  assert.equal(g.src.lines.length, 12);
  for (const l of g.src.lines) { close(l.rate, 455); assert.equal(l.machines, 3.5); assert.equal(l.share, 2); }
  assert.equal(g.dst.lines.length, 12);
  for (const l of g.dst.lines) assert.equal(l.machines, 8);
  assert.equal(g.shared, 6);
  close(g.exactClock, 94.7917);
});

test('caso 1: 42 × 65 → 60 × 40 tem r7x10 (6 × 455 → 6 × 10)', () => {
  const gs = regroupCandidates({ N: 42, rate: 65, nominal: 65, clock: 1 }, { N: 60, rate: 40, nominal: 40, clock: 1 }, 480, {});
  const g = gs.find(x => x.key === 'r7x10');
  assert.ok(g, `r7x10 (tem: ${gs.map(x => x.key).join(', ')})`);
  assert.equal(g.src.lines.length, 6);
  assert.equal(g.dst.lines.length, 6);
  assert.equal(g.shared, 0);
});

test('nenhum agrupamento passa da esteira', () => {
  const cases = [[REAL_SRC, REAL_DST, 480], [{ N: 17, rate: 45, nominal: 45, clock: 1 }, { N: 31, rate: 22.5, nominal: 22.5, clock: 1 }, 270],
    [{ N: 9, rate: 200, nominal: 200, clock: 1 }, { N: 25, rate: 60, nominal: 60, clock: 1 }, 780]];
  for (const [s, d, cap] of cases) {
    for (const g of regroupCandidates(s, d, cap, {})) {
      for (const l of [...g.src.lines, ...g.dst.lines]) assert.ok(l.rate <= cap + 1e-6, `${g.key}: ${l.rate} > ${cap}`);
    }
  }
});

test('conserva máquinas', () => {
  for (const g of regroupCandidates(REAL_SRC, REAL_DST, 480, {})) {
    close(machines(g.src), 42, `${g.key} origem`);
    close(machines(g.dst), 96, `${g.key} destino`);
  }
});

test('lado null usa as linhas base', () => {
  const baseSrc = buildLines([{ driver: 'machines', count: 42, nominal: 130, per: 3 }], 480);
  const gs = regroupCandidates(null, REAL_DST, 480, { baseSrc });
  assert.ok(gs.length > 0);
  for (const g of gs) assert.equal(g.src, baseSrc);
});

test('item barato não explode', () => {
  const t0 = performance.now();
  const gs = regroupCandidates({ N: 300, rate: 7.5, nominal: 7.5, clock: 1 }, { N: 200, rate: 11.25, nominal: 11.25, clock: 1 }, 1200, {});
  assert.ok(performance.now() - t0 < 200, 'menos de 200 ms');
  assert.ok(gs.length <= 4);
  for (const g of gs) assert.ok(g.src.lines.length <= 60 && g.dst.lines.length <= 60, g.key);
});

test('clockHint: só sugere o que muda de verdade e cabe no jogo', () => {
  assert.equal(clockHint(94.79167, 95), 94.7917);
  assert.equal(clockHint(95, 95), null);
  assert.equal(clockHint(80, 95), null);
  assert.equal(clockHint(260, 255), null);
});

test('clock exato só quando todas as linhas dos dois lados fecham (sem resto, mesma taxa)', () => {
  const gs = regroupCandidates({ N: 42, rate: 65, nominal: 65, clock: 1 }, { N: 60, rate: 40, nominal: 40, clock: 1 }, 480, {});
  const r11 = regroupCandidates({ N: 42, rate: 65, nominal: 65, clock: 1 }, { N: 60, rate: 40, nominal: 40, clock: 1 }, 480, { max: 99 }).find(g => g.key === 'r7x11');
  assert.ok(r11, 'r7x11 existe');
  assert.equal(r11.exactClock, null, '5 × 11 + 1 × 5: a linha de 5 não fecha');
  assert.ok(gs.length);
  // Origem contínua: linhas com machines 0 mas taxas diferentes não são iguais.
  const baseSrc = buildLines([{ driver: 'total', total: 1290 }], 480);
  for (const g of regroupCandidates(null, { N: 30, rate: 42, nominal: 42, clock: 1 }, 480, { baseSrc, max: 99 })) assert.equal(g.exactClock, null, g.key);
});
