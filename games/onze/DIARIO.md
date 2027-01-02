# Onze 04: diário de melhorias

Uma ronda por dia. Nada entra no `main` (e portanto em `/onze`) sem um "sim".

## Como se faz uma ronda
1. Trazer o `main` para o ramo de trabalho. Se a ronda anterior ainda não tem
   resposta, não se começa outra: volta-se a mostrar o cartão.
2. Escolher uma a três novidades pequenas. Primeiro o que o dono do jogo pediu ou
   criticou, depois as ideias abaixo. Um commit por novidade, para se poder
   retirar sozinha com `git revert`.
3. `node scripts/build-onze.mjs` e os testes em `games/onze/testes` (cada ficheiro
   diz como se usa), mais um teste para cada novidade. Ver as imagens.
4. Enviar o ramo (o Vercel faz o deploy de teste) e atualizar a página de teste
   com `node scripts/build-onze.mjs --solto ficheiro.html`.
5. Cartão com uma pergunta de sim/não por novidade.
   Com o agente ligado (`fabrica/AGENTE.md`), é ele que responde, a seguir aos testes,
   e não se espera pelo dono; cartão só no que ele deixar como "pergunta".
6. Sim: fica. Não: `git revert`. Testar outra vez, juntar ao `main`, confirmar o
   deploy e anotar aqui a decisão.

## Ideias
- O dono joga no computador, com teclado (31 de dezembro): dar prioridade ao teclado e ao ecrã grande
- Erro antigo a procurar primeiro: às vezes aparece "Cannot read properties of undefined (reading '0')" em
  `markers`, e o jogo continua (visto pelo agente no `main` a 2 de janeiro)
- Ecrã inteiro no computador, com as Opções a caber (commit 6cd06cb)
- Mudar de campo ao intervalo
- Repetir o último golo com câmara à escolha

## Rondas
### 2026-12-27, pedido do dono (validado: sim): gráficos novos do motor
- `G.fx=1` no arranque liga o relvado molhado que reflete, os feixes de luz, o
  brilho das lâmpadas e a cor por clima do motor do Desafio Europeu
- Só aqui: reflexo e feixes brandos (`G.brando`, `G.poca`) para a bola se ver e
  reflexo novo de 3 em 3 imagens (`G.espelho`); com `G.lite` o reflexo e os feixes desligam-se

### 2026-12-26 (validada: três sim)
- Tabela: passar com Correr ligado faz arrancar quem passou
- Prolongamento na taça, antes dos penáltis
- Dicas em jogo que desaparecem quando se aprende o comando

### 2026-12-27 (validada: quatro sim)
- Repetição dos golos: ligar ou desligar nas Opções e na pausa
- Melhor em campo, notas dos jogadores e assistências no fim do jogo
- Treino de livres e penáltis
- Correção: os livres diretos batiam sempre na barreira (0 golos em 200); agora
  entra cerca de 1 em cada 10
- Correção do prolongamento já validado: o ecrã de golo mostrava 90' depois dos 90

### 2026-12-28 (validada: três sim)
- Campeonato de oito equipas, sete jornadas, com classificação guardada
- Melhores marcadores da taça e do campeonato
- Mais cantos e lançamentos: extremos abertos, cortes para a linha e defesas para
  canto (cantos de cerca de 1 para 2 por jogo, lançamentos de 0,7 para 1,6)

### 2026-12-29 (validada: dois sim, um não)
- Escolher quem marca livres, cantos e penáltis, no ecrã da equipa
- Onze e tática antes do jogo, guardados por equipa
- Retirado (não): continuar um jogo deixado a meio. Não voltar a propor

### 2026-12-30, pedido do dono (validado: sim): novidades no menu
- Botão Novidades no menu de entrada, com o que mudou em cada ronda
- A partir daqui cada novidade acrescenta a sua linha a `NOVAS`, em `ecra.js`, no
  mesmo commit; `testes/novas.js` falha se uma ronda deste diário não estiver lá

### 2026-12-30 (validada: três sim)
- Treino livre: tu, os colegas e o guarda-redes adversário
- Ver os golos no fim do jogo, mesmo com a repetição desligada
- O adversário faz até três substituições depois dos 58 minutos: primeiro quem tem
  amarelo, depois o mais cansado

### 2026-12-31 (validada: dois sim)
- O cansaço conta: a energia média no fim do jogo passou de cerca de 90 para cerca de 55
  em 100; barra amarela abaixo de 50 e vermelha abaixo de 30
- Mais assistências na taça e no campeonato, ao lado dos marcadores
- Correção: em ecrãs estreitos o botão Equipa partia-se em duas linhas
- Posta de lado a vibração no comando: o dono não joga com comando

### 2027-01-01 (validada: um sim, um não)
- Escolher as teclas, nas Opções e nos Comandos: uma a uma ou o modelo WASD. Uma tecla já usada
  troca com a outra. Esc, P, Enter, Ctrl e Alt ficam de fora. Ctrl deixou de fazer finta, porque
  Ctrl+W fecha o separador do navegador
- Recordes no menu de entrada: **não**, retirado, com o aviso no fim do jogo. Não voltar a propor

### 2027-01-02 (decidido pelo agente: um sim, um não)
- Equipamento principal ou alternativo, no ecrã de escolha e nas Opções. Veste-se sempre o que se
  escolhe e é o adversário que muda. Distância mínima entre as cores das equipas: 84 antes, 84 agora,
  130 com o alternativo
- Retirado (não do agente, não do dono): ecrã inteiro. Funcionava, mas a linha nova nas Opções cortava o
  botão Voltar numa janela de 1100x620. Pode voltar quando as Opções couberem
