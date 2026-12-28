import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import game from '../../src/planner/data/game.json' with { type: 'json' };
import type { Factory, GameData } from '../../src/planner/model/types.ts';
import { solveFactory } from '../../src/planner/model/solve.ts';
import { meiosOf } from '../../src/planner/model/factory.ts';
import { meioFor } from '../../src/planner/model/meio.ts';
import { decodeFactory, exampleFactory } from '../../src/planner/model/factorystate.ts';
import { meioResult, type MeioResult } from '../../src/planner/model/meioresult.ts';
import { flowView } from '../../src/planner/model/ligacao.ts';
import { stagePieces } from '../../src/planner/model/layout.ts';
import { solvedStage } from '../../src/planner/model/solved.ts';
import { PART, buildOrder, buildParts, buildPlan, cleanDone, listLines, nextStep, putDone, type BuildStep } from '../../src/planner/model/build.ts';
import { vf } from './fixtures.ts';

const data = game as unknown as GameData;
const plan = (f: Factory) => {
  const flow = solveFactory(f, data), rs = new Map<string, MeioResult | null>(meiosOf(f).map(m => [m.id, meioResult(m, f, flow, data)]));
  return { flow, rs, groups: buildPlan(f, flow, rs, data) };
};
const of = <K extends BuildStep['kind']>(ss: BuildStep[], k: K) => ss.filter((s): s is Extract<BuildStep, { kind: K }> => s.kind === k);
// 42 refinarias de Pure Iron (65/min) → 60 fundições (40/min), o caso 1.
const caso1 = (): Factory => ({
  v: 2, links: [{ id: 'l1', item: 'Desc_IronIngot_C', from: 'a', to: 'b' }],
  blocks: [
    { id: 'b', kind: 'recipe', recipe: 'Recipe_Alternate_IngotSteel_1_C', clock: 100, perRow: 12, tiers: {}, limits: { machines: 60 } },
    { id: 'a', kind: 'recipe', recipe: 'Recipe_Alternate_PureIronIngot_C', clock: 100, perRow: 7, tiers: {}, limits: { machines: 42 } },
  ],
});

test('ordem: quem alimenta vem antes; loop não trava', () => {
  assert.deepEqual(buildOrder(vf()), ['m1', 's1', 's2', 's3', 's4', 's5']);
  assert.deepEqual(buildOrder(caso1()), ['a', 'b']);
  const f = caso1();
  f.links.push({ id: 'l2', item: 'x', from: 'b', to: 'a' });
  assert.deepEqual(buildOrder(f).sort(), ['a', 'b']);
});

test('caso 1: 6 fileiras de 7 Refineries, 36 Mergers, depois a fundição com 55 Splitters e a ligação', () => {
  const { groups } = plan(caso1());
  assert.deepEqual(groups.map(g => g.block ?? 'lig'), ['a', 'b', 'lig']);
  const rows = of(groups[0].steps, 'row');
  assert.deepEqual(rows.map(r => r.machines), [7, 7, 7, 7, 7, 7]);
  assert.deepEqual([rows[0].pitch, rows[0].w, rows[0].clock], [10, 70, 100]);
  const out = of(groups[0].steps, 'belt').find(s => s.side === 'out')!;
  assert.equal(out.build[PART.merger], 36);
  assert.deepEqual(out.lines, [{ count: 6, machines: 7, rate: 455, exit: 'end' }]);
  const water = of(groups[0].steps, 'belt').find(s => s.fluid)!;
  assert.equal(water.build[PART.junction], 36);
  assert.ok(Math.abs(water.outside! - 2400 / 65 * 20) < 1e-6);   // o que ela gasta de fato: a fundição só puxa 2.400
  const iron = of(groups[1].steps, 'belt').find(s => s.item === 'Desc_IronIngot_C')!;
  assert.equal(iron.build[PART.splitter], 55);
  assert.equal(iron.outside, null);
  assert.ok(of(groups[2].steps, 'link')[0].ready);
});

test('peças das linhas = peças do arranjo, nos três modelos', () => {
  for (const kind of ['simple', 'backToBack', 'center'] as const) {
    const f = caso1();
    const a = f.blocks[1];
    if (a.kind !== 'recipe') throw new Error();
    a.layout = { kind };
    const { flow, groups } = plan(f), p = stagePieces(solvedStage(a, flow.blocks.a), data);
    const belts = of(groups[0].steps, 'belt').filter(s => !s.fluid && !s.regrouped);
    const sum = (side: 'in' | 'out') => belts.filter(s => s.side === side).reduce((n, s) => n + s.pieces, 0);
    assert.deepEqual([sum('in'), sum('out')], [p.splitters, p.mergers], kind);
  }
});

test('montagem reagrupada: as fileiras seguem as linhas da ligação', () => {
  // A fábrica do link (42 Polymer Resin → 96 Residual Plastic), sem a montagem que o dono tinha escolhido.
  const f: Factory = { ...decodeFactory(fs.readFileSync(new URL('./fixtures/petrobras.txt', import.meta.url), 'utf8').trim(), data)!, alts: {} };
  const { rs, groups } = plan(f), r = rs.get(meioFor(f, 'l4').id)!;
  const alt = r.plan.alternatives[0];
  assert.ok(alt.regroup, 'esperava a reagrupada na frente');
  const out = of(groups.find(g => g.block === 's2')!.steps, 'belt').find(s => s.side === 'out' && s.item === 'Desc_PolymerResin_C')!;
  assert.equal(out.regrouped, r.id);
  assert.equal(out.pieces, alt.collectMergers);
  assert.equal(out.lines[0].machines, 3.5);
});

