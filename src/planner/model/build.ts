// Modo construção: a fábrica em passos marcáveis (colocar cada fileira, ligar cada esteira, montar cada ligação) e as
// peças para levar. Puro, sem texto de tela: a UI traduz (ui/buildtext.ts).
import { arrange, type ArrLine, type Arrangement } from './layout.ts';
import { rowStage } from './solved.ts';
import { extractorRate, meiosOf } from './factory.ts';
import { altPieces, chosenAlt, type Meio } from './meio.ts';
import type { MeioResult } from './meioresult.ts';
import { POWER_EXP } from './portstate.ts';
import type { FlowResult } from './solve.ts';
import { hasRows, type BuildingId, type Factory, type GameData, type ItemId, type LayoutExit, type Purity, type RowBlock, type StageId } from './types.ts';

// O que um passo gasta: prédio (chave de GameData.costs) → quantos.
export type BuildCount = Record<BuildingId, number>;
export const PART = {
  splitter: 'Build_ConveyorAttachmentSplitter_C', merger: 'Build_ConveyorAttachmentMerger_C', smart: 'Build_ConveyorAttachmentSplitterSmart_C',
  junction: 'Build_PipelineJunction_Cross_C', sink: 'Build_ResourceSink_C', container: 'Build_StorageContainerMk1_C', tank: 'Build_PipeStorageTank_C',
} as const;

// Linhas iguais juntas: count linhas de `machines` máquinas, `rate`/min cada.
export interface LineSum { count: number; machines: number; rate: number; exit: LayoutExit }
// key: identifica o passo E o que ele pede; se a fábrica muda (10 máquinas viram 7), a chave muda e o passo volta a
// ficar por fazer.
interface Base { key: string; build: BuildCount }
export type BuildStep = Base & (
  | { kind: 'row'; building: BuildingId; recipe: string | null; fuel: ItemId | null; machines: number; row: number; rows: number; clock: number;
      pitch: number | null; w: number; h: number; mw: number | null; note: 'unbounded' | 'idle' | null }
  | { kind: 'belt'; side: 'in' | 'out'; item: ItemId; fluid: boolean; tier: string; pieces: number; lifts: number; lines: LineSum[];
      outside: number | null;      // entrada sem ligação: quanto precisa chegar de fora
      regrouped: string | null }   // a ligação (id do meio) que mudou estas linhas
  | { kind: 'extract'; building: BuildingId; item: ItemId; purity: Purity | null; count: number; clock: number; rate: number }
  | { kind: 'bring'; item: ItemId; rate: number | null; miner: boolean }
  | { kind: 'outlet'; outlet: 'sink' | 'container' | 'export'; items: { item: ItemId; rate: number | null }[] }
  | { kind: 'link'; meio: string; item: ItemId; ready: boolean;   // ready false: a ligação ainda está calculando
      pieces: { splitters: number; mergers: number; smart: number; sinks: number; junctions: number }; direct: boolean }
);
export interface BuildGroup { id: string; block: StageId | null; meio: Meio | null; steps: BuildStep[] }

const E = 1e-6;
const r2 = (x: number) => Math.round(x * 100) / 100;
const counts = (o: BuildCount): BuildCount => Object.fromEntries(Object.entries(o).filter(([, n]) => n > 0));

// Da matéria-prima ao produto: um bloco só entra depois de quem o alimenta. Num loop, o primeiro que sobrou (na ordem
// da fábrica) dos que esperam menos.
export function buildOrder(f: Factory): StageId[] {
  const need = new Map(f.blocks.map(b => [b.id, new Set<StageId>()]));
  for (const l of f.links) if (l.from !== l.to && need.has(l.from)) need.get(l.to)?.add(l.from);
  const out: StageId[] = [];
  while (need.size) {
    let best: StageId | null = null, n = Infinity;
    for (const [id, s] of need) if (s.size < n) { best = id; n = s.size; if (!n) break; }
    out.push(best!);
    need.delete(best!);
    for (const s of need.values()) s.delete(best!);
  }
  return out;
}

