<div align="center">

# SF Balancer

**Planejador de fábrica e balancer de esteiras para [Satisfactory](https://www.satisfactorygame.com/)**

Monte a cadeia como no seu planner, veja em escala e saiba como ligar.

[**Abrir o planejador →**](https://sf-balancer.vercel.app/pt)

[English](README.md) · Português · [Español](README.es.md)

[![No ar](https://img.shields.io/badge/no%20ar-sf--balancer.vercel.app-ff9b3d?style=flat-square)](https://sf-balancer.vercel.app/pt)
[![Licença: MIT](https://img.shields.io/badge/licen%C3%A7a-MIT-8fe3a4?style=flat-square)](LICENSE)
![Site estático](https://img.shields.io/badge/build-vite-15324f?style=flat-square)

<img src="docs/screenshot-pt.png" alt="Builder do SF Balancer: blocos de Pure Iron Ingot, Solid Steel Ingot, Steel Beam e Steel Pipe ligados por esteiras, com a barra do Balanço em cima" width="900">

</div>

## O problema

Uma etapa da fábrica entrega **6 linhas de 455/min** (7 refinarias cada). A próxima precisa de **5 linhas de 480/min** (12 fundições cada). Como conectar? Quantas linhas fecham, quanto sobra e onde entra o balancer?

Dá para fazer essa conta na mão toda vez, ou digitar as máquinas e deixar o planejador desenhar.

## O builder da fábrica (página inicial)

Abrindo o site você cai no builder: monte a fábrica bloco a bloco, como no Satisfactory Modeler, só que cada bloco já conhece as suas fileiras de máquinas.

- **Duas vistas, um botão no topo.** **Montar** (a principal) mostra cada bloco como um cartão: prédio, receita e número de máquinas, enxuto como o nó do Satisfactory Modeler, e portas redondas na cor do estado, ligadas por esteiras com os itens de verdade andando, mais juntos quanto maior a vazão (como no Modeler, uma curva só por link, com o ponto no meio; um subproduto que volta passa por baixo dos cartões) a um chip que diz o que cada ligação precisa (balancer "6 → 5", direto, + Sink, cano). **Planta em escala** mostra a mesma fábrica no tamanho real, na grade de fundações de 8 m. A Montar segue o zoom como uma foto (cartões, portas, esteiras e chips crescem e encolhem juntos); na Planta, nomes, portas e chips ficam legíveis em qualquer zoom. Cada vista guarda as suas posições e o seu enquadramento: arrumar a Montar não bagunça a Planta, e voltar a uma vista acha a câmera onde você deixou. Selecionar um bloco mostra no painel uma miniatura das fileiras, com "Montar fileiras".
- **Monte com os gestos do Modeler.** Duplo clique (ou botão direito) no vazio abre o seletor ali mesmo: os recursos primeiro, um quadradinho por item como no Modeler, depois as receitas e as sobras (busca, ícones, setas + Enter). Arraste da porta de um bloco para o vazio e o seletor abre filtrado nas receitas que consomem (ou produzem) aquele item; o bloco novo nasce ligado. Soltando numa porta compatível, só liga. Delete apaga, as setas movem 8 m, R gira, Ctrl+Z desfaz. Shift ou Ctrl + clique põe um bloco na seleção, Shift + arrastar no vazio desenha um retângulo de seleção e Ctrl+A (ou "Selecionar tudo" no painel) pega tudo: arraste um para mover todos, Delete apaga todos num passo só do desfazer. O painel (e um contorno tracejado na Planta em escala) mostra quanto chão a seleção ocupa, em metros e em fundações de 8 m, para fazer a base no jogo; na Planta, puxe as bordas ou os cantos do contorno (ou arraste o vazio dentro dele) para ajustar a área ao terreno.
- **Números como no Modeler, com o fluxo físico.** O bloco novo consome o que chega; fixe máquinas ou a entrada quando quiser. A falta aparece em coral na porta ("faltam 120/min"), a sobra represada em turquesa ("+330 sobrando"), a saída final da fábrica em verde, o que uma entrada sem ligação precisa receber de fora em vermelho ("entra 373/min"), e a sobra liberada vai para as outras pernas. A barra embaixo do topo resume o que entra, o que sai (produtos finais e o que chega aos blocos Container e Saída) e o que vai pro Awesome Sink, e os botões "N faltas" / "N sobras" levam a cada problema no mapa. Subproduto sem saída trava o bloco, como no jogo. Loops (borracha e plástico reciclados) funcionam, e o loop travado é apontado.
- **Origens e sobras.** Miner Mk.1–3, extratores de água, petróleo e Resource Well (pureza onde o jogo tem, clock e quantos: ele diz quantos precisa, ou você fixa) e os blocos Awesome Sink, Container e Saída para receber a sobra de propósito.
- **Monte as fileiras como no jogo.** Duplo clique no bloco (ou "Montar fileiras" no painel) abre a tela da etapa: escolha um modelo (**Fileira simples**, **Costas com costas** ou **Mergers no meio**, com Inverter) e vire, espelhe ou mova cada fileira na grade de 8 m, corte a esteira a cada N máquinas, mande-a sair pela ponta, por baixo ou por cima com um Conveyor Lift, ou junte-a com a esteira da fileira de baixo. Os avisos (esteira acima da capacidade, Merger com mais de 3 entradas) trazem o conserto de um clique. A Planta em escala desenha o mesmo arranjo, com os lifts, e as ligações recebem as linhas dele. Num par costas com costas a esteira compartilhada atravessa as duas fileiras quando isso gasta menos saídas, e "Dividir igual" reparte as máquinas de uma esteira o mais igual possível em vez de encher cada saída até o limite. A tela da etapa tem pan e zoom próprios e um resumo (taxa de cada saída, Splitters, Mergers, lifts, avisos); "← Voltar ao mapa" traz de volta.
- **Camadas.** O botão Camadas liga e desliga no mapa os ícones, os nomes, as ligações (esteiras e chips) e as portas, lembrando a escolha da Montar e a da Planta em escala separadas; "Só as máquinas" esconde as quatro. **Ligações compactas** (ligado por padrão) troca o chip de cada ligação por um ponto com o item e a vazão, como no Modeler (um ponto por link, com a vazão daquele link); o clique mostra o chip e as mesmas opções, e arrastar o ponto entorta aquela esteira (ela continua seguindo os cartões).
- **Várias fábricas.** O botão "Fábricas" no topo lista as fábricas salvas neste navegador: abrir, renomear, duplicar, apagar ou começar uma nova. Selecione alguns blocos e "Separar em nova fábrica" leva eles para outra (o que cruzava o corte vira Entrada e Saída nas duas), bom para desmontar um arquivo grande do Modeler. "Baixar backup" grava todas num `.json` e "Abrir backup" traz elas para a lista em outro PC.
- **Energia e extrator no talo.** Biomass Burner e os geradores a carvão, combustível e nucleares queimam o combustível (com água e resíduo onde o jogo tem) e a barra do Balanço soma os MW gerados, os gastos pelas máquinas, Miners e extratores (com a curva de overclock do jogo) e o saldo; na planta em escala eles ocupam o tamanho real, e as fileiras deles se montam como as de qualquer bloco de receita; o extrator aceita clock até 250 %, então um nó puro de petróleo dá 600/min como no jogo. Os recursos mostram o item com o prédio no canto, para o Oil Extractor não se confundir com o Resource Well.
- **Copiar e colar.** Ctrl+C copia os blocos selecionados com as ligações entre eles, Ctrl+V cola onde o mouse está (até em outra fábrica) e Ctrl+D duplica.
- **Entrada (container ou trem).** Uma origem de qualquer item que vem de fora da fábrica, com limite opcional; sem limite ela entrega o que pedirem e mostra quanto. É a primeira dos recursos no seletor.
- **Importar do Modeler.** O botão "Importar do Modeler" lê um arquivo `.sfmd` do Satisfactory Modeler aqui no navegador (nada é enviado), mostra o que achou (blocos, ligações, o que foi pulado ou ajustado) e, só quando você confirma, vira uma fábrica nova na sua lista. Splurgers e Storage Containers de onde alguém puxa viram ligação direta, e o Storage Container vazio vira uma Entrada sem limite. O clock das receitas vem junto. O arquivo traz o grafo e as receitas, não as taxas, então os números são recalculados aqui; a Montar mantém o desenho do Modeler e a Planta em escala ganha a proposta automática.
- **Agrupamentos espertos.** A ligação não aceita só as linhas que as fileiras dão: ela também tenta reagrupar as máquinas de cada lado, inclusive uma máquina dividida por um Splitter entre duas linhas (42 refinarias a 130/min → 12 linhas de 455 = 3½ refinarias cada, alimentando 8 de plástico por linha, sem balancer), e sugere o clock exato que fecha cada linha.
- **Ligações.** Cada ligação entre blocos é uma peça do mapa: as esteiras, Mergers, Splitters e o balancer que ela precisa, em escala e arrastável. Clique no chip dela para um resumo curto com Ver montagem (o fluxo animado, o passo a passo ou abrir no Balancer), Trocar montagem e Desligar.
- **Um painel que explica.** Selecionar um bloco abre o painel (uma folha de baixo no celular) com o problema numa frase e consertos de um clique (mandar a sobra pro Awesome Sink, reduzir as máquinas, aumentar a fonte, criar a fonte ou o destino que falta; quando uma saída enche e para a cadeia, ele diz quanto escoa e oferece mandar o excesso para uma Saída); sem seleção ele mostra a área da fábrica, os avisos e as listas. O menu "? Ajuda", no canto do mapa, tem a Legenda (cores e chips), como mexer no mapa e o tutorial completo. Na primeira visita, um tutorial curto aponta cada parte da tela (dá para pular a qualquer hora; "Tutorial completo", no menu Ajuda, mostra de novo), e o "? Como mexer" no painel e na tela da etapa mostra só os passos daquela área.
- **Modo construção.** O botão de lista no topo transforma a fábrica em passos para seguir no jogo, da matéria-prima ao produto final: colocar cada fileira (receita, clock, distância), ligar cada esteira (quantos Splitters e Mergers) e montar cada ligação, com as peças que cada passo gasta. Marque conforme constrói (o progresso fica neste navegador, por fábrica), pule para qualquer bloco, aumente o texto para a segunda tela ou o celular e veja todas as peças que falta levar. Esteiras, canos, lifts e fundações não entram na conta.
- **Um app, duas abas.** As abas Fábrica e Balancer no topo trocam sem recarregar a página, e cada uma guarda onde você parou (câmera, seleção, o que foi digitado); o idioma escolhido vale para as duas.
- Salvo no navegador, compartilhado por link. Links antigos de `/planner` e fábricas compartilhadas continuam abrindo.

Ícones e dados vêm dos arquivos do jogo: © Coffee Stain Studios.

## O Balancer (`/pt/balancer`)

A ferramenta original, para uma ligação digitada na mão: entram as taxas, saem esteiras, splitters, mergers e balancers. Links antigos de cenário (`#s=`) abrem nela.

<img src="docs/balancer-pt.png" alt="O Balancer: 42 refinarias a 65/min alimentando 60 fundições a 40/min, com as alternativas e o fluxo animado" width="900">

- **Agrupa as máquinas em linhas de esteira.** Máquinas por linha = capacidade da esteira ÷ taxa por máquina, arredondado para baixo. No destino as máquinas são divididas em linhas iguais (14 que cabem 8 por linha viram 7 + 7), e cada grupo fica com suas próprias linhas. Editável, com aviso quando a esteira estoura.
- **Liga as linhas.** Lista todas as montagens que encontra, a melhor primeiro: direto, juntando linhas inteiras, uma linha doadora dividida em partes iguais, ou o overflow de um Smart Splitter passando o excesso para uma linha que está com falta. Você escolhe o destino do excesso: represar na origem (as máquinas desaceleram) ou ir pro Awesome Sink, e aí a recomendada enche todos os destinos sem represar nada, com um Smart Splitter na saída de cada linha que sobra.
- **Monta o load balancer.** A árvore exata de splitters ("1 splitter em 2, depois 2 em 3 = 6 partes", com os 2 primeiro porque gasta menos peças), se precisa de loop, e a alternativa "dividir em mais partes e mandar as extras pro sink", com diagrama.
- **Biblioteca de balancers.** Um gerador N→M que testa dez designs (matriz, funil e borboleta, cada um também com loop ou sink para 5, 7, 10…, e a matriz com loop dividido, que divide cada entrada em 2 antes do loop para a esteira cheia não engargalar: o 1→5 de 14 peças e o 1→7 de 24 que a comunidade usa), confere cada trecho interno contra o tier da esteira, explica por que escolheu um e mostra a montagem passo a passo, com a peça do passo destacada como o holograma da build gun. No plano, o balancer é um bloco que você clica para abrir essa montagem. A lista "Balancers prontos" abre os N→M mais comuns na hora, cada um com a sua página para compartilhar (`/pt/balancer/3-para-4`).
- **Normal, borboleta ou 3D.** Escolha o estilo de montagem: designs planos, borboleta (esteiras misturadas aos pares em rodadas, 16 peças no 4→4 em vez de 20 e 48 no 8→8 em vez de 88; como ela mistura faixas distantes e é mais difícil de montar, o planejador só recomenda a borboleta quando ela economiza mais de 20% das peças, abre o 3D dela em andares; qualquer N→M de 2→2 a 9→9 e além, com faixas vazias ou faixas a mais em loop, e o 5→5 sai com 24 peças) ou uma cena 3D que você gira e aproxima, montada em torres (as peças de cada camada empilhadas, com as esteiras cruzando entre as torres) ou em andares, com a contagem de lifts e o passo a passo como o holograma da build gun: o que já foi montado fica sólido, e o passo atual fica num holograma transparente pulsando, com luzes andando nas esteiras no sentido do fluxo. As esteiras ligam como no jogo, uma por face: o splitter recebe por trás e solta pela frente e pelos lados, o merger faz o contrário, e as setas no topo de cada peça mostram quais portas estão em uso. Passe o mouse ou toque numa peça para ver só as ligações dela, ou use Seguir para acender o caminho inteiro de uma entrada ou saída. No passo a passo, Por peça vai de um splitter ou merger por vez, com cada ligação explicada: por qual lado, de onde vem e para onde vai. Normal e borboleta são desenhados vistos de cima, com as esteiras em curva entrando e saindo pelo lado certo de cada peça, como no jogo (o splitter recebe por trás e solta pela frente e pelos lados, o merger o contrário, nunca duas esteiras no mesmo lado), e o desenho sempre cabe inteiro na tela. Um seletor Esquema / Planta mostra compacto ou em escala: grade de fundações de 8 m, peças quadradas ocupando ¼ de fundação (splitter laranja com em quantas divide, merger verde-água), esteiras saindo e entrando pelos lados de verdade, e quanto espaço ocupa (em fundações e metros) e qual Blueprint Designer comporta (Mk1 4×4, Mk2 5×5, Mk3 6×6). Na planta, marcações do Blueprint Designer em escala, com o piso e a grade de fundações do designer, ajudam a fatiar um balancer em blueprints: o menor designer que comporta já aparece cobrindo ele, você adiciona quantas marcações Mk1, Mk2 ou Mk3 quiser, e Ctrl + arrastar (ou Mover marcação no celular) move uma, encaixando na grade. O Por peça vale nos dois, com cada peça numerada (#1, #2…); na planta, a esteira misturada leva a cor da saída para onde vai, e passar o mouse ou tocar numa peça mostra só o caminho dela.
- **Seus blueprints primeiro.** Liste os blueprints de balancer que você já tem (começa com 3→4) e o planejador prefere eles quando o formato bate.
- **Atalhos para quem não quer montar.** Junto de cada balancer, aponta o mod [Modular Load Balancers](https://ficsit.app/mod/LoadBalancers) e os blueprints da comunidade no [Satisfactory Calculator](https://satisfactory-calculator.com/pt/blueprints).
- **Conta as peças.** Mergers, splitters e Smart Splitters de cada trecho (coleta, meio, distribuição), na convenção k ou k−1 que você preferir.
- **Mostra o fluxo.** Um diagrama animado em que os itens andam na velocidade do tier da esteira, como no jogo, e a espessura e o espaço entre os itens seguem a taxa real. Cada peça é desenhada como no jogo (splitter com até 3 saídas, cascata de mergers com até 3 entradas, retorno do loop, Smart Splitter, um Awesome Sink por esteira), com a taxa em cada esteira; o diagrama cresce e rola para o lado, e clicar num bloco abre o detalhe.
- **Avisa.** Esteira acima da capacidade, demanda maior que a oferta, parte da doadora menor que o déficit, linhas incompletas.
- **Fluido também.** Troque para "Fluido (cano)" e ele usa Pipeline Mk1 (300) e Mk2 (600 m³/min). Cano não tem splitter, então no lugar do balancer ele junta e divide os canos com Pipeline Junctions em canos coletores que respeitam a capacidade, e quando um cano de origem tem mais do que um coletor precisa, uma junction passa o resto para o próximo.
- **Desfazer e refazer.** Ctrl+Z desfaz e Ctrl+Y (ou Ctrl+Shift+Z, Cmd no Mac) refaz qualquer mudança nas entradas, mesmo digitando num campo, e o resultado volta junto. Uma digitação seguida é um passo só; o histórico vale enquanto a página está aberta.
- **Salva e compartilha cenários.** Salve quantos cenários quiser no navegador, com o nome do item, e copie um link que leva o cenário inteiro, para abrir em outro computador ou mandar para um amigo.
- **Reporte um caso estranho.** Um link no fim do plano abre uma issue no GitHub já preenchida com o link do cenário e a montagem mostrada, e você só descreve o que parece errado.
- **Se explica.** Todo campo e resultado tem um `?` com uma explicação curta, e no fim da página tem a seção "Como funciona".
- **Três idiomas:** English, Português (Brasil) e Español.

## Regras do jogo que ele respeita

| Peça | Comportamento |
| --- | --- |
| Esteiras | Mk1 60, Mk2 120, Mk3 270, Mk4 480, Mk5 780, Mk6 1.200 itens/min (1.0). |
| Splitter | Até 3 saídas, divide igual. A divisão direta só chega em produtos de 2 e 3, então 1/5 ou 1/7 pedem loop ou partes extras pro sink. |
| Merger | Até 3 entradas, alternando entre elas. Uma linha de complemento em série por vários mergers deixa os últimos com fome, então o planejador nunca sugere isso. |
| Smart Splitter | A saída Overflow só recebe item quando a saída Any está cheia. |
| Awesome Sink | Recebe qualquer sobra de item. Represar na origem também serve: as máquinas só desaceleram. Não aceita fluido. |
| Cano | Pipeline Mk1 300, Mk2 600 m³/min. Sem splitter: a Pipeline Junction (4 portas) junta ou divide e o fluido vai para onde tem espaço, sem garantir partes iguais. Para uma vazão certa, use uma Valve. |

O Balancer não conhece receitas: você digita as taxas do seu planner ou do jogo. O builder usa as receitas do jogo.

## Rodando localmente

É um site estático montado com Vite (Node 22.18+).

```bash
git clone https://github.com/AdolfoCarneiro/sf-balancer.git
cd sf-balancer
npm install
npm run dev       # servidor local
npm run build     # build de produção em dist/
```

Testes (lógica, idiomas e o modelo do builder), a checagem de tipos do builder e um smoke de ponta a ponta dos gestos contra o preview:

```bash
npm test
npm run typecheck
npm run build && npm run preview   # depois, em outro terminal:
npm run smoke -- http://localhost:4173
```

Para testar como em produção (nginx servindo o build, com as rotas `/pt`, `/es`, `/balancer`, `/pt/balancer` e `/es/balancer`), rode `docker compose up --build` e abra http://localhost:8080. Para limpar: `docker compose down --rmi local`.

## Como o código está organizado

```
index.html            o app aberto na Fábrica (HTML base em inglês, para os buscadores)
balancer.html         o mesmo app aberto no Balancer (só o <head> muda, para os buscadores)
src/main.tsx          a entrada da página Fábrica (o Balancer baixa quando a aba dele abre)
src/main-balancer.tsx a entrada da página Balancer (as duas ligam o mesmo app, src/boot.tsx)
src/shell/            o shell do app (React): troca entre as duas páginas, barra de cima comum, idioma, título
src/planner/          página Fábrica (React + TypeScript): model/ (puro: estado da fábrica, solver do fluxo, cena do mapa), worker/ (solver e ligações fora da thread principal) e ui/
src/balancer/         página Balancer (React + TypeScript, carregada sob demanda), a bancada e balancer.css
src/seo/              páginas estáticas para os buscadores (uma por rota, idioma e balancer N→M) e o sitemap, geradas no build
src/logic/            funções puras, sem DOM (agrupamento, classificação dos casos, árvores de splitter, simulação do fluxo)
src/i18n/             textos em pt, en e es
src/view3d/           cena 3D (three.js, carregado só ao abrir a aba 3D)
src/styles/           estilos comuns às duas páginas (tokens.css, parts.css)
public/               estáticos (favicon, og.png, robots.txt, sitemap.xml, ícones do jogo em icons/)
tests/                testes da lógica e a comparação visual
vercel.json           build, headers, CSP, rotas e redirects
scripts/              geradores dos dados e dos ícones do jogo (gamedata.mjs, icons.mjs; rodam na mão, fora do build)
Dockerfile, nginx.conf, docker-compose.yml   teste local como em produção (nginx servindo dist/)
```

A lógica é função pura importada direto pelos testes no Node, sem precisar de navegador.

## Contribuindo

Issues e pull requests são bem-vindos. Algumas regras mantêm o projeto em ordem:

1. **Respeite as camadas.** As duas páginas são React + TypeScript, montadas com Vite; `src/logic` e `src/planner/model` não tocam no DOM.
2. **Todo texto visível existe nos três idiomas.** Os textos ficam em `src/i18n/` (`pt.js`, `en.js`, `es.js`) e são lidos com `t('chave')`. Chave nova entra nos três na mesma mudança; o teste `idiomas: as mesmas chaves...` quebra se faltar.
3. **Lógica em função pura, com teste.** Montagem ou regra nova ganha um caso em `tests/logic.test.js`.
4. **Não invente mecânica do jogo.** Na dúvida sobre como uma peça se comporta, abra uma issue antes.

O `AGENTS.md` tem a especificação completa e serve de instrução para agentes de IA.

## Apoie

Se a ferramenta te poupou umas contas, você pode [me pagar um café no Ko-fi](https://ko-fi.com/dofal). Totalmente opcional: a ferramenta continua grátis.

## Licença

[MIT](LICENSE). Ferramenta feita por fã, sem vínculo com a Coffee Stain Studios. Satisfactory é marca registrada da Coffee Stain Studios; os ícones e dados do jogo no builder são © Coffee Stain Studios.
