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
   ganhar 40 a 60% das rondas). Ver as imagens (`IMAGENS=pasta`), também em tamanho de telemóvel.
4. O Nortada usa o `three.js` do Volta a Benfica: se o `main` o trouxer mudado, repetir os testes.
5. Enviar só o ramo e atualizar a página de teste privada (artefacto
   fe909278-1b6c-4b62-be4c-1366a1dab279) com os ficheiros mudados de `public/nortada`; no
   `index.html` da página, o importmap aponta para `./three.js`.
6. Cartão com uma pergunta de sim/não por melhoria.
7. Sim: fica. Não: `git revert`. Testar outra vez, juntar ao `main`, confirmar que
   `/nortada` no site é igual ao repositório e anotar aqui a decisão.

## O que não se pode estragar
- Ruas, prédios e relevo reais à volta da avenida
- Jogo original: nome, equipas, armas, mapa e aspeto próprios; nada copiado de outros
  jogos, nem marcas ou lojas reais
- Sem sangue
- Botões sem se sobreporem no telemóvel, e imagem Leve por omissão nos telemóveis

## Ideias
- Treino de tiro com alvos, sem adversários
- Comando de consola
- Mudar o tamanho e o sítio dos botões no telemóvel
- Mira à escolha: cor, tamanho e ponto
- Fim de tarde, noite e nevoeiro na avenida
- Marcar um sítio no mapa para os colegas
- Estatísticas guardadas: abates, vitórias, melhor arma
- Portas e galerias que abrem caminhos novos entre a avenida e os pátios
- Bots a falar: avisos curtos de onde está o adversário
- Partida curta, primeiro a 4

## Pedidos do dono
- 2026-12-30: botão de novidades no menu de entrada. Teste `fluxo.js novidades`

## Rondas
### 2026-12-29 (validada: três sim)
- Ordens aos colegas: segue-me, todos para o A, todos para o B, cada um por si
  (teclas Z, X, V; botão Ordens no telemóvel). Teste `ordens.mjs`
- Repetir a última compra na loja, com um toque ou a tecla R
- Resumo da ronda (destaque, os teus abates e dano) e quem te abateu, com que arma, a
  que distância e com quanta vida ficou. Testes `fluxo.js ronda2912` e `ronda2912tel`
- Correção: no telemóvel havia botões por cima do dinheiro, das munições e das mensagens
