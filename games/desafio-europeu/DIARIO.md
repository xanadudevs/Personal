# Desafio Europeu: diário de melhorias

Uma ronda por dia, separada das do Onze 04. Nada entra no `main` (e portanto em
`/jogo`) sem um "sim".

## Como se faz uma ronda
1. Trazer o `main` para o ramo `claude/inspiring-archimedes-jykoyf`. Se a ronda
   anterior ainda não tem resposta, não se começa outra: volta-se a mostrar o cartão.
2. Escolher uma a três novidades pequenas. Primeiro o que o dono do jogo pediu ou
   criticou, depois as ideias abaixo. Um commit por novidade, para se poder retirar
   sozinha com `git revert`.
3. Correr os testes de `testes/` (cada ficheiro diz como se usa) em paralelo, no
   máximo três de cada vez, mais um teste para cada novidade. Ver as imagens, também
   em tamanho de telemóvel.
4. O Onze 04 aproveita partes do `index.html`: correr `node scripts/build-onze.mjs` e
   confirmar que continua a abrir. Não mexer em `games/onze`.
5. Enviar só o ramo. O Vercel faz o deploy de teste.
6. Cartão com uma pergunta de sim/não por novidade.
   Com o agente ligado (`fabrica/AGENTE.md`), é ele que responde, a seguir aos testes,
   e não se espera pelo dono; cartão só no que ele deixar como "pergunta".
7. Sim: fica. Não: `git revert`. Testar outra vez, juntar ao `main`, confirmar que
   `/jogo` no site é igual ao que se compilou e anotar aqui a decisão.

## O que o dono do jogo já pediu e não se pode estragar
- Por omissão só as jogadas importantes; opção de desligar as repetições
- Jogadas perigosas filmadas de perto, como na televisão; redes a mexer
- Movimentos elegantes, fintas dos mais talentosos, jogadas variadas e sem erros
- Equipamentos e estádios parecidos com os verdadeiros; pormenores de cada jogador
- Botões sem se sobreporem no telemóvel; menus ao estilo da Apple
- Nada de emblemas, logótipos ou publicidade reais

## Ideias
- Bola que ainda atravessa jogadores (4 em 1140 jogadas): quase só passes com o adversário colado
- Gala da liga no fim da época: está feita no commit 6238ad0. Para voltar, descer o título do palco (`galaShot`), medi-lo com a letra do site (`public/jogo/saira-800.woff2`) e juntar ao `gala.js` um teste que apanhe o corte
- No telemóvel, no gesto de raiva, o cabelo do treinador toca no botão Resultado: descer um pouco a imagem
- Treinador a dar instruções também nas bolas paradas, e a protestar quando há VAR
- Cerimónia da taça no fim da época, quando sou campeão

## Rondas
### 2027-01-02 (decidida pelo agente: um sim, um não)
- Sim: treinadores junto à linha (`coachPick`, `coachStep`, `coachDress`, modo de câmara `coach`). Em cerca de um terço das oportunidades perdidas, nunca duas seguidas, a imagem vai 2,7 segundos para um dos treinadores, com os suplentes verdadeiros sentados atrás. Mãos na cabeça (sempre, no ataque, se for ao poste), braço para baixo com raiva, palmas ou ordens. Só na Transmissão 3D e nas jogadas importantes; nunca à espera do VAR nem acelerado
- Não: gala da liga no fim da época. Com a letra do site, o título do palco ficava cortado em cima. Retirada; pode voltar corrigida
- Teste novo: `treinador.js`. O `transferencias.js` às vezes escreve "FALHA fica no jogo guardado" e já era assim antes: se o vendido é o Bryan Mbeumo, o Saka, vendido a seguir ao mesmo clube, tira-lhe o lugar no onze. É do teste, não do jogo guardado; falta acertá-lo

### 2027-01-01 (validada: dois sim)
- Banco nos golos (`benchPick`, `benchWho`, `benchDraw`): a seguir ao festejo, a câmara corta 2,8 segundos para cinco suplentes verdadeiros, que se levantam e correm para o treinador. Sempre nos golos depois dos 75 minutos que empatam ou dão vantagem, às vezes nos outros; nunca com pressa, à espera do VAR, acelerado ou na vista Tática. As figuras fazem-se uma por imagem durante o festejo, para não prender
- Jogador do mês (`awardAdd`, `vMonths`) na Classificação, com carta e +2 de moral se for meu; onze do ano e jogador do ano da liga no fim da época (`yearTeam`, `vYear`). Maio só tem uma jornada e não dá prémio
- O fim do festejo já não recomeça por instantes durante a mudança de imagem (`M.gc` só volta a zero quando começa outro golo)
- Testes novos: `banco.js`, `jogador-mes.js`. O limite de chamadas por clube em `onze-jornada.js` estava apertado demais e falhava também na versão anterior; passou a 2,3 por jornada, medido em 16 épocas

