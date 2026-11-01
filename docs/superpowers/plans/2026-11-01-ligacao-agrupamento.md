# Ligação escolhe o agrupamento — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** o meio (`computePlan`) passa a propor agrupamentos novos de coleta/distribuição (inclusive máquina dividida por
Splitter) e ranqueia tudo junto, na Fábrica e no Balancer.

**Architecture:** `src/logic/regroup.js` (novo, puro) gera agrupamentos candidatos e uma nota rápida; `computePlan` roda o
pipeline de hoje (`generatePlans` → `evaluatePlan` → `drainPlan` → melhor balancer) no agrupamento base e nos até 4
melhores novos, guarda em cada alternativa nova o seu agrupamento (`src`, `dst`, `collectMergers`, `distSplitters`,
`regroup`) e ranqueia tudo junto. `planFor(p, a)` devolve o plano visto pela alternativa; todo consumidor de
`p.src`/`p.dst` passa por ele.

**Tech Stack:** JS puro (`src/logic`), React + TS (`src/balancer`, `src/planner`), `node --test`.

**Spec:** `docs/superpowers/specs/2026-11-01-ligacao-agrupamento-design.md`

## Global Constraints

- Todo texto novo em `src/i18n/pt.js`, `en.js`, `es.js` na mesma mudança (teste "idiomas: as mesmas chaves").
- Nomes de peça em inglês nos três (Splitter, Merger). Números com `fmt()`.
- Chaves das alternativas do agrupamento base não mudam; `#s=` antigo abre igual.
- Fluido: nada muda (sem agrupamento novo).
- No máximo 4 agrupamentos novos avaliados; cada um contribui com **uma** alternativa (a melhor dele).
- Linha comprida a mais custa `LINE_COST = 2` peças no ranking entre agrupamentos.
- Ajuste de clock: só destino; `exact = 100·a·r/(b·nominal)`, arredondado a 4 casas; mostra se 1 ≤ exact ≤ 250 e
  0,01 ≤ |exact − atual| ≤ 10.
- `npm test` e `npm run typecheck` verdes ao fim de cada tarefa.

## Review Focus

- Destino fracionado (95,79 máquinas): o agrupamento usa `N = ceil` e a taxa real por máquina (`resolveGroup`).
- Item barato em esteira grande (7,5/min, Mk6): centenas de `a`; o corte e o limite de linhas mantêm < 200 ms.
- Origem por total contínuo (`driver: 'total'` sem nominal): sem agrupamento novo, sem erro.
- Máquina acima da esteira (`perMachine > cap`): sem agrupamento novo.
- Builder com dois blocos produtores do mesmo item: só o base, owners intactos.

---

### Task 1: `regroup.js` — agrupamentos candidatos

**Files:**
- Create: `src/logic/regroup.js`
- Modify: `src/logic/index.js` (exportar), `src/logic/belts.js` (`manifoldPieces` usa `Math.ceil(l.machines)`)
- Test: `tests/regroup.test.js`

**Interfaces:**
- Produces:
  - `regroupCandidates(src, dst, cap, opts) → Grouping[]` onde `src`/`dst` são `{ N, rate, nominal, clock }` (máquinas
    inteiras, taxa real por máquina, consumo nominal a 100 %, clock 0–2.5) ou `null` (lado fixo/inelegível: usa as
    linhas base `opts.baseSrc`/`opts.baseDst`); `opts = { baseSrc, baseDst, max = 4, maxLines = 60 }`.
  - `Grouping = { key, src: Built, dst: Built, shared: number, a, q, b, units, exactClock: number|null, score }`,
    `Built` com a forma do `buildLines` (`{ lines, groups, packed: 0, warnings: [], total }`); linhas
    `{ machines, rate, partial, comp: [{ gi: 0, count, rate }], share?: q }`; `groups[0]` com os campos que o texto usa
    (`gi, N, clock, perMachine, eff, nominal, perLine, fullLines, lineRate, rem, sizes`) mais `regroup: { a, q, k, units, rest }`.
  - `key`: `r${a}x${b}` com `a` como `3`, `3h` (meia) ou `3t` (terço), e `b` número ou `eq`.
  - `clockHint(exact, current) → number|null` (regra do Global Constraints).

- [ ] **Step 1: testes** em `tests/regroup.test.js`:
  - `caso real: 42 × 130 → 96 × 56,875, Mk4 tem r3hx8 com 12 linhas de 455 → 12 de 8, 6 splitters`
    (`src={N:42,rate:130,nominal:130,clock:1}`, `dst={N:96,rate:56.875,nominal:60,clock:0.9479}`): grouping `r3hx8`
    existe, `src.lines.length === 12`, toda linha `rate` 455 e `machines` 3.5 e `share` 2, `dst.lines` 12 × 8,
    `shared === 6`, `exactClock` ≈ 94.7917, e está entre os retornados (top 4 pela nota).
  - `caso 1: 42 × 65 → 60 × 40 tem r7x10 (6 × 455 → 6 × 10)`.
  - `nenhum agrupamento passa da esteira` (todas as linhas ≤ cap + 1e-6, para 3 entradas diferentes).
  - `conserva máquinas`: soma de `machines` das linhas de origem = N; de destino = N do destino.
  - `lado null usa as linhas base` (src null → `src` é `opts.baseSrc`).
  - `item barato não explode`: `{N:300,rate:7.5}` → `{N:200,rate:11.25}`, cap 1200: < 200 ms, ≤ 4 resultados,
    nenhum com mais de 60 linhas.
  - `clockHint`: `(94.79167, 95) → 94.7917`; `(95, 95) → null`; `(80, 95) → null`; `(260, 255) → null`.
