# Backlog

Ideias combinadas para seguir depois, de qualquer máquina. Nada aqui está planejado nem começado.

## Prioridades (escolhidas em 2026-10-24)

### 1. Casos estranhos do jogo viram teste

- Vai surgindo jogando. Cada caso esquisito vira um teste em `tests/logic.test.js`, partindo do link do cenário (`#s=`) ou do botão de reportar no GitHub.
- **Smart / Programmable Splitter (Overflow, Any):** em alguns cenários pode resolver com menos peças que um balancer exato. Confirmar a mecânica antes de implementar.

### 2. Builder (planner 2D): fases 1 a 5 e a reforma visual feitas

- Specs: [`2026-10-25-planner-2d-design.md`](superpowers/specs/2026-10-25-planner-2d-design.md) (fase 1: cadeia, meio nas ligações, etapa aberta), [`…-fase2-design.md`](superpowers/specs/2026-10-25-planner-2d-fase2-design.md) (fase 2: mapa em escala) e [`…-fase3-design.md`](superpowers/specs/2026-10-25-planner-2d-fase3-design.md) (fase 3: montar como no Modeler, fluxo físico, ligação arrastável com modal, origens e sobras, ícones). O builder é a página inicial (`/`) e a ferramenta original foi para `/balancer`.
- **Reforma visual (feita):** spec [`2026-10-25-builder-reforma-visual-design.md`](superpowers/specs/2026-10-25-builder-reforma-visual-design.md), protótipo e capturas aprovados em `superpowers/research/2026-10-25-reforma/`. Montar (cartões com a faixa das fileiras, portas pelo estado, esteiras animadas, chips) e Planta em escala, Balanço com "N faltas/N sobras", mini painel do chip, painel com a frase do problema e consertos de um clique, seletor maior, dica de primeiro uso e Legenda.
- **Ficou de fora da reforma (para o dono decidir):**
  - Celular: o topo ocupa três linhas (abas, Montar/Planta + desfazer, Compartilhar + idiomas) e os controles do mapa quebram em duas (a Legenda entrou); a dica de primeiro uso cobre boa parte do mapa até "Entendi". Cartões se sobrepõem no zoom mínimo do celular (60 %), e aí o rótulo de uma porta pode cobrir o cartão vizinho.
  - Planta: o chip de uma ligação pequena fica em cima das portas dela (o chip ganha o clique; a porta só pega fora dele). A troca Montar → Planta mantém o centro e o zoom permitido, então a Planta abre bem perto até "Mostrar tudo".
  - O modal da ligação continua o da fase 3 (o protótipo mostra um desenho mais simples, "Montagem: Iron Ingot, 6 → 8", com o passo a passo embaixo).
  - Pequenos adiados das revisões: fórmula da faixa e `CARD_HEAD` duplicados entre `model/map/cards.ts` e `ui/draw/cards.ts`; algumas cores fixas no desenho; o cano tem casca (o spec diz sem); o chip não distingue loop de balancer; o zoom/arraste do usuário não cancela a animação de 300 ms do "ir até o problema"; "Novo bloco" abre o seletor no alto e no meio, não onde se olha; `factoryBalance` é O(blocos × links); consertos recalculados a cada render; layout de 721–900 px não desenhado; contagem de produtoras por link em `fixes.ts` (não por bloco).
- **Fase 4 (feita):** arranjo das fileiras (Fileira simples, Costas com costas e Mergers no meio, com Inverter; virar, espelhar e mover fileiras, cortar, sair pela ponta, por baixo ou por cima com Conveyor Lift, juntar esteiras, avisos com conserto) na tela da etapa, valendo na Planta e nas ligações; Montar enxuta como o nó do Modeler, com a miniatura das fileiras no painel; botão Camadas. Spec: [`2026-10-26-builder-fase4-fileiras-design.md`](superpowers/specs/2026-10-26-builder-fase4-fileiras-design.md). O dono tirou do backlog (2026-10-26, "não vejo isso como relevante"): portas reais dos prédios, andares/andar de logística desenhado, Blueprint Designer no mapa e medidas reais de Miner, extratores e Container.
- **Fase 5 (feita):** saídas espertas (linha atravessando os pares do center e "Dividir igual"), tela da etapa refeita (câmera própria, painel por seleção, resumo com taxas, "← Voltar ao mapa"), Montar e Planta com posições independentes e "Mover junto", importar `.sfmd` do Modeler (posições só na Montar), tutorial com "Pular" e "? Como mexer", e o solver com meio passo quando a volta cheia não converge. Spec: [`2026-10-26-builder-fase5-design.md`](superpowers/specs/2026-10-26-builder-fase5-design.md).
  - **Limites conhecidos (honestos):** um loop que trava de verdade (o `rocket fuel factory.sfmd` importa com "loop travado": Turbofuel e Rocket Fuel se esperando) continua travado, e o meio passo só ajuda quando existe ponto fixo; a Planta proposta para o foguete (24 blocos) não tem blocos sobrepostos, mas rótulos e chips em px de tela se empilham até dar zoom; o `.sfmd` não traz taxas, então o que o Modeler mostrava de fluxo pode diferir do recalculado aqui; a linha atravessando só vale no center e não com saída pela ponta.
