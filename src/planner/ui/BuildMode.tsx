// Modo construção: a fábrica em passos marcáveis, um de cada vez em letra grande (para a segunda tela ou o celular), e
// as peças para levar. O que foi marcado fica neste navegador, por fábrica (model/build.ts); uma segunda janela aberta
// na mesma fábrica acompanha.
import { useEffect, useMemo, useRef, useState } from 'react';
import { fmt, t } from '../../i18n/index.js';
import type { Lang } from '../../shell/site.ts';
import { BUILD_STORE, buildParts, buildPlan, cleanDone, listLines, nextStep, putDone, type BuildGroup, type BuildStep } from '../model/build.ts';
import { chosenAlt, type MeioResult } from '../model/meioresult.ts';
import type { FlowResult } from '../model/solve.ts';
import type { Factory, GameData } from '../model/types.ts';
import { useFlowView } from '../meios.ts';
import { iconUrl } from './icons.ts';
import { buildingName, groupIcon, groupName, lineTitle, stepDetails, stepIcon, stepTitle } from './buildtext.ts';

interface Props {
  factory: Factory; flow: FlowResult; pending: boolean; results: Map<string, MeioResult | null>; data: GameData; lang: Lang;
  id: string; ids: string[]; name: string;   // a fábrica aberta e as da lista (as marcas das que saíram são esquecidas)
  onOpenLig: (meio: string) => void; onClose: () => void;
}

const SIZE_STORE = 'sf-balancer:planner-build-size', SIZES = [0.9, 1, 1.2, 1.45, 1.75];
const readAll = () => { try { return cleanDone(JSON.parse(localStorage.getItem(BUILD_STORE) ?? 'null')); } catch { return {}; } };
const readSize = () => { try { const n = Number(localStorage.getItem(SIZE_STORE) ?? 1); return SIZES[n] ? n : 1; } catch { return 1; } };

function Icon({ id, size = 28 }: { id: string | null; size?: number }) {
  const src = id ? iconUrl(id) : null;
  return src ? <img src={src} alt="" width={size} height={size} /> : <span className="pl-cs-noicon" style={{ width: size, height: size }} />;
}

// O texto da ligação vem do worker, só para o passo que está na tela.
function LinkSteps({ group, props }: { group: BuildGroup; props: Props }) {
  const { factory: f, flow, data, lang, results, onOpenLig } = props, m = group.meio!, plan = results.get(m.id)?.plan;
  const st = useFlowView(m, f, flow, data, lang, (plan && chosenAlt(plan, f.alts?.[m.id])) ?? '');
  const steps = st.kind === 'ready' ? st.view.build : [];
  return (
    <>
      {st.kind === 'calc' && <p className="pl-cs-dim" role="status">{t('plCsLinkCalc')}</p>}
      {steps.length > 0 && <ol className="pl-cs-how">{steps.map((s, i) => <li key={i}>{s}</li>)}</ol>}
      <button type="button" className="pl-btn" onClick={() => onOpenLig(m.id)}>{t('plCsLinkOpen')}</button>
    </>
  );
}

function Parts({ steps, data }: { steps: BuildStep[]; data: GameData }) {
  const p = buildParts(steps, data);
  if (!p.items.length) return null;
  return (
    <ul className="pl-cs-parts">
      {p.items.map(x => <li key={x.item}><Icon id={x.item} /><span>{data.items[x.item]?.name ?? x.item}</span><b>{fmt(x.amount, 0)}</b></li>)}
    </ul>
  );
}

