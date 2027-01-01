# Nortada: diário de melhorias

Três melhorias por dia, para o dono do jogo validar. Nada entra no `main` (e portanto
em `/nortada`) sem um "sim". Separado dos outros jogos: não mexer neles.

## Como se faz uma ronda
1. Trazer o `main` para o ramo `claude/hopeful-thompson-i03ces`. Se a ronda anterior
   ainda não tem resposta, não se começa outra: volta-se a mostrar o cartão.
2. Escolher três melhorias pequenas mas que se notem a jogar. Primeiro o que o dono do
   jogo pediu ou criticou, depois as ideias abaixo. Um commit por melhoria, para se
   poder retirar sozinha com `git revert`. O mesmo commit acrescenta a sua linha a
   `public/nortada/novidades.js` (o botão Novidades do menu), com a data da ronda.
3. Testes de `testes/` em paralelo, no máximo três browsers de cada vez, mais um teste
   por melhoria. Se mexer nos bots, medir o equilíbrio com `partidas.mjs` (a Maré deve
   ganhar 40 a 60% das rondas; são precisas mais de 2000 rondas, quatro vezes `equilibrio.mjs 200` ao mesmo tempo: o dinheiro
   arrasta as rondas seguintes e, com menos, o acaso vale 5 pontos). Ver as imagens (`IMAGENS=pasta`), também em tamanho de telemóvel.
4. O Nortada usa o `three.js` do Volta a Benfica: se o `main` o trouxer mudado, repetir os testes.
5. Enviar só o ramo e atualizar a página de teste privada (artefacto
   fe909278-1b6c-4b62-be4c-1366a1dab279) com os ficheiros mudados de `public/nortada`; no
   `index.html` da página, o importmap aponta para `./three.js`.
6. Cartão com uma pergunta de sim/não por melhoria.
   Com o agente ligado (`fabrica/AGENTE.md`), é ele que responde, a seguir aos testes,
   e não se espera pelo dono; cartão só no que ele deixar como "pergunta".
7. Sim: fica. Não: `git revert`. Testar outra vez, juntar ao `main`, confirmar que
   `/nortada` no site é igual ao repositório e anotar aqui a decisão.

## O que não se pode estragar
- Ruas, prédios e relevo reais à volta da avenida
- Jogo original: nome, equipas, armas, mapa e aspeto próprios; nada copiado de outros
  jogos, nem marcas ou lojas reais
- Sem sangue
- Botões sem se sobreporem no telemóvel, e imagem Leve por omissão nos telemóveis

## Ideias
- Equilíbrio com nevoeiro: a Maré ganha 38% das rondas (o resto já está acima de 40%)
- Portas e galerias que abrem caminhos novos entre a avenida e os pátios
- Duas ruas novas ou um segundo mapa, à volta do Largo
- Uma arma diferente para cada colega, conforme o feitio

## Pedidos do dono
- 2026-12-30: botão de novidades no menu de entrada. Teste `fluxo.js novidades`

## Rondas
### 2027-01-01, fim da tarde (validada: três sim)
- Partida curta: primeiro a 4 (troca à 4.ª ronda, no máximo 6), ou 20 abates no Vale-tudo. Teste
  `fluxo.js curta`. De caminho, a câmara do Vale-tudo deixou de ter um ângulo inválido antes de o
  jogador aparecer
- Botões no telemóvel: em Definições, arrastar e mudar o tamanho de cada um, com aviso do que fica
  sobreposto. Guarda-se à parte para o telemóvel deitado e ao alto. Teste `fluxo.js botoes`
- Quem te abateu: nos primeiros 2,6 s a câmara vira-se para o autor, com o nome por cima. Teste
  `fluxo.js quem`
- Erro apanhado já depois do sim, antes de ir para o site: as equipas não trocavam de lado a meio.
  Corrigido. Teste `duracao.mjs`, que falha na versão com o erro

Os bots não mudaram. Retirar só uma das três pode pedir acerto à mão em `novidades.js`.

