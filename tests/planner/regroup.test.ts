// A Fábrica com a ligação escolhendo o agrupamento: a fábrica real que motivou (42 refinarias de Polymer Resin com
// "Por linha 10" → 96 Residual Plastic a 95 %).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import game from '../../src/planner/data/game.json' with { type: 'json' };
import type { GameData } from '../../src/planner/model/types.ts';
import { decodeFactory } from '../../src/planner/model/factorystate.ts';
import { solveFactory } from '../../src/planner/model/solve.ts';
import { altPieces, meioFor, meioHash, meioInput, meioPlan } from '../../src/planner/model/meio.ts';
import { meioResult } from '../../src/planner/model/meioresult.ts';
import { flowView } from '../../src/planner/model/ligacao.ts';
import { chipLabel } from '../../src/planner/model/chip.ts';
import { decodeShare } from '../../src/logic/index.js';

const data = game as GameData;
const petrobras = () => {
  const f = decodeFactory(fs.readFileSync(new URL('./fixtures/petrobras.txt', import.meta.url), 'utf8').trim(), data);
  assert.ok(f, 'a fábrica do link abre');
  // Sem a montagem que o dono tinha escolhido (o balancer), para ver a recomendada.
  return { ...f!, alts: {} };
};

test('reagrupar na Fábrica: Polymer Resin 42 → 96 recomenda os módulos 3,5 → 8', () => {
  const f = petrobras(), flow = solveFactory(f, data), m = meioFor(f, 'l4');
  const inp = meioInput(m, f, flow, data);
  assert.deepEqual(inp.regroup, { src: true, dst: true });
  const p = meioPlan(m, f, flow, data);
  assert.ok(p.alternatives[0].key.startsWith('r3hx8:'), `primeira: ${p.alternatives[0].key}`);
});

test('reagrupar na Fábrica: o resultado leve, o mapa e o chip usam as linhas da alternativa', () => {
  const f = petrobras(), flow = solveFactory(f, data), m = meioFor(f, 'l4');
  const r = meioResult(m, f, flow, data);
  const a = r.plan.alternatives[0];
  assert.equal(a.src?.lines.length, 12);
  assert.equal(a.dst?.lines.length, 12);
  assert.equal(a.regroup?.shared, 6);
  const geo = r.geos[a.key];
  assert.equal(geo.ins.length, 12);
  assert.ok(geo.ins.every(q => q.stage === 's2'));
  assert.ok(geo.outs.filter(q => !q.extra).every(q => q.stage === 's5'));
  const chip = chipLabel(m, r, f.alts, flow, data);
  assert.equal(chip.nS, 12);
  assert.equal(chip.nD, 12);
});

test('reagrupar na Fábrica: o modal explica a montagem e sugere o clock do destino', () => {
  const f = petrobras(), flow = solveFactory(f, data), m = meioFor(f, 'l4');
  const key = meioPlan(m, f, flow, data).alternatives[0].key;
  const v = flowView(m, f, flow, data, key);
  assert.ok(v.steps.length >= 2);
  assert.ok(v.steps[0].includes('Splitter'), v.steps[0]);
  assert.equal(v.clock?.block, 's5');
  assert.ok(Math.abs((v.clock?.exact ?? 0) - 94.7917) < 1e-3);
});

test('reagrupar na Fábrica: vários produtores do mesmo item não reagrupam a origem', () => {
  const f = petrobras(), flow = solveFactory(f, data), m = meioFor(f, 'l14');
  assert.ok(m.producers.length > 1);
  assert.deepEqual(meioInput(m, f, flow, data).regroup, { src: false, dst: true });
});

test('reagrupar na Fábrica: o link do Balancer pede para reagrupar', () => {
  const f = petrobras(), flow = solveFactory(f, data), m = meioFor(f, 'l4');
  const url = meioHash(m, f, flow, data);
  assert.deepEqual(decodeShare(url.slice(3))?.regroup, { src: true, dst: true });
});

test('reagrupar na Fábrica: o modal não repete o aviso do lado que a montagem reagrupou, e conta os Splitters da máquina dividida', () => {
  const f = petrobras(), flow = solveFactory(f, data), m = meioFor(f, 'l4');
  const p = meioPlan(m, f, flow, data), key = p.alternatives[0].key;
  const v = flowView(m, f, flow, data, key);
  assert.ok(!v.warnings.some(w => w.includes('1.300')), v.warnings.join(' | '));
  const base = p.alternatives.find(a => !a.regroup)!;
  assert.ok(flowView(m, f, flow, data, base.key).warnings.some(w => w.includes('1.300')));
  const r = meioResult(m, f, flow, data);
  assert.equal(altPieces(r.plan.alternatives[0], r.geos[key]).splitters, 6);
});

test('reagrupar no Balancer: o "por linha" digitado depois tira o pedido da Fábrica daquele lado', async () => {
  const M = await import('../../src/balancer/model.ts');
  const inp = { ...M.defaults(), regroup: { src: true, dst: true } };
  const ed = M.editInputs(inp, 'src', 0, 'per', '6');
  assert.deepEqual(ed.regroup, { src: false, dst: true });
  assert.equal(M.readInput(ed, []).input.regroup.src, false);
  assert.equal(M.readInput(ed, []).input.regroup.dst, true);
  assert.equal(M.nextStage(inp).regroup, undefined);
});

test('reagrupar na Fábrica: o link leva o que a Fábrica pode reagrupar, lado por lado', () => {
  const f = petrobras(), flow = solveFactory(f, data);
  assert.deepEqual(decodeShare(meioHash(meioFor(f, 'l14'), f, flow, data).slice(3))?.regroup, { src: false, dst: true });
});