export function BuildMode(props: Props) {
  const { factory: f, flow, pending, results, data, lang, id, ids, name, onClose } = props;
  const dlg = useRef<HTMLDialogElement>(null), card = useRef<HTMLElement>(null), list = useRef<HTMLDivElement>(null);
  const [done, setDone] = useState<ReadonlySet<string>>(() => new Set(readAll()[id]));
  const [cur, setCur] = useState<string | null>(null);
  const [tab, setTab] = useState<'steps' | 'parts'>('steps');
  const [scope, setScope] = useState('');
  const [size, setSize] = useState(readSize);
  useEffect(() => { const d = dlg.current; if (d && !d.open) d.showModal(); }, []);
  useEffect(() => {
    const on = (e: StorageEvent) => { if (e.key === BUILD_STORE || e.key === null) setDone(new Set(readAll()[id])); };
    window.addEventListener('storage', on);
    return () => window.removeEventListener('storage', on);
  }, [id]);

  // eslint-disable-next-line react-hooks/exhaustive-deps -- o idioma muda os textos do plano das ligações (results)
  const groups = useMemo(() => buildPlan(f, flow, results, data), [f, flow, results, data, lang]);
  const steps = useMemo(() => groups.flatMap(g => g.steps), [groups]);
  const nDone = steps.filter(s => done.has(s.key)).length;
  // O passo na tela: o escolhido, se ainda existe; senão o primeiro por fazer (ou o último, com tudo feito).
  const step = steps.find(s => s.key === cur) ?? steps.find(s => !done.has(s.key)) ?? steps[steps.length - 1];
  const at = step ? steps.indexOf(step) : -1, group = groups.find(g => step && g.steps.includes(step));
  const busy = pending || (step?.kind === 'link' && !step.ready);
  const scoped = groups.find(g => g.id === scope);
  const left = (scoped ? scoped.steps : steps).filter(s => !done.has(s.key));
  const total = buildParts(left, data);

  // Só quando a lista rola sozinha (desktop): no celular quem rola é a tela toda, e isto tiraria o passo de vista.
  useEffect(() => {
    const el = list.current;
    if (el && getComputedStyle(el).overflowY === 'auto') el.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest' });
  }, [step?.key, tab]);

  const save = (next: ReadonlySet<string>) => {
    setDone(next);
    try { localStorage.setItem(BUILD_STORE, JSON.stringify(putDone(readAll(), id, next, ids))); } catch { /* sem storage */ }
  };
  const markAll = (keys: string[], on: boolean) => { const n = new Set(done); for (const k of keys) { n.delete(k); if (on) n.add(k); } save(n); return n; };
  const mark = (key: string, on: boolean) => markAll([key], on);
  const show = (key: string) => { setCur(key); card.current?.scrollIntoView({ block: 'nearest' }); };
  const finish = () => { if (step) show(nextStep(steps, mark(step.key, true), step.key) ?? step.key); };
  const resize = (n: number) => { setSize(n); try { localStorage.setItem(SIZE_STORE, String(n)); } catch { /* sem storage */ } };

  return (
    <dialog ref={dlg} className="pl-cs" aria-labelledby="pl-cs-title" onClose={onClose} style={{ '--cs': SIZES[size] } as React.CSSProperties}>
      <header className="pl-cs-head">
        <h2 id="pl-cs-title">{t('plCsTitle')} <span>{name}</span></h2>
        <div className="pl-cs-acts">
          <button type="button" className="pl-btn" disabled={size === 0} onClick={() => resize(size - 1)} aria-label={t('plCsSmaller')} title={t('plCsSmaller')}>A−</button>
          <button type="button" className="pl-btn" disabled={size === SIZES.length - 1} onClick={() => resize(size + 1)} aria-label={t('plCsBigger')} title={t('plCsBigger')}>A+</button>
          <button type="button" className="pl-btn" disabled={!nDone} onClick={() => { if (confirm(t('plCsResetAsk'))) { save(new Set()); setCur(null); } }}>{t('plCsReset')}</button>
          <button type="button" className="pl-btn" onClick={() => dlg.current?.close()}>{t('plCsClose')}</button>
        </div>
        <progress style={{ '--n': steps.length > 60 ? 1 : steps.length || 1 } as React.CSSProperties} value={nDone} max={steps.length || 1} aria-label={t('plCsProgress', fmt(nDone, 0), fmt(steps.length, 0))} />
        <p role="status">{t('plCsProgress', fmt(nDone, 0), fmt(steps.length, 0))}{pending ? ` · ${t('plCsCalc')}` : ''}</p>
      </header>
      <div className="pl-cs-body">
        <section ref={card} className="pl-cs-card" aria-label={t('plCsNow')}>
          {!step || !group ? <p>{t('plCsEmpty')}</p> : (
            <>
              {nDone === steps.length && <p className="pl-cs-ok">{t('plCsAllDone')}</p>}
              <div className="pl-cs-now">
                <Icon id={stepIcon(step)} size={56} />
                <div>
                  <h3>{stepTitle(step, data)}</h3>
                  {!group.meio && <p className="pl-cs-dim">{groupName(group, f, data)}</p>}
                </div>
              </div>
              {stepDetails(step, data).length > 0 && <ul className={'pl-cs-facts' + (step.kind === 'row' ? ' chips' : '')}>{stepDetails(step, data).map((x, i) => <li key={i}>{x}</li>)}</ul>}
              {step.kind === 'link' && step.ready && <LinkSteps key={step.key} group={group} props={props} />}
              <Parts steps={[step]} data={data} />
              <div className="pl-cs-go">
                <button type="button" className="pl-btn" disabled={at <= 0} onClick={() => show(steps[at - 1].key)}>{t('plCsBack')}</button>
                {done.has(step.key)
                  ? <button type="button" className="pl-btn pl-cs-main" onClick={() => mark(step.key, false)}>{t('plCsUndo')}</button>
                  : <button type="button" className="pl-btn pl-primary pl-cs-main" disabled={busy} onClick={finish}>{t('plCsDone')}</button>}
                <button type="button" className="pl-btn" disabled={at >= steps.length - 1} onClick={() => show(steps[at + 1].key)}>{t('plCsSkip')}</button>
              </div>
            </>
          )}
        </section>
        <section className="pl-cs-side">
          <div className="pl-cs-tabs" role="group" aria-label={t('plCsTabs')}>
            <button type="button" className="pl-btn" aria-pressed={tab === 'steps'} onClick={() => setTab('steps')}>{t('plCsTabSteps')}</button>
            <button type="button" className="pl-btn" aria-pressed={tab === 'parts'} onClick={() => setTab('parts')}>{t('plCsTabParts')}</button>
          </div>
          <div ref={list} className="pl-cs-scroll">
            {tab === 'steps' ? groups.map(g => (
              <section key={g.id} className="pl-cs-group">
                {!g.meio && <h3><Icon id={groupIcon(g, f, data)} size={24} /><span>{groupName(g, f, data)}</span>
                  <small>{fmt(g.steps.filter(s => done.has(s.key)).length, 0)}/{fmt(g.steps.length, 0)}</small></h3>}
                <ul>
                  {listLines(g.steps).map(line => {
                    // Clicar na linha abre a primeira fileira por fazer; a caixa marca (ou desmarca) todas.
                    const s = line[0], title = lineTitle(line, data), n = line.filter(x => done.has(x.key)).length, all = n === line.length;
                    return (
                      <li key={s.key} className={all ? 'done' : undefined} aria-current={step && line.includes(step) ? 'step' : undefined}>
                        <label><input type="checkbox" checked={all} disabled={pending || (s.kind === 'link' && !s.ready)} aria-label={title}
                          ref={el => { if (el) el.indeterminate = n > 0 && !all; }} onChange={() => markAll(line.map(x => x.key), !all)} /></label>
                        <button type="button" onClick={() => show((line.find(x => !done.has(x.key)) ?? s).key)}>{title}</button>
                        {line.length > 1 && <small>{fmt(n, 0)}/{fmt(line.length, 0)}</small>}
                      </li>
                    );
                  })}
                </ul>
              </section>
            )) : (
              <>
                <label className="pl-field"><span>{t('plCsScope')}</span>
                  <select value={scoped ? scope : ''} onChange={e => setScope(e.target.value)}>
                    <option value="">{t('plCsScopeAll')}</option>
                    {groups.map(g => <option key={g.id} value={g.id}>{t('plCsScopeGroup', groupName(g, f, data))}</option>)}
                  </select>
                </label>
                {total.items.length ? <Parts steps={left} data={data} /> : <p>{t('plCsNoParts')}</p>}
                {total.builds.length > 0 && (
                  <>
                    <h3 className="pl-insp-h">{t('plCsBuilds')}</h3>
                    <ul className="pl-cs-parts">{total.builds.map(b => <li key={b.id}><Icon id={b.id} /><span>{buildingName(data, b.id)}</span><b>{fmt(b.count, 0)}</b></li>)}</ul>
                  </>
                )}
                <p className="pl-note">{t('plCsPartsNote')}</p>
              </>
            )}
          </div>
        </section>
      </div>
    </dialog>
  );
}