- [ ] **Step 2:** `node --test tests/regroup.test.js` → FAIL (módulo não existe).
- [ ] **Step 3: implementar.** Candidatos de `a`: inteiros `1..floor(cap/rate)` e, para cada `k ≥ 1`, `k+1/2` e
  `k+1/3` se `a·rate ≤ cap`. Unidade: inteiro = 1 linha de `a` máquinas; `k+1/q` = `q` linhas com `q·k+1` máquinas
  (a máquina extra num Splitter de `q`, `shared` += 1 por unidade). Resto de máquinas: linhas iguais o mais possível,
  cada uma ≤ `floor(cap/rate)`. Para cada `a`: `b ∈ { floor(a·r/c), floor(a·r/c)+1 (se b·c ≤ cap), eq }` (`eq` = destino
  em tantas linhas quanto a origem, tamanhos iguais o mais possível); `b ≥ 1`. Destino: `floor(M/b)` linhas de `b` +
  resto em linhas iguais ≤ `floor(cap/c)`. Descartar grupings com mais de `maxLines` linhas num lado e os de linhas
  iguais (multiconjunto de taxas, com 1e-6) às base ou a outro candidato. Nota (`score`, menor é melhor):
  `[-servedDirect, shared + LINE_COST·(srcLines + dstLines)]` onde `servedDirect` = soma de `min` pareando as linhas
  ordenadas por taxa decrescente, uma a uma. Devolver os `max` melhores. `exactClock` só quando todas as linhas de
  destino têm `b` e as de origem `a` (sem resto) e `dst.nominal > 0`: `100·a·rate/(b·nominal)` em 4 casas.
- [ ] **Step 4:** `node --test tests/regroup.test.js` → PASS; `npm test` verde.
- [ ] **Step 5:** commit "Lógica: agrupamentos candidatos da ligação (regroup.js)".

### Task 2: `computePlan` compete com os agrupamentos

**Files:**
- Modify: `src/logic/plan.js` (`computePlan`, `rankPlans`), `src/logic/index.js` (exportar `planFor`)
- Test: `tests/logic.test.js` (caso 1 atualizado + novos)

**Interfaces:**
- Consumes: `regroupCandidates`, `clockHint` (Task 1).
- Produces:
  - input novo `regroup: { src: boolean, dst: boolean }` (ausente = os dois true).
  - alternativa nova: `key = `${g.key}:${innerKey}``, `title = t('planRegroup', resumo, innerTitle)`,
    `caseLabel = t('caseModules', u, v)` quando sem resto e ligação direta, senão `t('caseRegroup', srcResumo, dstResumo)`;
    campos extras `src`, `dst`, `collectMergers`, `distSplitters`, `regroup: { key, a, q, b, units, shared, exactClock }`.
  - `planFor(p, a) → p` com `src`, `dst`, `collectMergers`, `distSplitters` da alternativa quando ela tem `regroup`.
- [ ] **Step 1: testes** em `tests/logic.test.js`:
  - `reagrupar: caso real 42 × 130 → 96 × 57 com 10 por linha` (`srcPer: 10`, `dstGroups` com `driver:'clock'`,
    count 96, clock 94.7917, nominal 60): `alternatives[0].key` começa com `r3hx8:`, `full`,
    `regroup.shared === 6`, `planFor(p, a).src.lines.length === 12`, `caseLabel === t('caseModules', 7, 16)`.
  - `caso 1`: as asserções de hoje de `doadora-1-sink`/`doadora-1-loop`/`direto` continuam; a recomendada passa a ser
    `r7x10:direto` (`full`, sem peça no meio).
  - `caso 3 no Balancer: por linha digitado fica fixo` (`srcPer: 6`, `regroup: { src: false, dst: true }`): nenhuma
    alternativa tem origem diferente de 7 × 390.
  - `fluido não reagrupa` (medium fluid): nenhuma chave com `:`.
  - `origem por total contínuo não reagrupa`.
  - `conservação` (`conserves`) em toda alternativa reagrupada dos testes acima, com `planFor(p, a).supply` (= p.supply).