test('peças para levar: custo do jogo vezes a quantidade', () => {
  const row = of(plan(caso1()).groups[0].steps, 'row')[0];
  const p = buildParts([row], data);
  assert.deepEqual(p.builds, [{ id: 'Build_OilRefinery_C', count: 7 }]);
  assert.deepEqual(Object.fromEntries(p.items.map(x => [x.item, x.amount])),
    { Desc_SteelPipe_C: 210, Desc_CopperSheet_C: 140, Desc_Motor_C: 70, Desc_SteelPlateReinforced_C: 70 });
});

test('todo prédio que um passo pede tem custo', () => {
  for (const id of [...Object.keys(data.buildings), ...Object.keys(data.extractors), ...Object.keys(data.generators!), ...Object.values(PART)]) {
    const c = data.costs![id];
    assert.ok(c?.name && c.parts.length, id);
    for (const p of c.parts) assert.ok(data.items[p.item] && p.amount > 0, id);
  }
});

test('chaves únicas; mudar a quantidade troca só a chave do que mudou', () => {
  const keys = (f: Factory) => plan(f).groups.flatMap(g => g.steps.map(s => s.key));
  for (const f of [caso1(), vf(), exampleFactory(data)]) { const k = keys(f); assert.equal(new Set(k).size, k.length); }
  const f = caso1(), before = keys(f), b = f.blocks[0];
  if (b.kind !== 'recipe') throw new Error();
  b.clock = 90;
  const after = new Set(keys(f));
  assert.ok(before.filter(k => k.startsWith('a|')).every(k => after.has(k)));
  assert.ok(before.filter(k => k.startsWith('b|row')).every(k => !after.has(k)));
});

test('sem limite e ligação calculando: não quebra e avisa', () => {
  const f = caso1();
  for (const b of f.blocks) if (b.kind === 'recipe') delete b.limits;
  const flow = solveFactory(f, data), g = buildPlan(f, flow, new Map(meiosOf(f).map(m => [m.id, null])), data);
  assert.equal(of(g[0].steps, 'row')[0].note, 'unbounded');
  assert.equal(of(g[2].steps, 'link')[0].ready, false);
  assert.doesNotThrow(() => buildPlan(f, { blocks: {}, links: {}, deadlock: [], converged: true, iterations: 0 }, new Map(), data));
});

test('texto da ligação: só a ligação, sem repetir as fileiras', () => {
  const f = caso1(), { flow, rs } = plan(f), m = meiosOf(f)[0];
  const alt = rs.get(m.id)!.plan.alternatives.find(a => !a.regroup)!;
  const v = flowView(m, f, flow, data, alt.key);
  assert.ok(v.build.length > 0);
  assert.ok(v.build.every(s => !/42 máquinas|60 máquinas/.test(s)), v.build.join('\n'));
});

test('próximo passo e o que foi feito', () => {
  const ss = plan(caso1()).groups.flatMap(g => g.steps), k = ss.map(s => s.key);
  assert.equal(nextStep(ss, new Set(), null), k[0]);
  assert.equal(nextStep(ss, new Set([k[0], k[1]]), k[0]), k[2]);
  assert.equal(nextStep(ss, new Set(k.slice(1)), k[k.length - 1]), k[0]);
  assert.equal(nextStep(ss, new Set(k), k[0]), null);
  assert.equal(nextStep([], new Set(), null), null);
  assert.deepEqual(cleanDone('x'), {});
  assert.deepEqual(cleanDone({ a: ['1', 2, '1'], b: 3 }), { a: ['1'] });
  assert.deepEqual(putDone({ a: ['1'], old: ['2'] }, 'b', ['3'], ['a', 'b']), { a: ['1'], b: ['3'] });
  assert.deepEqual(putDone({ a: ['1'] }, 'a', [], ['a']), {});
});

test('lista: as fileiras de um bloco numa linha só, sem perder passo', () => {
  const steps = plan(caso1()).groups[0].steps, lines = listLines(steps);
  assert.equal(lines[0].length, 6);
  assert.ok(lines.slice(1).every(l => l.length === 1 && l[0].kind !== 'row'));
  assert.deepEqual(lines.flat(), steps);
  assert.deepEqual(listLines([]), []);
});

test('passo a passo: destinos ligados direto e cheios viram um passo só', () => {
  const f = caso1(), { rs } = plan(f), m = meiosOf(f)[0], p = rs.get(m.id)!.plan;
  const a = p.alternatives.find(x => x.regroup && x.key.endsWith(':direto'));
  if (!a) return assert.fail('sem a reagrupada direta');
  const v = flowView(m, f, plan(f).flow, data, a.key);
  assert.equal(v.build.filter(s => s.includes(' → D')).length, 1, v.build.join('\n'));
});
