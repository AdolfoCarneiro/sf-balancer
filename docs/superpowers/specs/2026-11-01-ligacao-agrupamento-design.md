# Ligação inteligente: o meio escolhe o agrupamento (projeto A)

Data: 2026-11-01. Dono: Adolfo. Autonomia total dada ao builder ("tu tem autonomia pra fazer tudo ai do jeito que achar
melhor"); o que está marcado como **decisão do builder** foi escolhido sem perguntar.

## Por que

Caso real (fábrica "Petrobrás"): 42 refinarias de Polymer Resin (alt) a 130/min cada → 96 Residual Plastic a 95 %
(57/min cada), Mk4. O bloco das refinarias estava em "Por linha 10", então a coleta virou 4 linhas de 1.300 + 1 de 260
numa esteira de 480. O meio recebeu essas linhas prontas e a melhor coisa que achou foi uma borboleta 5→12 em que cada
destino recebe 181,7 de 455. O dono desistiu do app e montou na mão (pares de refinarias, 21 linhas de 260).

A solução boa, achada na conversa, não é balancer nenhum: **7 refinarias → 2 linhas de 455** (3 inteiras + metade da
4ª por um Splitter de 2 saídas), cada linha alimenta **8 de plástico** (456; a última roda a 98 %), 6 módulos iguais,
96 máquinas, Mk4, sem sobra, sem rabo, 6 Splitters a mais. E com o clock em 94,79 % fecha exato.

O defeito de fundo: hoje o `computePlan` (`src/logic/plan.js`) recebe as **linhas** já feitas (do "Por linha"/"Fecha a
cada N" do bloco, ou do `buildLines` pelo tier) e só procura como ligar N linhas em M. Ele nunca pergunta "e se a coleta
ou a distribuição fossem agrupadas diferente?". Quando a entrada vem torta, o único que sobra é o balancer.

A pergunta passa a ser **qual a melhor forma de ligar essas máquinas naquelas**, não "como ligo essas linhas".

## Objetivos

1. O meio passa a considerar **agrupamentos** alternativos dos dois lados (quantas máquinas por linha de coleta e de
   distribuição), inclusive **máquina dividida** (meia máquina por Splitter de 2, um terço por Splitter de 3), além do
   agrupamento que vem do bloco.
2. Para cada agrupamento, as ligações de hoje (direto, juntar, doadora, redistribuir, balancer, sem represa) continuam
   sendo geradas; todas as alternativas competem num ranking só.
3. O ranking reflete o custo de montar de verdade: primeiro alimentar o máximo, depois sem sobra/rabo, depois menos peças
   (Splitters da máquina dividida contam), menos esteiras, e balancer (sobretudo borboleta) só quando nada mais simples
   serve. No caso real, o módulo 3,5 → 8 tem que ganhar.
4. **Ajuste sugerido**: quando um agrupamento fecharia exato mexendo no clock do destino (ou da origem), a alternativa
   diz isso ("com 94,79 % no Residual Plastic fecha exato"). Na Fábrica, um botão aplica. Nada muda sozinho.
5. Vale para as duas páginas: a lógica é `src/logic/`, então o Balancer (`/balancer`) ganha as mesmas alternativas.
6. Tudo nos três idiomas (pt, en, es), como manda o AGENTS.md.

## Não-objetivos (agora)

- **Fileiras (projeto B)**: a tela da etapa não desenha os cortes nem o Splitter da máquina dividida da alternativa
  escolhida, e o "Por linha" continua como está. A montagem do agrupamento novo fica explicada na ligação (chip, mini
  painel, modal, passo a passo, Balancer). Projeto B vai separar fileira (posição) de linha (logística) e fazer a etapa
  ler as linhas da ligação.
- Sugerir trocar o tier da esteira (ex.: Mk5 permitiria 4 refinarias = 520 → 9 de plástico). Fica no backlog.
- Fluido: o modo cano continua como hoje (sem Splitter, a Pipeline Junction não divide igual). Sem agrupamento novo em
  fluido.
- Meios com várias produtoras ou várias consumidoras de taxas diferentes: continuam só com o agrupamento do bloco
  (ver "Escopo do reagrupamento").

## Anti-objetivos (falha mesmo funcionando)

- Gerar alternativas que ninguém monta: módulos exóticos, frações que não saem de um Splitter, 40 alternativas quase
  iguais na lista.
- O caso real não dar o módulo 7 → 16 (2 × 455 → 8) como primeira opção.
- Ficar lento: o meio roda no worker a cada edição; uma ligação grande não pode travar a tela.
- Mudar o clock, as máquinas ou o arranjo de um bloco sem o clique do dono.
- Quebrar links compartilhados (`#s=`, `#p=`) e a montagem já escolhida (`Factory.alts`): a chave das alternativas do
  agrupamento de hoje não muda.

## Como funciona

### Agrupamento

Um **agrupamento** é o par (linhas de origem, linhas de destino). O de hoje (o que o bloco/`buildLines` dá) é o
agrupamento **base** e continua sempre presente, com as mesmas chaves de alternativa de hoje.

Os agrupamentos novos saem das máquinas, não das linhas:

- Origem: `N` máquinas a `r`/min cada (taxa real, com clock). Linha de origem de tamanho `a`, com `a` inteiro ou
  `k + 1/2` ou `k + 1/3`, e `a · r ≤ cap`.
  - `a = k + 1/2`: as linhas vêm em pares que dividem uma máquina (Splitter de 2 na saída dela, uma saída para cada
    linha). Um par usa `2k + 1` máquinas.
  - `a = k + 1/3`: trios que dividem uma máquina (Splitter de 3). Um trio usa `3k + 1` máquinas.
  - O que não fecha um par/trio/linha inteira vira linha(s) de resto, empacotadas até `cap` (como o `buildLines`).
- Destino: `M` máquinas a `c`/min cada. Linha de destino de `b` máquinas, `b · c ≤ cap`. Para cada `a`, os `b`
  candidatos são:
  - `floor(a·r/c)` e `floor(a·r/c) + 1` (o primeiro sobra um pouco por linha, o segundo falta um pouco: o ranking
    decide; no caso real 455/57 = 7,98 → `b = 8` falta 1/min por linha e mesmo assim alimenta tudo o que existe);
  - "o mesmo número de linhas": `M` dividido em tantas linhas quantas a origem tem, o mais igual possível.
  - Resto do destino: linha(s) com as máquinas que sobram, até `cap`.
- A máquina dividida entra na linha como fração (`machines: 3.5`) e a linha guarda a divisão (`share`: em quantas
  partes a máquina compartilhada vai, 2 ou 3), para contar peças e explicar a montagem.

### Escopo do reagrupamento

Um lado pode ser reagrupado quando todos os grupos dele vêm de **um bloco só** e têm a **mesma taxa por máquina**
(um bloco com arranjo editado pode dar vários grupos, um por tamanho de linha, todos com a mesma taxa: juntam-se em
`N` máquinas). Item sólido, taxas finitas e > 0. Dois blocos do mesmo lado (mesmo com a mesma receita): só o base,
para não misturar máquinas de blocos diferentes numa linha. Origem por extrator/Miner/Entrada também vale.
As linhas novas pertencem ao bloco daquele lado (`owners`).

**Quem pode reagrupar cada lado** (decisão do builder, revisão):
- **Fábrica:** os dois lados, sempre, mesmo com "Por linha" ou "Fecha a cada N" digitado. A fileira está virando só
  posição (projeto B), e o caso real só se resolve ignorando o "Por linha 10" do dono.
- **Balancer:** um lado com "por linha" digitado (`per > 0`) fica fixo, porque ali o campo é a escolha explícita do
  agrupamento (caso de teste 3 do AGENTS.md: "eu forço 6 por linha"). O lado automático pode ser reagrupado.
  Entra no input do `computePlan` como `regroup: { src, dst }` (ausente = os dois, como na Fábrica).

### Busca e corte

`a` vai de 1 até `cap/r` (inteiros e as frações acima). Para itens baratos isso pode passar de centenas de
agrupamentos, e cada um roda o `generatePlans` + `evaluatePlan` (simulação). Então:

1. Para cada agrupamento candidato, uma **nota rápida** sem simulação: o que o pareamento direto linha a linha
   alimenta (`Σ min(oferta da linha i, demanda da linha i)`), a sobra e os rabos, e as peças estimadas (Splitters da
   máquina dividida + manifolds).
2. Só os melhores (**decisão do builder**: até 4 agrupamentos novos, além do base) vão para a geração e simulação
   completas.
3. Agrupamentos que dão exatamente as mesmas linhas do base ou de outro candidato são descartados.

### Alternativas e ranking

Cada alternativa passa a carregar o **seu** agrupamento: `src.lines` e `dst.lines` (no base, os de hoje). Tudo que lê
`plan.src.lines`/`plan.dst.lines` para desenhar ou contar uma alternativa (mapa, chip, modal, fluxo SVG, passo a passo,
3D, tabela de peças do Balancer) passa a ler as da alternativa.

Chave: as alternativas do base mantêm a chave de hoje. As de um agrupamento novo ganham um prefixo estável derivado do
agrupamento (ex.: `g3.5x8:direto`), para a escolha do dono sobreviver a recálculos enquanto o agrupamento existir.

Ranking (em cima do `rankPlans` de hoje; **decisão do builder** nos pesos exatos). Sem proteção para o base: se um
agrupamento novo é melhor, ele vai primeiro, inclusive em fábricas salvas sem montagem escolhida (é a melhora que se
quer). Isso muda a recomendada do caso 1 do AGENTS.md: "6 × 455 → 6 linhas de 10 fundições, direto" alimenta tudo sem
peça nenhuma no meio, contra a doadora com 8 peças. O AGENTS.md e os testes passam a dizer isso; as alternativas do
base (doadora com sink/loop) continuam lá, com as mesmas chaves e números.

1. Alimenta tudo (`full`); se nenhuma alimenta, a que serve mais.
2. Menos represado no meio e menos sink.
3. Custo de montar: peças do meio + Splitters das máquinas divididas + (no agrupamento novo) a diferença de
   mergers/splitters de manifold em relação ao base, e a penalidade de borboleta de hoje.
   Cada linha a mais atravessando entre as etapas (linhas de origem usadas + linhas de destino, contra o base) custa
   como 2 peças: uma esteira comprida dá trabalho. Assim 10 linhas diretas não ganham de 6 → 5 com doadora só por
   economizar 8 peças.
4. Empate: menos linhas.

Assim, no caso real: o base só alimenta tudo com balancer (borboleta 5→12, muitas peças, e nem alimenta: as linhas de
1.300 estouram); o módulo 3,5 → 8 serve tudo o que existe com 6 Splitters e zero peças no meio (ligação direta 12 → 12).

### Rótulo e explicação

- `caseLabel` novo para o agrupamento novo: "Módulos: 7 de origem → 16 de destino" quando dá módulos iguais;
  senão "Reagrupado: 12 linhas de 455 → 12 linhas de 8".
- Título da alternativa diz o agrupamento + a ligação ("Reagrupar em 12 × 455 · direto").
- Passo a passo (texto do plano, primeiro): como montar a coleta (quais máquinas em cada linha, onde vai o Splitter da
  máquina dividida), a distribuição (quantas por linha) e então a ligação de sempre.
- O diagrama do fluxo mostra a máquina dividida como um Splitter antes das linhas que ela alimenta (no `flowNet` é uma
  peça a mais por máquina dividida; **decisão do builder** se a primeira versão desenha isso ou só conta e explica).

### Ajuste sugerido

Para a alternativa de um agrupamento novo em que oferta da linha (`a·r`) e demanda da linha (`b·c`) quase batem, mostra o
clock que faz bater:

- Só o destino (subir a origem custa Power Shard; fica fora). `clock' = 100 · a·r / (b · nominal)`, onde `nominal` é o
  consumo por máquina a 100 %, se o destino é receita ou gerador, `clock'` fica em 1–250 %, difere do `block.clock`
  em ≥ 0,01 e ≤ 10 pontos (**decisão do builder**).
- Vale para bloco fixado e calculado: no calculado o solver recalcula as máquinas com o clock novo, e com o clock exato
  dá o mesmo número (96 no caso real).
- Formato do clock: 4 casas no máximo, como o jogo aceita (o jogo aceita clock com casas decimais).
- Fábrica: botão "Aplicar" no modal da ligação (e no mini painel, se couber) que muda o clock do bloco de destino
  (uma ação do desfazer). Balancer: só o texto.

### Desempenho

O `computePlan` já é cúbico nas linhas e tem o `MEIO_MAX_LINES`. O reagrupamento não pode piorar o caso grande: o
corte em até 4 agrupamentos e a nota rápida linear garantem; se o base já é `tooLarge`, os agrupamentos novos com
menos linhas ainda podem ser avaliados (podem ser a saída: 120 linhas de 1 máquina viram 30 de 4). Meta: o caso real e
o caso 1 do AGENTS.md rodam em < 50 ms no `npm test`.

## Testes que o projeto tem que passar

- Caso real: 42 × 130 → 96 × 57, Mk4, origem com "Por linha 10": a primeira alternativa é o agrupamento 3,5 → 8
  (12 linhas de 455 → 12 de 8), alimenta tudo o que existe, 6 Splitters de máquina dividida, sugere 94,79 %.
- Mesmo caso com o agrupamento de origem já bom (7 por linha não cabe: 910 > 480; usar 3 por linha): não piora.
- Os três casos de teste do AGENTS.md continuam dando o mesmo resultado no agrupamento base (chaves e números).
  Caso 1: a recomendada passa a ser o reagrupamento 6 × 455 → 6 × 10 direto (o teste diz isso). Caso 3 no Balancer
  (6 por linha digitado): a origem fica em 7 × 390, só o destino pode ser reagrupado.
- Fluido: nada muda.
- Meio com dois produtores de taxas diferentes: só o base.
- Link antigo `#s=` com `selectedKey` do base abre a mesma montagem.
- Idiomas: chaves novas nos três.
- Desempenho: item de 7,5/min em Mk6 (160 por linha) não estoura o tempo.

## O que fica para o builder

Nomes de funções e arquivos, onde exatamente a nota rápida mora, a forma do campo `share`, os pesos finos do ranking,
o texto exato nos três idiomas, como o mapa da Fábrica liga as linhas novas às portas dos blocos (o bloco não sabe do
agrupamento novo até o projeto B: o mapa pode ancorar as linhas do agrupamento na porta do bloco como hoje faz com as
linhas que o `buildLines` dá).

## O que mudou na implementação (2026-11-01)

- Só as **2** melhores reagrupadas entram na lista (4 eram variações quase iguais).
- **Fábrica com `base-first`:** até o projeto B, o agrupamento de hoje que já enche tudo continua o recomendado; o
  reagrupado lidera só quando o de hoje não dá conta (o caso real). Sem isso, a fábrica de exemplo desenhava 6 esteiras
  em 5 fileiras e cruzava esteira na Planta. No Balancer o ranking é livre (caso 1 recomenda `r7x10:direto`).
- Desempate de 0,1 por linha de resto; `served` comparado com tolerância (a simulação dava 5.459,9999 contra 5.460 e um
  balancer de 156 peças ganhava da ligação direta).