### 2026-12-31 (validada: dois sim)
- Festejos de equipa depois do festejo do marcador (`partyPick`, `partyStep`): roda, dança, vénia ou joelhos na relva, nunca dois iguais seguidos; com menos de três por perto fica o abraço de sempre. A perder depois dos 60 minutos (ou a empatar depois dos 80), o marcador vai buscar a bola à baliza. Não há festejo de equipa à espera do VAR, na vista Tática nem em velocidade alta
- Onze da jornada na Classificação (`teamOfRound`, `vRound`), 1-4-3-3 com o máximo de três por clube; notas pela mesma fórmula dos meus jogadores; carta e +1 de moral quando há jogadores meus; conta na ficha do jogador
- Testes novos: `festejos.js`, `onze-jornada.js`

### 2026-12-30 (validada: três sim)
- Botão Novidades no menu e no ecrã de escolha do clube, como nos outros jogos, com aviso do que está por ler. Cada novidade acrescenta a sua linha a `NOVAS` no mesmo commit; `novas.js` falha se faltar uma ronda deste diário
- Entrada das equipas do túnel para a 2.ª parte (`startSecond`, `secondStep`), já com quem entrou ao intervalo; pode saltar-se e não aparece na vista Tática nem em velocidade alta
- A bola já não atravessa o guarda-redes nos golos (`gkBeaten` experimenta cada voo antes) e os passes, cruzamentos e remates contornam quem está colado à bola (`around`): de 25 para 4 casos em 1140 jogadas
- Testes novos: `novas.js`, `entrada2.js`; `lances.js` passa a medir o corpo do guarda-redes no ar

### 2026-12-29 (validada: três sim)
- Menos penáltis, pedido do dono: de 1,2 para 0,4 por jogo (de 25% para 8% dos golos); o remate de bola corrida entra um pouco mais e a média de golos fica igual
- Resumo dos golos em 3D depois do apito final (`keepClip`, `recapClip`): um clip por golo visto, com quem estava em campo na altura; não aparece com "Sem repetições", na vista Tática nem com "Resultado"
- Notas da 1.ª parte e condição física na palestra do intervalo; a nota de cada jogador parte do mesmo sorteio (`ctx.day`) no intervalo e no fim
- Testes novos: `resumo.js`, `notas-intervalo.js`; `equilibrio.js` passa a contar penáltis, vitórias e empates

### 2026-12-28 (validada: três sim)
- Transferências que se notam: quem compras sai do clube antigo, quem vendes joga no clube novo (`S.mv`, `clubL`), com aviso de reencontro no onze provável
- Assistências: a do filme é a que conta (`M.lp`, `lastPass`); entram no relato, no resultado, nas notas, na ficha do jogador e na Classificação
- Lesões também no adversário (`planOpp` com `hurt`), cerca de um jogo em cada cinco
- Testes novos: `transferencias.js`, `assistencias.js`, `lesao-rival.js`

### 2026-12-27, pedido do dono (validado: sim): as seis técnicas de um vídeo sobre cenas 3D
- Árvores com tronco e copa, ambiente refletido nos materiais, espelho real no relvado molhado, brilho em várias escalas, feixes de luz no ar e cor por clima
- Está tudo atrás de `G.fx`, ligado só no arranque deste jogo: o Onze 04 usa o mesmo motor e fica como estava
- `testes/climas.js` tira sempre as mesmas imagens em cada clima (com `JOGO=` compara versões)

### 2026-12-27 (validada: três sim)
- Lesões durante o jogo, com decisão do treinador
- Melhores marcadores da liga na Classificação
- Remates que procuram uma linha livre (bola a atravessar jogadores: de 15 para 6 em 400)

### 2026-12-26 (validada: três sim)
- O adversário também faz substituições
- Conselhos do adjunto sobre quem trocar, com troca num toque
- Passe em profundidade por cima da defesa e fim das bolas mortas
