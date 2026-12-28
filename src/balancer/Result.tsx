// O resultado do plano: as alternativas, o desenho do fluxo da escolhida, o balanço de cada linha, o passo a passo, o
// balancer (ou a doadora dividida) e as peças de cada trecho.
import { Fragment, memo, type CSSProperties, type KeyboardEvent, type MouseEvent, useState } from 'react';
import { t, srcTag, dstTag, fmt } from '../i18n/index.js';
import { sizeParts, lineComp, summarizeRates, describeTree, balancerCandidates, rankDesigns, designPieces, designName, planFor, regroupSteps, clockHint } from '../logic/index.js';
import { cap1 } from './balancerSvg.js';
import { flowSvg, flowHasLoop, flowLegend, treeSvg } from './flow.js';
import { Tip } from './help.tsx';
import { planSteps } from './steps.ts';
import { ChecksTable, whyText } from './Workbench.tsx';
import type { Blueprint } from './prefs.ts';

/* eslint-disable @typescript-eslint/no-explicit-any -- o plano vem do computePlan (src/logic, JS, coberto pelos testes) */
export type Plan = any;
export type Alt = any;
type Line = { id: number };
export const O = (l: Line) => srcTag(l.id) as string;
export const Dn = (l: Line) => dstTag(l.id) as string;
// Reagrupada: + os Splitters da máquina dividida (peças da coleta, que a montagem pede).
const planCost = (a: Alt) => a.pieces.mergers + a.pieces.splitters + a.pieces.smart + a.pieces.blueprints + a.pieces.junctions + (a.regroup?.shared ?? 0);
export const tierLabel = (input: { medium: string; belt: string }, cap: number) => (input.medium === 'fluid' ? t('pipeOpt', input.belt, fmt(cap)) : `${input.belt}, ${fmt(cap)}/min`);
const Html = ({ html, as: Tag = 'span', ...rest }: { html: string; as?: 'span' | 'li' | 'p' | 'div'; className?: string; style?: CSSProperties }) =>
  <Tag {...rest} dangerouslySetInnerHTML={{ __html: html }} />;

interface Props {
  p: Plan; alt: Alt; item: string; blueprints: Blueprint[];
  onSelect: (key: string) => void;
  onOpen: (key: string) => void;   // 'plan': o balancer N→M; 'g<i>': a árvore de uma doadora
}