- [ ] **Step 2:** rodar → FAIL.
- [ ] **Step 3: implementar.** Extrair o miolo de hoje (`generatePlans`→`evaluatePlan`→`drainPlan`→filtrar balancers)
  numa função `alternativesFor(src, dst, cap, policy, input, excess)` usada pelo base e por cada grupo. Elegibilidade do
  lado: item sólido, todos os grupos não contínuos com o mesmo `perMachine` (±1e-6), `perMachine ≤ cap`, e
  `regroup[side] !== false`. Juntar os grupos do lado em `{ N: ΣN, rate, nominal, clock }`. De cada agrupamento,
  ficar só com a primeira de `rankPlans` dele. Ranking global: `rankPlans` com custo extra das reagrupadas
  `shared + LINE_COST·(linhas usadas − linhas usadas da primeira do base)`, linhas usadas = origem fora de
  `leftovers` + destinos. `drainPlan`/`designAlts` continuam do base.
- [ ] **Step 4:** `npm test` verde (atualizar só a asserção da recomendada do caso 1 e o que mais mudar com motivo
  anotado no commit).
- [ ] **Step 5:** commit "Lógica: a ligação compete com agrupamentos novos".

### Task 3: texto e Balancer

**Files:**
- Modify: `src/logic/regroup.js` (`regroupSteps(p, a) → string[]`), `src/i18n/pt.js`, `en.js`, `es.js`,
  `src/balancer/Result.tsx` (`planSteps`, `PiecesTable`, linha "Coleta" com os Splitters da máquina dividida, dica de
  clock), `src/balancer/flow.js` (usa `planFor`), `src/balancer/Balancer.tsx` (resumo), `src/balancer/model.ts`
  (`regroup` no input: lado fixo se algum `per` digitado, a não ser que `s.regroup === true`), `src/logic/share.js`
  (`regroup: raw.regroup === true`).
- Test: `tests/logic.test.js`

**Interfaces:**
- Produces: chaves `planRegroup`, `caseModules`, `caseRegroup`, `stepRegroupShared`, `stepRegroupGroup`,
  `regroupClock`, `rowCollectSplit` nos três idiomas; `regroupSteps(p, a)` (coleta e distribuição do agrupamento novo;
  o resto do passo a passo continua do `planSteps`).
- [ ] **Step 1: testes:** `reagrupar: passo a passo explica a máquina dividida` (caso real: o primeiro passo cita
  "Splitter" e "455" em pt, en e es via `inLang`); `link guarda o regroup` (`decodeShare(encodeShare({...,regroup:true}))`).
- [ ] **Step 2:** FAIL. **Step 3:** implementar. **Step 4:** `npm test`, `npm run typecheck` verdes.
- [ ] **Step 5:** conferir no `npm run dev` o `/balancer` com o caso real (42 × 130 por linha 10 → 96 × 57) e o caso 1.
- [ ] **Step 6:** commit "Balancer: alternativas reagrupadas com passo a passo".

### Task 4: Fábrica

**Files:**
- Modify: `src/planner/model/meio.ts` (`meioInput` → `regroup` por lado: um bloco só; `meioHash` com `regroup: true`;
  tipos `PlanAlt.src?/dst?/regroup?`), `src/planner/model/meioresult.ts` (`litePlan` copia), `map/meiogeo.ts` e
  `chip.ts` (linhas da alternativa), `src/planner/model/ligacao.ts` (`FlowView.steps`, `FlowView.clock`:
  `{ block, exact } | null`), `src/planner/ui/LigacaoModal.tsx` (passo a passo do agrupamento e botão "Aplicar" que
  despacha `setClock`), i18n (`plRegroupApply`, `plRegroupSteps`).
- Test: `tests/planner/meio.test.ts`, `tests/planner/meioresult.test.ts`

- [ ] **Step 1: testes:** com a fábrica do link do dono (fixture `tests/planner/fixtures/petrobras.json`, o `#p=`
  decodificado): o meio Polymer Resin s2 → s5 tem a primeira alternativa `r3hx8:*`; `litePlan` mantém `src.lines` 12;
  `meioGeo` da alternativa tem 12 âncoras de entrada; `flowView` dá `clock.exact ≈ 94.7917` e `steps.length > 0`;
  dois produtores → `regroup.src === false`.
- [ ] **Step 2:** FAIL. **Step 3:** implementar. **Step 4:** `npm test`, `npm run typecheck`.
- [ ] **Step 5:** `npm run build && npm run preview` + `npm run smoke -- http://localhost:4173` verde; abrir o link do
  dono e conferir o modal.
- [ ] **Step 6:** commit "Fábrica: ligação usa os agrupamentos novos e sugere o clock".

### Task 5: documentação

- [ ] AGENTS.md: caso de teste 1 (recomendada reagrupada), seção da Ligação/Balancer, `regroup.js` na estrutura.
- [ ] READMEs (en, pt-BR, es): uma linha sobre a ligação achar módulos.
- [ ] `docs/backlog.md`: projeto B (fileira = posição) e sugerir tier.
- [ ] commit "Docs: ligação escolhe o agrupamento".
