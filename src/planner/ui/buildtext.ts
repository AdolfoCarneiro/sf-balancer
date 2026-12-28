// O texto de cada passo do modo construção: o título, os detalhes e o ícone.
import { fmt, t } from '../../i18n/index.js';
import { PART, type BuildGroup, type BuildStep } from '../model/build.ts';
import type { Factory, GameData, ItemId } from '../model/types.ts';
import { blockIcon, blockName, rateText } from './format.ts';
import { SPECIAL_ICON } from './icons.ts';

const PURITY_KEY = { impure: 'plPurityImpure', normal: 'plPurityNormal', pure: 'plPurityPure' } as const;
const itemName = (d: GameData, id: ItemId): string => d.items[id]?.name ?? id;
// As peças pelo nome curto que o resto da página usa (no Docs são Conveyor Splitter, Conveyor Merger e AWESOME Sink).
const SHORT: Record<string, string> = { [PART.splitter]: 'Splitter', [PART.merger]: 'Merger', [PART.sink]: 'Awesome Sink' };
export const buildingName = (d: GameData, id: string): string => SHORT[id] ?? d.costs?.[id]?.name ?? d.buildings[id]?.name ?? id;
// "36 × Splitter": o nome do jogo fica no singular, em qualquer idioma.
const times = (n: number, name: string) => `${fmt(n, 0)} × ${name}`;
const piecesText = (build: Record<string, number>, d: GameData) => Object.entries(build).map(([id, n]) => times(n, buildingName(d, id))).join(', ');

export function groupName(g: BuildGroup, f: Factory, d: GameData): string {
  const name = (id: string) => { const b = f.blocks.find(x => x.id === id); return b ? blockName(b, d) : id; };
  if (g.meio) return t('plCsLinkGroup', itemName(d, g.meio.item), g.meio.producers.map(name).join(', '), g.meio.consumers.map(name).join(', '));
  return name(g.block!);
}

export function groupIcon(g: BuildGroup, f: Factory, d: GameData): string | null {
  const b = f.blocks.find(x => x.id === g.block);
  return g.meio ? g.meio.item : b ? blockIcon(b, d) : null;
}

export function stepTitle(s: BuildStep, d: GameData): string {
  switch (s.kind) {
    case 'row': {
      const what = times(s.machines, buildingName(d, s.building));
      return s.rows > 1 ? t('plCsRow', what, fmt(s.row, 0), fmt(s.rows, 0)) : t('plCsOutlet', what);
    }
    case 'belt': {
      const head = t(s.fluid ? 'plCsPipe' : s.side === 'in' ? 'plCsIn' : 'plCsOut', itemName(d, s.item));
      return s.pieces ? t('plCsWith', head, piecesText(s.build, d)) : head;
    }
    case 'extract': return t('plCsExtract', times(s.count, buildingName(d, s.building)), itemName(d, s.item));
    case 'bring': return t('plCsBring', itemName(d, s.item));
    case 'outlet': return s.outlet === 'export' ? t('plCsExport') : t('plCsOutlet', piecesText(s.build, d));
    default: return t('plCsLink', itemName(d, s.item));
  }
}

// A linha da lista: um passo, ou as fileiras de um bloco juntas ("42 × Refinery em 6 fileiras").
export function lineTitle(line: BuildStep[], d: GameData): string {
  const s = line[0];
  if (line.length === 1 || s.kind !== 'row') return stepTitle(s, d);
  const n = line.reduce((a, x) => a + (x.kind === 'row' ? x.machines : 0), 0);
  return t('plCsRows', times(n, buildingName(d, s.building)), fmt(line.length, 0));
}

export function stepDetails(s: BuildStep, d: GameData): string[] {
  const rate = (item: ItemId, r: number) => rateText(d.items[item], r);
  switch (s.kind) {
    case 'row': return [
      ...(s.note ? [t(s.note === 'idle' ? 'plCsIdle' : 'plCsUnbounded')] : []),
      ...(s.recipe ? [t('plCsRecipe', s.recipe)] : []), ...(s.fuel ? [t('plCsFuel', itemName(d, s.fuel))] : []),
      t('plCsClock', fmt(s.clock, 4)), ...(s.pitch ? [t('plCsPitch', fmt(s.pitch))] : []), t('plCsSize', fmt(s.w, 0), fmt(s.h, 0)),
      ...(s.mw ? [t('plCsPower', fmt(s.mw))] : []),
    ];
    case 'belt': {
      const belt = t(s.fluid ? 'plCsTube' : 'plCsBelt', s.tier);
      const exit = s.lines.find(l => l.exit !== 'end')?.exit;
      return [
        ...s.lines.map(l => t('plCsLine', fmt(l.count, 0), fmt(l.machines, 2), rate(s.item, l.rate), belt)),
        ...(s.lifts && exit ? [t('plCsLifts', t(exit === 'up' ? 'plCsUp' : 'plCsDown'), fmt(s.lifts, 0))] : []),
        ...(s.outside !== null ? [t('plCsOutside', rate(s.item, s.outside))] : []),
        ...(s.regrouped ? [t('plCsRegrouped')] : []),
      ];
    }
    case 'extract': return [
      ...(s.purity ? [t('plCsPurity', t(PURITY_KEY[s.purity]))] : []), t('plCsClock', fmt(s.clock, 4)), t('plCsGives', rate(s.item, s.rate)),
    ];
    case 'bring': return [...(s.rate === null ? [] : [t('plCsBringRate', rate(s.item, s.rate))]), ...(s.miner ? [t('plCsBringMiner')] : [])];
    case 'outlet': return s.items.filter(p => p.rate !== null).map(p => t('plCsArrives', itemName(d, p.item), rate(p.item, p.rate!)));
    default: return !s.ready ? [t('plCsLinkCalc')] : [
      ...(s.direct ? [t('plCsLinkDirect')] : []),
      ...(Object.keys(s.build).length ? [piecesText(s.build, d) + '.'] : []),
    ];
  }
}

export function stepIcon(s: BuildStep): string {
  switch (s.kind) {
    case 'row': case 'extract': return s.building;
    case 'belt': return s.fluid || !s.pieces ? s.item : s.side === 'in' ? PART.splitter : PART.merger;
    case 'outlet': return SPECIAL_ICON[s.outlet];
    default: return s.item;
  }
}