function sumLines(ls: { machines: number; rate: number; exit: LayoutExit }[]): LineSum[] {
  const out: LineSum[] = [];
  for (const l of ls) {
    const same = out.find(x => Math.abs(x.machines - l.machines) < E && Math.abs(x.rate - l.rate) < E && x.exit === l.exit);
    if (same) same.count++; else out.push({ count: 1, machines: l.machines, rate: l.rate, exit: l.exit });
  }
  return out;
}

// Distância de centro a centro das máquinas da fileira; null com uma só ou com vão no meio (elevador).
function rowGeo(a: Arrangement, row: Arrangement['rows'][number]): { pitch: number | null; w: number } {
  const ms = a.geo.pieces.filter(p => p.kind === 'machine' && p.y >= row.y - E && p.y < row.y + row.h - E && p.x >= row.x - E && p.x < row.x + row.w - E);
  const xs = ms.map(p => p.x).sort((u, v) => u - v);
  if (!xs.length) return { pitch: null, w: row.w };
  const d = xs.slice(1).map((x, i) => x - xs[i]);
  return { pitch: d.length && d.every(x => Math.abs(x - d[0]) < E) ? d[0] : null, w: xs[xs.length - 1] - xs[0] + ms[0].w };
}

function rowSteps(b: RowBlock, f: Factory, flow: FlowResult, d: GameData, regroup: Map<string, { meio: string; pieces: number; lines: LineSum[] }>): BuildStep[] {
  const bf = flow.blocks[b.id], { stage, data } = rowStage(b, bf, d), recipe = data.recipes[stage.recipe];
  const a = arrange(stage, data, b.layout, f.map?.[b.id]);
  const gen = b.kind === 'generator', building = recipe.building, name = gen ? null : recipe.name;
  const each = gen ? null : recipe.power ?? d.buildings[building]?.power ?? 0;
  const note = bf?.unbounded ? 'unbounded' as const : bf && !bf.machines ? 'idle' as const : null;
  const steps: BuildStep[] = a.rows.map((r, i) => ({
    kind: 'row', key: `${b.id}|row${i}|${stage.recipe}|${r.machines}|${r2(stage.clock)}`, build: { [building]: r.machines },
    building, recipe: name, fuel: gen ? b.fuel : null, machines: r.machines, row: i + 1, rows: a.rows.length, clock: stage.clock,
    ...rowGeo(a, r), h: r.h, mw: each === null ? null : r.machines * each * Math.pow(stage.clock / 100, POWER_EXP), note,
  }));
  const linked = (item: ItemId) => f.links.some(l => l.to === b.id && l.item === item);
  for (const side of ['in', 'out'] as const) {
    for (const { item } of side === 'in' ? recipe.ins : recipe.outs) {
      const ls: ArrLine[] = a.lines.filter(l => l.side === side && l.item === item);
      if (!ls.length) continue;
      const re = regroup.get(`${b.id}|${side}|${item}`), { fluid, tier } = ls[0];
      const lines = re?.lines ?? sumLines(ls), pieces = re?.pieces ?? ls.reduce((s, l) => s + l.pieces, 0);
      const lifts = re ? 0 : ls.filter(l => l.exit !== 'end').length;
      const port = bf?.ins.find(p => p.item === item);
      steps.push({
        kind: 'belt', build: counts({ [fluid ? PART.junction : side === 'in' ? PART.splitter : PART.merger]: pieces }),
        key: `${b.id}|${side}|${item}|${tier}|${pieces}|${lines.map(l => `${l.count}x${r2(l.machines)}${l.exit}`).join(',')}`,
        side, item, fluid, tier, pieces, lifts, lines, regrouped: re?.meio ?? null,
        outside: side === 'in' && !linked(item) ? port?.rate ?? ls.reduce((s, l) => s + l.rate, 0) : null,
      });
    }
  }
  return steps;
}