- **Ficou de fora da fase 3:** copiar e colar (a seleção múltipla veio na fase 4: Shift+clique, Shift+arrastar, Ctrl+A e apagar vários), gerar a cadeia pela meta no mesmo canvas (só como ajuda, nunca o fluxo principal), energia, somersloop, sub-fábricas.
- **Adiados das revisões da fase 3 (pequenos):** ligação colada fora da grade pula até 4 m no primeiro empurrão; o seletor pode perder o foco sem fechar; `model/picker.ts` importa de `ui/icons.ts`; nomes de receita forçados podem cobrir vizinhos; o desenho proposto para fábricas grandes cruza muita esteira (10 blocos de 200 máquinas: colunas de ~1,4 km e 1.753 cruzamentos, mesmo com "Propor de novo") até o usuário arrumar.
- **Portas mudam de lugar na primeira abertura:** blocos sem posição salva são posicionados de novo quando a geometria das ligações chega do worker, e as portas andam junto (quem é rápido pode errar a porta; o smoke espera a geometria).
- **Capturas antigas:** `docs/screenshot*.png` ainda mostram o Balancer como página inicial; refazer com o builder.
- **Conhecido:** a borboleta com loop é desenhada plana (a pegada fica maior que a real, rotulada "N andares"); os tamanhos das peças de fluido (cano, Junction, Valve) são estimativas e vêm marcados como tal.
- Ideia original da planta:

- A "planta vista de cima": cada linha vira uma fileira de máquinas no tamanho real, com o comprimento do manifold, as fundações ocupadas e onde ficam o meio e o balancer. Sem receitas, partindo das linhas e grupos que a ferramenta já calcula. Não é editor livre da fábrica nem ligação de etapas em cadeia.

## Ligação escolhe o agrupamento (projeto A feito em 2026-11-01)

Spec [`2026-11-01-ligacao-agrupamento-design.md`](superpowers/specs/2026-11-01-ligacao-agrupamento-design.md). Próximos:

- **Projeto B: fileira é posição, linha é da ligação.** Hoje o "Por linha" e o "Fecha a cada N" da etapa decidem as linhas, e a ligação reagrupada só explica a montagem no modal. O B separa: a fileira vira só onde as máquinas ficam, a tela da etapa desenha os cortes e o Splitter da máquina dividida que a ligação escolheu, e "arrumar as fileiras pelas linhas" num clique. Quando entrar, a Fábrica pode tirar o `regroupRank: 'base-first'` e a Planta não precisa mais espalhar esteiras (`spread`).
- Sugerir trocar o tier (ex.: Mk5 deixaria 4 refinarias = 520 → 9 de plástico).
- Desenhar o Splitter da máquina dividida no diagrama do fluxo (hoje só conta e explica).
- Reagrupar meios com vários blocos do mesmo lado (hoje só o base).

## Ideias do Satisfactory Architect (2026-12-27)

O app do Bitz (https://satisfactoryarchitect.com, trailer https://www.youtube.com/watch?v=ePDKncSCFNI) lê o save e diagnostica; ainda não saiu. **Feito daqui:** o modo construção (passos marcáveis, peças para levar, letra grande). Possíveis próximos, sem compromisso:

- Rastrear na Montar: "o que alimenta" / "para onde vai", apagando o resto.
- Acessibilidade: cores para daltonismo e o Mk da esteira marcado também por risquinhos.
- Simular a fábrica enchendo (quanto demora até estabilizar).
- Ler o save (receitas liberadas, estoque) com `@etothepii/satisfactory-file-parser` (MIT); testar antes com save grande.
- Progresso do modo construção entre aparelhos (hoje fica no navegador).

## App único (feito em 2026-10-29)

Fábrica e Balancer viraram um app só (`src/shell/`): a aba troca sem recarregar e as duas páginas guardam o estado. Próximos passos possíveis, sem compromisso:

- ~~Passar o Balancer para React~~ (feito no mesmo dia: a página, a biblioteca e a bancada, que o modal da ligação da Fábrica também usa). Dá para ir além e dividir mais peças com a Fábrica (campos, botões, diálogos).
- "Abrir no Balancer" no modal da ligação poderia trocar de aba dentro do app em vez de abrir uma aba nova do navegador.
- O link antigo `/#s=` ainda recarrega até o `/balancer` (script no `<head>` do `index.html`); dá para o shell abrir direto.
- **Bug antigo, já no master:** o cenário `builder-planta` da captura visual dá timeout num clique (nas duas versões); investigar o cenário.

## Futuro (depois da planta)

- Daí para frente, evoluir na linha do chão e das marcações do Blueprint Designer (já feitos na planta da biblioteca).

## Sugeridas e não priorizadas

Ficam registradas, sem compromisso: um tier de esteira por trecho (coleta, meio, distribuição), custo de material da montagem (peças, metros de esteira e lift), checklist de montagem salvo no cenário, modo compacto para segunda tela, layout de impressão.
