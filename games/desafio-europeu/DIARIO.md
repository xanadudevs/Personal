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
- Lesões durante o jogo, que obrigam a trocar
- Resumo com os golos no fim do jogo
- Entrada das equipas para a 2.ª parte
- Bola que atravessa jogadores em passes tensos (raro)
- Defesas do guarda-redes a deslizar na relva (raro)
- Notas ao intervalo
- Marcadores e assistências da liga

## Rondas
### 2026-12-26 (validada: três sim)
- O adversário também faz substituições
- Conselhos do adjunto sobre quem trocar, com troca num toque
- Passe em profundidade por cima da defesa e fim das bolas mortas