function blockSteps(f: Factory, id: StageId, flow: FlowResult, d: GameData, regroup: Parameters<typeof rowSteps>[4]): BuildStep[] {
  const b = f.blocks.find(x => x.id === id)!, bf = flow.blocks[id];
  if (hasRows(b)) return rowSteps(b, f, flow, d, regroup);
  switch (b.kind) {
    case 'miner': return [{ kind: 'bring', key: `${id}|bring|${b.item}|${b.rate}`, build: {}, item: b.item, rate: b.rate, miner: true }];
    case 'input': {
      const rate = b.rate ?? bf?.outs[0]?.rate ?? null;
      return [{ kind: 'bring', key: `${id}|bring|${b.item}`, build: {}, item: b.item, rate, miner: false }];
    }
    case 'extractor': {
      const count = Math.max(1, bf?.extractors ?? b.count ?? 1), clock = b.clock ?? 100, purity = d.extractors[b.building]?.purity ? b.purity : null;
      return [{
        kind: 'extract', key: `${id}|extract|${b.building}|${b.item}|${purity}|${count}|${r2(clock)}`, build: { [b.building]: count },
        building: b.building, item: b.item, purity, count, clock, rate: count * extractorRate(d, b),
      }];
    }
    default: {
      const items = (bf?.ins ?? []).map(p => ({ item: p.item, rate: p.rate }));
      const fluid = items.some(p => d.items[p.item]?.fluid), solid = !items.length || items.some(p => !d.items[p.item]?.fluid);
      const build: BuildCount = b.kind === 'sink' ? { [PART.sink]: 1 } : b.kind === 'container' ? counts({ [PART.container]: solid ? 1 : 0, [PART.tank]: fluid ? 1 : 0 }) : {};
      return [{ kind: 'outlet', key: `${id}|${b.kind}|${items.map(p => p.item).sort().join(',')}`, build, outlet: b.kind, items }];
    }
  }
}

function linkStep(m: Meio, f: Factory, r: MeioResult | null | undefined): BuildStep {
  const none = { splitters: 0, mergers: 0, smart: 0, sinks: 0, junctions: 0 };
  const base = { kind: 'link' as const, meio: m.id, item: m.item, ready: r !== null };
  if (!r) return { ...base, key: `lig|${m.id}`, build: {}, pieces: none, direct: false };
  const k = chosenAlt(r.plan, f.alts?.[m.id]), alt = r.plan.alternatives.find(a => a.key === k);
  const p = alt ? altPieces(alt, k ? r.geos[k] : null) : none;
  const pieces = { splitters: p.splitters, mergers: p.mergers, smart: p.smart, sinks: p.sinks, junctions: p.junctions };
  return {
    ...base, key: `lig|${m.id}|${k ?? 'direct'}|${Object.values(pieces).join(',')}`, pieces, direct: !!r.plan.direct,
    build: counts({ [PART.splitter]: p.splitters, [PART.merger]: p.mergers, [PART.smart]: p.smart, [PART.sink]: p.sinks, [PART.junction]: p.junctions }),
  };
}

// A montagem reagrupada muda as linhas de um lado: as fileiras do bloco dele seguem a ligação, não o arranjo.
function regrouped(meios: Meio[], f: Factory, results: Map<string, MeioResult | null>) {
  const out = new Map<string, { meio: string; pieces: number; lines: LineSum[] }>();
  for (const m of meios) {
    const plan = results.get(m.id)?.plan;
    const k = plan ? chosenAlt(plan, f.alts?.[m.id]) : null, a = plan?.alternatives.find(x => x.key === k), rg = a?.regroup;
    if (!a || !rg) continue;
    const put = (id: StageId | undefined, side: 'in' | 'out', lines: { machines: number; rate: number }[] | undefined, pieces: number | undefined) => {
      if (id && lines && pieces !== undefined) out.set(`${id}|${side}|${m.item}`, { meio: m.id, pieces, lines: sumLines(lines.map(l => ({ machines: l.machines, rate: l.rate, exit: 'end' as const }))) });
    };
    if (rg.a !== null) put(m.producers[0], 'out', a.src?.lines, a.collectMergers);
    const dst = m.consumers.find(id => { const b = f.blocks.find(x => x.id === id); return b && hasRows(b); });
    if (rg.b !== null) put(dst, 'in', a.dst?.lines, a.distSplitters);
  }
  return out;
}