### 2027-01-01 (validada: três sim)
- Equilíbrio: a Maré ganhava 37,6% das rondas (2526 rondas) e ganha 42,2% (3820). Parados, os
  defesas ganham 1,3 duelos por cada um que perdem; em andamento perdem 2. Por isso quem guarda um
  posto deixa de mudar de sítio e sai menos da proteção. Não ganharam pontaria nem rapidez.
  Passeio 41%, Difícil 44%, noite 45%, nevoeiro 38% (cerca de 800 a 1100 rondas cada). Teste `equilibrio.mjs`
- Marcar um sítio para os colegas: T, botão do meio, Ordens no telemóvel ou manípulo direito do
  comando. Dura 30 s. Testes `ordens.mjs`, `fluxo.js marca` e `marcatel`
- Estatísticas guardadas no aparelho, com botão ao lado de Novidades. Teste `fluxo.js estat`

Experimentado e sem efeito no equilíbrio: reação mais rápida dos defesas, agachar, desligar em
menos tempo, rodar menos entre postos.

### 2026-12-31 (validada: três sim)
- Os colegas avisam quando dão com alguém: quantos são e onde, e o sítio pulsa no mapa.
  Testes `avisos.mjs`, `fluxo.js avisos` e `avisostel`
- Comando de consola: jogo, menus e loja. Ficheiro `comando.js`. Testes `fluxo.js comandoc`
  (menus e loja) e `comandoj` (jogo), com um comando a fingir; falta experimentar num verdadeiro
- Noite, à escolha em Tempo: candeeiros, janelas e montras acesos. Testes `fluxo.js tempo` e `noite`

De noite os bots veem a 75 m e o equilíbrio não muda: Maré 35% de noite, 36% de dia (cerca de 800
rondas cada). Na versão do site dá 37%: os 43% de 30 de dezembro vinham de poucas partidas.
Peso no modo Leve, sem placa gráfica: 277 ms por imagem antes e 276 agora de dia; 312 de noite (mais 13%).
As três mexem nas mesmas linhas de `novidades.js`: num "não", o `git revert` pode precisar de acerto à mão.

### 2026-12-30 (validada: três sim)
- Treino de tiro: um minuto contra alvos, com qualquer arma, pontaria e recorde por
  dificuldade. Testes `treino.mjs`, `fluxo.js treino` e `treinotel`
- Mira à escolha nas Definições: cor, forma e tamanho. Teste `fluxo.js mira`
- Pôr do sol e nevoeiro, à escolha no menu. Testes `fluxo.js tempo` e `tempoalta`
- Correções: a mira da Milhafre era um disco preto que tapava o alvo; o botão de repetir,
  no fim da partida, quase não se lia; no telemóvel, os títulos ficavam por cima do marcador
  e, ao alto, o polegar tocava em Loja e Recarregar. Teste `fluxo.js alto`

Com nevoeiro os bots veem a 60 m em vez de 100: a 46 m a Maré ganhava só 34% das rondas,
a 60 m ganha 41 a 50% (43% com bom tempo). Peso no modo Leve, sem placa gráfica: 236 ms
por imagem antes, 233 a 239 ms agora. As três mexem nas mesmas linhas de `novidades.js`:
num "não", o `git revert` pode precisar de acerto à mão, e a linha dessa novidade sai também.

### 2026-12-29 (validada: três sim)
- Ordens aos colegas: segue-me, todos para o A, todos para o B, cada um por si
  (teclas Z, X, V; botão Ordens no telemóvel). Teste `ordens.mjs`
- Repetir a última compra na loja, com um toque ou a tecla R
- Resumo da ronda (destaque, os teus abates e dano) e quem te abateu, com que arma, a
  que distância e com quanta vida ficou. Testes `fluxo.js ronda2912` e `ronda2912tel`
- Correção: no telemóvel havia botões por cima do dinheiro, das munições e das mensagens
