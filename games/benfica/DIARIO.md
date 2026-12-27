# Volta a Benfica: diário de melhorias

Três funcionalidades por dia, prontas ao final da tarde para o dono do jogo avaliar.
Nada entra no `main` (e portanto em `/benfica`) sem um "sim". Separado do Onze 04 e
do Desafio Europeu: não mexer nesses jogos.

## Como se faz uma ronda
1. Trazer o `main` para o ramo `claude/trusting-johnson-fkb7e5`. Se a ronda anterior
   ainda não tem resposta, não se começa outra: volta-se a mostrar o cartão.
2. Escolher três funcionalidades pequenas mas que se notem a jogar. Primeiro o que o
   dono do jogo pediu ou criticou, depois as ideias abaixo. Um commit por
   funcionalidade, para se poder retirar sozinha com `git revert`.
3. `node games/benfica/testes/correr.js` em dois ou três grupos em paralelo, mais um
   teste para cada funcionalidade. Ver imagens com `testes/imagem.js`, também em
   tamanho de telemóvel (ao alto e deitado).
4. Enviar só o ramo e atualizar a página de teste privada (artefacto
   87689d62-67ef-411b-b819-d9799bc4a2e2) com os ficheiros mudados de `public/benfica`.
5. Cartão com uma pergunta de sim/não por funcionalidade.
6. Sim: fica. Não: `git revert`. Testar outra vez, juntar ao `main`, confirmar que
   `/benfica` no site é igual ao repositório e anotar aqui a decisão.

## O que o dono do jogo já pediu e não se pode estragar
- Ruas reais de Benfica e o máximo de realismo
- Shooting brake com o símbolo na grelha, na mala e nas jantes
- Condução firme; marcha-atrás com câmara, linhas-guia e sensores
- Relevo nos jardins e lombas
- Sair a pé e conduzir qualquer outro carro
- Botões sem se sobreporem no telemóvel, e jogo leve nos telemóveis

## Ideias
- Se chegarem os 6 prompts do reel "TRAIN" (realismo em three.js), ver o que acrescentam
- Piscas do carro do jogador e buzina a afastar quem está à frente
- Vista do interior com tabliê, volante a rodar e espelho
- Estacionar: desafio com pontuação pela precisão
- Autocarros a parar nas paragens verdadeiras
- Carro a sujar-se fora de estrada, e lavagem
- Bomba de gasolina e oficina para reparar os danos
- Escolher o carro no menu e guardar uma garagem
- Fotografia: parar o jogo e enquadrar livremente
- Mais serviços: táxi com várias paragens, reboque
- Trovoada e nevoeiro
- Trânsito: dois carros encostam-se por vezes nos cruzamentos

## Rondas
### 2026-12-27 (validada: três sim)
Dedicada ao realismo, como o dono do jogo confirmou.
- Árvores: copas em tufos, folhas com nervura, casca e ramos (teste `arvores`)
- Luz e sombras: penumbra, sombras de contacto, mais contraste (teste `sombras`)
- Pessoas: corpo, cara, cabelo, roupa e mochilas, todas diferentes (teste `pessoas`)

Peso no modo Leve, sem placa gráfica: rua 355 para 372 ms, parque cerca de 510 ms
antes e depois. Num "não", retirar também o teste dessa funcionalidade. O teste
`transito` falha às vezes (1 em 3), tal como na versão anterior.

### Antes das rondas diárias (já no `main`)
- Condução, marcha-atrás, relevo, lombas, boneco, outros carros e símbolo