// A lista inteira: cada bloco na ordem de construir, e cada ligação logo depois do último bloco dela.
export function buildPlan(f: Factory, flow: FlowResult, results: Map<string, MeioResult | null>, d: GameData): BuildGroup[] {
  const meios = meiosOf(f), re = regrouped(meios, f, results), order = buildOrder(f), at = new Map(order.map((id, i) => [id, i]));
  const last = (m: Meio) => Math.max(...[...m.producers, ...m.consumers].map(id => at.get(id) ?? 0));
  return order.flatMap((id, i) => [
    { id, block: id, meio: null, steps: blockSteps(f, id, flow, d, re) },
    ...meios.filter(m => last(m) === i).map(m => ({ id: `lig|${m.id}`, block: null, meio: m, steps: [linkStep(m, f, results.get(m.id))] })),
  ]);
}

// Como a lista mostra os passos: as fileiras seguidas de um bloco numa linha só, o resto um a um.
export function listLines(steps: BuildStep[]): BuildStep[][] {
  const out: BuildStep[][] = [];
  for (const s of steps) {
    const last = out[out.length - 1];
    if (s.kind === 'row' && last?.[0].kind === 'row') last.push(s); else out.push([s]);
  }
  return out;
}

// Peças para levar: o custo dos passos, do maior para o menor, e os prédios somados.
export function buildParts(steps: BuildStep[], d: GameData): { items: { item: ItemId; amount: number }[]; builds: { id: BuildingId; count: number }[] } {
  const items = new Map<ItemId, number>(), builds = new Map<BuildingId, number>();
  for (const s of steps) for (const [id, n] of Object.entries(s.build)) {
    builds.set(id, (builds.get(id) ?? 0) + n);
    for (const p of d.costs?.[id]?.parts ?? []) items.set(p.item, (items.get(p.item) ?? 0) + p.amount * n);
  }
  return {
    items: [...items].map(([item, amount]) => ({ item, amount })).sort((a, b) => b.amount - a.amount || a.item.localeCompare(b.item)),
    builds: [...builds].map(([id, count]) => ({ id, count })).sort((a, b) => b.count - a.count || a.id.localeCompare(b.id)),
  };
}

// O próximo por fazer depois de `key`, dando a volta; null com tudo feito.
export function nextStep(steps: BuildStep[], done: ReadonlySet<string>, key: string | null): string | null {
  const i = steps.findIndex(s => s.key === key);
  for (let k = 1; k <= steps.length; k++) {
    const s = steps[(i + k) % steps.length];
    if (!done.has(s.key)) return s.key;
  }
  return null;
}

// ---- O que já foi feito, por fábrica da lista (fora do Factory: não é da fábrica, nem vai no link) ----
export const BUILD_STORE = 'sf-balancer:planner-build';
const MAX_DONE = 5000;
export type BuildDone = Record<string, string[]>;
export function cleanDone(raw: unknown): BuildDone {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return {};
  const out: BuildDone = {};
  for (const [id, v] of Object.entries(raw)) {
    if (Array.isArray(v)) out[id] = [...new Set(v.filter((x): x is string => typeof x === 'string'))].slice(-MAX_DONE);
  }
  return out;
}
// Grava a fábrica `id` e esquece as que saíram da lista.
export function putDone(all: BuildDone, id: string, done: Iterable<string>, keep: Iterable<string>): BuildDone {
  const ids = new Set(keep), list = [...done].slice(-MAX_DONE);
  const out = Object.fromEntries(Object.entries(all).filter(([k]) => ids.has(k) && k !== id));
  if (list.length) out[id] = list;
  return out;
}
