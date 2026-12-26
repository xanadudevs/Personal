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
6. Sim: fica. Não: `git revert`. Testar outra vez, juntar ao `main`, confirmar o
   deploy e anotar aqui a decisão.

## Ideias
- Escolher se há repetição dos golos (já existe no Desafio Europeu)
- Melhor em campo e notas dos jogadores no fim do jogo
- Treino livre e treino de livres e penáltis
- Campeonato com classificação guardada
- Vibração no comando nos remates, ferros e golos
- Mais cantos e lançamentos (são poucos por jogo)
- Marcadores e assistências da taça

## Rondas
### 2026-12-26 (validada: três sim)
- Tabela: passar com Correr ligado faz arrancar quem passou
- Prolongamento na taça, antes dos penáltis
- Dicas em jogo que desaparecem quando se aprende o comando