export const Result = memo(function Result({ p, alt, item, blueprints, onSelect, onOpen }: Props) {
  const alts: Alt[] = p.alternatives;
  // Tela estreita: só a escolhida, para o desenho vir logo; o botão abre as outras (no desktop o CSS mostra todas).
  const [more, setMore] = useState(false);
  // O bloco do balancer (ou da doadora) no desenho abre a montagem dele.
  const openIn = (e: MouseEvent | KeyboardEvent) => {
    const k = (e.target as Element).closest?.('[data-open-bal]')?.getAttribute('data-open-bal');
    if (!k) return;
    if ('key' in e && e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    onOpen(k);
  };
  return (
    <>
      <div className="work">
        <aside>
          <h2 className="section-title">{t('alts')}<Tip k="tipAlts" /></h2>
          <p className="lead">{t('altsLead')}</p>
          <div className={'alts' + (more ? '' : ' folded')} role="radiogroup" aria-label={t('alts')}>
            {alts.map((a, i) => <AltCard key={a.key} a={a} first={i === 0} on={a.key === alt.key} onSelect={k => { onSelect(k); setMore(false); }} />)}
          </div>
          {alts.length > 1 && (
            <button type="button" className="pbtn alts-more" aria-expanded={more} onClick={() => setMore(!more)}>
              {more ? t('altsLess') : t('altsMore', fmt(alts.length - 1, 0))}
            </button>
          )}
        </aside>
        <section>
          <h2 className="section-title">{alt.title}<Tip k="tipFlow" /></h2>
          <p className="lead">{`${alt.sub} ${t(p.fluid ? 'flowLeadPipe' : 'flowLead')}`}</p>
          <div className="sheet">
            <div style={{ display: 'contents' }} onClick={openIn} onKeyDown={openIn} dangerouslySetInnerHTML={{ __html: flowSvg(p, alt) }} />
            <Html as="div" className="legend" html={flowLegend(p.fluid, flowHasLoop(alt))} />
            {alt.warnings.map((w: string, i: number) => <div key={i} className="warn" style={{ marginTop: 10 }}>{w}</div>)}
            <div className="titleblock num">
              <div>{t('tbItem')}<b>{item}</b></div>
              <div>{t(p.fluid ? 'tbPipe' : 'tbBelt')}<b>{tierLabel(p.input, p.cap)}</b></div>
              <div>{t('tbMid')}<b>{alt.caseLabel}</b></div>
            </div>
          </div>
        </section>
      </div>
      <div className="pair">
        <section className="plate"><h2 className="section-title">{t('balanceTitle')}<Tip k="tipBalance" /></h2><BalanceTable a={alt} /></section>
        <section className="plate">
          <h2 className="section-title">{t('stepsTitle')}</h2>
          <ol className="steps">{planSteps(p, alt).map((s, i) => <li key={i}>{s}</li>)}</ol>
        </section>
      </div>
      <div className="pair">
        <BalancerSection p={p} a={alt} blueprints={blueprints} onOpen={onOpen} />
        <PiecesTable p={p} a={alt} />
      </div>
    </>
  );
});

function AltCard({ a, first, on, onSelect }: { a: Alt; first: boolean; on: boolean; onSelect: (k: string) => void }) {
  const fullCount = [...a.dests.values()].filter((d: any) => d.short < 0.05).length;
  return (
    <button className={'alt' + (on ? ' sel' : '')} type="button" role="radio" aria-checked={on} data-key={a.key} onClick={() => onSelect(a.key)}>
      {first && <span className="rec">{t('recommended')}</span>}
      <span className="alt-title">{a.title}</span>
      <span className="alt-sub">{a.caseLabel}</span>
      <dl className="stats">
        <div><dt>{t('stFull')}</dt><dd className={a.full ? 'ok' : 'bad'}>{`${fullCount}/${a.dests.size}`}</dd></div>
        <div><dt>{t('stSink')}</dt><dd>{fmt(a.sinkRate)}</dd></div>
        <div><dt>{t('stHeld')}</dt><dd>{fmt(a.held)}</dd></div>
        <div><dt>{t('stPieces')}</dt><dd>{planCost(a)}</dd></div>
      </dl>
    </button>
  );
}

function BalanceTable({ a }: { a: Alt }) {
  const v = a.view;
  const dest = (id: number) => {
    if (v.bal && a.bal.inputs.some((l: Line) => l.id === id)) return t('toBalancer', a.feeds.map((f: any) => Dn(f.dst)).join(', '));
    const hvs = (v.headers || []).filter((h: any) => h.h.inputs.some((l: Line) => l.id === id));
    if (hvs.length) return hvs.map((hv: any) => t('toHeader', hv.h.members.map(Dn).join(', '))).join(' · ');
    const fv = v.feeds.find((f: any) => f.f.mains.some((l: Line) => l.id === id));
    if (fv) {
      if (fv.overflowNode === null) return Dn(fv.f.dst);
      return t('destExcess', Dn(fv.f.dst), fv.overflowTo === null ? t('sinkWord') : dstTag(fv.overflowTo));
    }
    const gv = v.groups.find((g: any) => g.gr.donor.id === id);
    if (gv) return t('donatesTo', gv.gr.members.map(dstTag).join(', '));
    return t(({ represar: 'leftHold', sink: 'leftSink', extra: 'leftExtra' } as Record<string, string>)[a.policy]);
  };
  const drained = (id: number) => {
    const dv = v.drains.find((d: any) => d.line.id === id);
    return dv ? ` · ${t('destDrain', fmt(a.sim.flow[dv.sinkEdge]))}` : '';
  };
  const srcs = [...a.sources.values()].sort((x: any, y: any) => x.line.id - y.line.id);
  const dsts = [...a.dests.values()].sort((x: any, y: any) => x.line.id - y.line.id);
  return (
    <>
      <div className="tablewrap"><table><tbody>
        <tr><th>{t('thSrc')}</th><th className="l">{t('thGoesTo')}</th><th>{t('thProduces')}</th><th>{t('thOut')}</th><th>{t('thHeld')}</th></tr>
        {srcs.map((s: any) => (
          <tr key={s.line.id}>
            <td>{O(s.line) + ' '}<span className="sm">{lineComp(s.line)}</span></td><td className="l">{dest(s.line.id) + drained(s.line.id)}</td>
            <td>{fmt(s.line.rate)}</td><td>{fmt(s.out)}</td><td className={s.held > 0.05 ? '' : 'dim'}>{fmt(s.held)}</td>
          </tr>
        ))}
      </tbody></table></div>
      <div className="tablewrap" style={{ marginTop: 16 }}><table><tbody>
        <tr><th>{t('thDst')}</th><th>{t('thDemand')}</th><th>{t('thGets')}</th><th>{t('thStatus')}</th></tr>
        {dsts.map((d: any) => (
          <tr key={d.line.id}>
            <td>{Dn(d.line) + ' '}<span className="sm">{lineComp(d.line)}</span></td><td>{fmt(d.line.rate)}</td><td>{fmt(d.got)}</td>
            <td className={d.short > 0.05 ? 'bad' : 'ok'}>{d.short > 0.05 ? t('statusShort', fmt(d.short), fmt(100 * d.got / d.line.rate)) : t('statusFull')}</td>
          </tr>
        ))}
      </tbody></table></div>
      <p className="hint">{t('balanceHint', fmt(a.sinkRate), a.pieces.sinkBelts, fmt(a.held), fmt(a.extraRate))}</p>
    </>
  );
}

const Ok = () => <span className="ok">✓</span>;
const OpenRow = ({ k, prim, onOpen }: { k: string; prim?: boolean; onOpen: (k: string) => void }) => (
  <div className="open-row"><button type="button" className={'pbtn' + (prim ? ' prim' : '')} data-open-bal={k} onClick={() => onOpen(k)}>{t('lbOpen')}</button></div>
);

// O balancer N→M da alternativa: a montagem escolhida, por que ela e por que (ou não) um balancer aqui. Sem balancer:
// as doadoras divididas (direto, com loop ou com sink), os Smart Splitters e as sobras pro sink.
function BalancerSection({ p, a, blueprints, onOpen }: { p: Plan; a: Alt; blueprints: Blueprint[]; onOpen: (k: string) => void }) {
  if (a.view.bal) {
    const d = a.view.bal.design;
    const ranked = rankDesigns(balancerCandidates(d.N, d.M, d.rates, p.cap, blueprints));
    const best = p.alternatives[0];
    return (
      <section className="plate">
        <h2 className="section-title">{t('lbBalTitle', d.N, d.M)}<Tip k="tipLb" /></h2>
        <p style={{ margin: '0 0 6px' }}>{t('lbBalLine', cap1(designName(d)), designPieces(d), fmt(d.perOut))}</p>
        <p className="dim" style={{ margin: '0 0 12px' }}>{whyText(ranked)}</p>
        <ChecksTable d={d} belt={p.input.belt} />
        <h3 className="donor-title">{t('whyVsTitle')}</h3>
        <div className="opt on"><ul>
          <li>{best === a ? t('whyIsBest') : t('whyVsBest', best.title, best.full, planCost(best), planCost(a))}</li>
          <li>{t('whyBalWhen')}</li>
          <li>{t('whyOverflow')}</li>
        </ul></div>
        <OpenRow k="plan" prim onOpen={onOpen} />
      </section>
    );
  }
  if (p.fluid) {
    return (
      <section className="plate">
        <h2 className="section-title">{t('pipeTitle')}<Tip k="tipMedium" /></h2>
        <p style={{ margin: '0 0 8px' }}>{t('pipeNote')}</p>
        <p className="dim" style={{ margin: '0 0 8px' }}>{t('pipeValve')}</p>
        {a.view.headers && <p className="dim" style={{ margin: 0 }}>{t('pipeHeaderCap', fmt(p.cap))}</p>}
      </section>
    );
  }
  const groups = a.view.groups.filter((v: any) => v.gr.p > 1);
  const smart = a.view.feeds.filter((f: any) => f.overflowNode !== null);
  const drains = a.view.drains;
  const title = <h2 className="section-title">{t('lbTitle')}<Tip k="tipLb" /></h2>;
  if (!groups.length && !smart.length && !drains.length) return <section className="plate">{title}<p className="dim" style={{ margin: 0 }}>{t('lbNone')}</p></section>;
  const fl = (e: number) => a.sim.flow[e];
  return (
    <section className="plate">
      {title}
      {(smart.length > 0 || drains.length > 0) && (
        <>
          <h3 className="donor-title">{t('lbSmartTitle')}</h3>
          <div className="opt on">
            <ul>
              {smart.map((fv: any, i: number) => {
                const toD = fv.overflowTo === null ? null : dstTag(fv.overflowTo);
                const over = fl(fv.overflowTo === null ? fv.sinkEdge : fv.overflowEdge);
                return <Html key={'s' + i} as="li" html={t('lbSmartItem', fv.f.mains.map(O).join(' + '), Dn(fv.f.dst), toD, fmt(over))} />;
              })}
              {drains.map((d: any, i: number) => <Html key={'d' + i} as="li" html={t('lbDrainItem', O(d.line), fmt(fl(d.sinkEdge)))} />)}
            </ul>
            <p className="hint">{t('lbSmartHint')}</p>
          </div>
        </>
      )}
      {groups.map((v: any) => {
        const gr = v.gr, d = gr.division, k = 'g' + a.view.groups.indexOf(v);
        const tree = describeTree(d.tree);
        return (
          <Fragment key={k}>
            <h3 className="donor-title">{t('lbDonorTitle', O(gr.donor), fmt(gr.donor.rate), gr.p)}</h3>
            {d.direct ? (
              <div className="opt on">
                <ul>
                  <li>{t('lbDirect', tree, d.tree.splitters)}</li>
                  <li>{t('lbPart', fmt(d.part), fmt(gr.maxDeficit)) + ' '}<Ok /></li>
                </ul>
                <Html as="div" style={{ display: 'contents' }} html={treeSvg(d.tree, gr.p, 'none')} />
              </div>
            ) : (
              <div className="bal">
                <div className={'opt' + (gr.mode === 'loop' ? ' on' : '')}>
                  <h4>{t('lbLoopTitle')}</h4>
                  <ul>
                    <li>{t('lbLoopTree', tree, d.loop.recirculate)}</li>
                    <li>{t('lbLoopPieces', d.tree.splitters, d.loop.mergers)}</li>
                    <li>{t('lbLoopPart', fmt(d.loop.part), fmt(gr.maxDeficit)) + ' '}{d.loop.ok ? <Ok /> : <span className="bad">✗</span>}</li>
                    <li>{t('lbTreeIn', fmt(d.loop.beltLoad)) + ' '}{d.loop.beltOk ? <span className="ok">{t('lbFits')}</span> : <span className="bad">{t('lbOver', p.input.belt)}</span>}</li>
                  </ul>
                  <Html as="div" style={{ display: 'contents' }} html={treeSvg(d.tree, gr.p, 'loop')} />
                </div>
                <div className={'opt' + (gr.mode === 'sink' ? ' on' : '')}>
                  <h4>{t('lbSinkTitle', d.n)}</h4>
                  <ul>
                    <li>{t('lbSinkTree', tree, d.tree.splitters)}</li>
                    <li>{t('lbSinkParts', gr.p, d.sink.sinkParts)}</li>
                    <li>{t('lbSinkPart', fmt(d.sink.part), fmt(gr.maxDeficit)) + ' '}{d.sink.ok ? <Ok /> : <span className="bad">{t('lbNotCover')}</span>}</li>
                  </ul>
                  <Html as="div" style={{ display: 'contents' }} html={treeSvg(d.tree, gr.p, 'sink')} />
                </div>
              </div>
            )}
            <OpenRow k={k} onOpen={onOpen} />
          </Fragment>
        );
      })}
    </section>
  );
}

function PiecesTable({ p: base, a }: { p: Plan; a: Alt }) {
  const p = planFor(base, a), shared: number = a.regroup?.shared ?? 0;
  const conv = p.conv === 'k' ? 'k' : 'k−1';
  const pc = a.pieces;
  const head = <h2 className="section-title">{t('pcTitle')}<Tip k="tipPieces" /></h2>;
  if (p.fluid) {
    return (
      <section className="plate">
        {head}
        <div className="tablewrap"><table><tbody>
          <tr><th>{t('thSection')}</th><th className="l">{t('thLines')}</th><th>{t('thJunctions')}</th></tr>
          <tr><td>{t('rowCollect')}</td><td className="l">{summarizeRates(p.src.lines)}</td><td>{p.collectMergers}</td></tr>
          <tr><td>{t('rowMid')}</td><td className="l">{a.caseLabel}</td><td>{pc.junctions}</td></tr>
          <tr><td>{t('rowDist')}</td><td className="l">{summarizeRates(p.dst.lines)}</td><td>{p.distSplitters}</td></tr>
          <tr className="sum"><td>{t('rowTotal')}</td><td></td><td>{p.collectMergers + pc.junctions + p.distSplitters}</td></tr>
        </tbody></table></div>
        <p className="hint">{t('pcHintPipe', conv)}</p>
      </section>
    );
  }
  return (
    <section className="plate">
      {head}
      <div className="tablewrap"><table><tbody>
        <tr><th>{t('thSection')}</th><th className="l">{t('thLines')}</th><th>{t('thMergers')}</th><th>{t('thSplitters')}</th><th>{t('thSmart')}</th></tr>
        <tr><td>{t('rowCollect')}</td><td className="l">{summarizeRates(p.src.lines)}{shared > 0 && <> <small>{t('rowCollectSplit', shared)}</small></>}</td><td>{p.collectMergers}</td><td>{shared}</td><td>0</td></tr>
        <tr><td>{t('rowMid')}</td><td className="l">{a.caseLabel}</td><td>{pc.mergers}</td><td>{pc.splitters}</td><td>{pc.smart}</td></tr>
        <tr><td>{t('rowDist')}</td><td className="l">{summarizeRates(p.dst.lines)}</td><td>0</td><td>{p.distSplitters}</td><td>0</td></tr>
        <tr className="sum"><td>{t('rowTotal')}</td><td></td><td>{p.collectMergers + pc.mergers}</td><td>{shared + p.distSplitters + pc.splitters}</td><td>{pc.smart}</td></tr>
      </tbody></table></div>
      <p className="hint">{t('pcHint', conv, pc.sinkBelts) + (pc.blueprints ? ` ${t('pcBp', pc.blueprints)}` : '')}</p>
    </section>
  );
}
