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
   Com o agente ligado (`fabrica/AGENTE.md`), é ele que responde, a seguir aos testes,
   e não se espera pelo dono; cartão só no que ele deixar como "pergunta".
6. Sim: fica. Não: `git revert`. Testar outra vez, juntar ao `main`, confirmar que
   `/benfica` no site é igual ao repositório e anotar aqui a decisão. O que teve "sim" entra
   também em `public/benfica/novidades.js`, que o botão "Novidades" do menu mostra.

## O que o dono do jogo já pediu e não se pode estragar
- Ruas reais de Benfica e o máximo de realismo
- Shooting brake com o símbolo na grelha, na mala e nas jantes
- Condução firme; marcha-atrás com câmara, linhas-guia e sensores
- Relevo nos jardins e lombas
- Sair a pé e conduzir qualquer outro carro
- Árvores e candeeiros vão abaixo quando se bate (28/12)
- Botões sem se sobreporem no telemóvel, e jogo leve nos telemóveis

## Ideias
- **A seguir:** o que o dono mais quer melhorar são os gráficos. Por fazer: relevo nas fachadas
  (varandas, algerozes, aparelhos de ar condicionado), água e céu. Depois, passeio de cinema e som do carro, já aceites; a seguir, a garagem
- Se chegarem os 6 prompts do reel "TRAIN" (realismo em three.js), ver o que acrescentam
- Do Endless Road (github.com/handcraftedsoft/longway, lido a pedido do dono a 1/1/2027). Não traz licença: aprende-se
  a ideia e escreve-se de raiz. Não copiar código, modelos, sons nem imagens. Precisa de WebGPU; nós ficamos em WebGL
  - Passeio: o carro conduz-se sozinho pelas ruas e a câmara muda de plano como num filme. Cada plano começa num sítio
    escolhido da rua e acaba noutro enquadramento; tocar no volante devolve o carro
  - Som do carro: embraiagem, mudança a entrar e estalidos do escape ao largar o acelerador depois de carga, nunca a
    compasso certo; por dentro abafado. Feito por síntese, em `som.js`
  - Estrada gasta: fendas tapadas com alcatrão, remendos retangulares e zonas mais gastas, sem repetição à vista.
    As marcas finas têm de desaparecer ao longe, para não cintilarem
  - Arrasto do movimento só no que passa (Alta e Máxima): hoje é um borrão igual a partir do centro; lá o carro fica
    nítido e a berma arrasta conforme a distância
  - Câmara arrastada com o dedo volta ao sítio com uma mola, igual a qualquer número de imagens por segundo
  - Telemóvel aflito: primeiro baixam os espelhos e os reflexos, só depois a nitidez, e por fim o que está longe;
    sobe-se devagar. Se a página for abaixo, reabrir em Leve no mesmo sítio
- Escolher o carro no menu e guardar uma garagem
- Fotografia: parar o jogo e enquadrar livremente
- Mais serviços: táxi com várias paragens, reboque

## Rondas
### 2027-01-02 (decidido pelo agente: três "sim")
Segue a escolha do dono: gráficos, agora prédios, montras e pessoas.
- Casas: salas mobiladas, cortinas, televisões e gente atrás das janelas, com profundidade verdadeira; à noite cada uma
  tem a sua luz (`salas.js`, teste `salas`). Erro antigo corrigido: o interior mexia ao contrário quando se mudava de sítio
- Montras: dez ramos, escolhidos pelo tipo de cada loja verdadeira (teste `montras`). Precisa do `salas.js` das casas:
  tirar só as casas exige acerto à mão
- Pessoas: sacos, mochilas, malas, cães pela trela e guarda-chuvas quando chove (`coisas.js`, teste `levam`)

Peso sem placa gráfica, mediana de duas medições. Em Leve: rua 317 e 362 ms antes, 268 e 278 depois; em frente às lojas
212 e 229 antes, 238 e 283 depois. Em Alta: rua 364 e 427 antes, 355 e 411 depois; em frente às lojas 318 e 387 antes,
367 e 426 depois. Só pesa mais com uma montra a encher o ecrã, cerca de 15%.

Decisão do agente: montras e pessoas sim; casas não à primeira, porque o teste `salas` passava com as casas estragadas.
O teste foi reforçado (móveis, cortinas, televisões, profundidade e sentido, cada um estragado de propósito) e as casas
voltaram a decisão: sim. Por fazer: contar em separado as janelas acesas sem cortina, e medir num telemóvel verdadeiro
os cerca de 40 MB de imagens das salas.

Teste `autocarros`: falha às vezes por sorteio (só uma paragem servida em 160 s), 2 em 13 agora e 3 em 32 na versão
do site. Não vem desta ronda.

### 2027-01-01, fim da tarde (validada: três sim)
Escolha do dono: "Árvores e jardins, Carros".
- Carros: assentam na rua e inclinam-se com ela, faróis com lentes, jantes em dois tons, espelhos com forma, 64 matrículas
  (teste `assenta`), commit 100de90. Erros antigos corrigidos: a sombra começava a 21 cm do pneu (agora 2,8), o pneu estava
  do avesso e a cor da pintura tingia matrículas, vidros e farolins dos outros carros
- Jardins: relva em tufos, flores e arbustos à volta do jogador, que se deitam debaixo do carro (`manto.js`, teste
  `jardins`), commit 4220044 e o da arrumação dos quadrados
- Árvores: caldeiras na calçada, folhas caídas, luz a atravessar a copa e ruas de jacarandás, escolhidas pelo nome da rua
  (teste `caldeiras`), commit 67ab9d6. As folhas caídas usam o `manto.js`: tirar só os jardins exige acerto à mão

Peso sem placa gráfica, mediana de duas medições. Em Leve: rua 350 e 355 ms antes, 325 e 340 depois; jardim 146 e 151 antes,
161 e 154 depois. Em Alta: rua 433 e 473 antes, 419 e 413 depois; jardim 186 e 185 antes, 265 e 316 depois.
O jardim em Alta fica cerca de metade mais pesado; o resto fica igual.

Testes: 51 corridos, 49 passaram à primeira. `conversas` passou nas 3 repetições (no site falhou 1 em 3). `pistola` falhou
1 em 10 aqui e 3 em 10 no site: falha quando não há ninguém por perto para fugir. `policia` falhou uma vez numa corrida
anterior e passou nas 3 repetições e na corrida final.

### 2027-01-01 (validada: três sim)
Três novidades de gráficos, porque o dono disse "o que quero mesmo melhorar são os gráficos".
- Luz: sol mais quente, sombras mais frias e a mesma revelação de fotografia em todos os níveis, também em Leve
  (`base.js`, `ceu.js`, teste `luz`: ao sol 7 vezes mais claro do que à sombra), commit 0beb85d
- Os carros refletem as fachadas, árvores e céu da rua onde estão, à distância e altura verdadeiras, e pelos vidros vê-se
  o interior (`rua.js`, `carro.js`, teste `brilho`), commit d0d533a. Quem imitar o reflexo tem de olhar de lado: de frente só há céu
- Estrada gasta: 28 260 remendos, fendas, tampas, sarjetas e manchas alinhados com cada rua, e alcatrão mais claro
  (`gasta.js`, teste `gasta`), commit 0f89f20. O asfalto mais claro foi acertado para a luz nova: se a luz sair, rever

48 testes: 47 passaram. O `pistola` falha às vezes: 2 em 4 aqui e 1 em 3 na versão do site, sempre por sorteio das pessoas.
Peso sem placa gráfica, duas medições de cada (mediana): em Leve 300 e 328 ms antes, 302 e 337 depois; em Alta
386 e 455 antes, 442 e 471 depois. Desenhos por imagem: 370 antes, 373 depois.

### 2026-12-31 (validada: três sim)
- Vista de dentro com espelhos laterais verdadeiros e mãos que acompanham o volante (`interior.js`, teste `espelhos`),
  commit ad011da. O volante rodava ao contrário nas curvas: corrigido no mesmo commit
- O carro suja-se em terra e relva, a chuva lava aos poucos e as bombas lavam por 5 € (teste `lama`), commit 06c1f6a
- Serviço "Estaciona aqui": lugar verdadeiro entre dois carros, com pontos pela precisão (`estacionar.js`,
  teste `estacionar`, que também faz a manobra a recuar), commit 4007e33

45 testes em 45. Peso em Leve, sem placa gráfica: por fora 302 ms antes e 298 depois; na vista de dentro 357 antes e
349 depois. Os espelhos laterais só se desenham quando estão à vista, um de cada vez.

### 2026-12-30, fim da tarde (validada: três sim)
- Semáforos, paragens e ecopontos vão abaixo quando se bate (`Tombaveis` em `objetos.js`, teste `tombar`), commit d476740.
  Semáforo caído fica apagado e os carros deixam de lhe obedecer; paragem caída fica sem autocarros até voltar ao sítio
- A buzina faz o carro da frente encostar e abrandar; o carro do jogador e o trânsito têm piscas do lado certo
  (teste `piscas`), commit a81cd4a
- Trovoada e nevoeiro, no menu "Tempo" ou com G (`tempo.js`, teste `trovoada`), commit 45cd4c9

42 testes em 42. Peso em Leve, chão seco, sem placa gráfica: 311 ms antes, 313 depois (média de três medições).
Em Alta, 446 antes e 444 depois.

### 2026-12-30, segunda (validada: dois sim)
Pedido do dono: "PBR texture and planar reflection".
- Materiais: nove materiais fotografados com relevo e aspereza próprios (teste `materiais`), commit dc9f659
- Reflexos: espelho verdadeiro no chão molhado e no piso dos centros comerciais (teste `reflexo`), commits 3b4bfa8 e 9b945f9

Fotografias do Poly Haven (CC0, sem obrigação de crédito), preparadas por `mapa/5-materiais.py`: 0,6 MB a mais
no telemóvel, 3,4 MB no computador. A calçada, o lancil e o relvado continuam desenhados por nós.
Peso, sem placa gráfica, por imagem: Leve seco 249 para 262 ms, molhado 252 para 308; Alta seco 309 para 343,
molhado 342 para 496. Com o chão seco o espelho está desligado. Num "não" aos reflexos, reverter 9b945f9 e depois 3b4bfa8;
num "não" aos materiais, os reflexos ficam mas o `git revert` pode precisar de acerto em `mundo.js`.

### 2026-12-30, pedido do dono do jogo (validado: sim)
- Botão "Novidades" no menu, com o que mudou em cada data (`novidades.js`, teste `novidades`)

### 2026-12-29 (validada: um sim, dois não)
- Sim: oficinas e bombas nos 29 sítios verdadeiros, com lugar pintado na estrada: reparar, pintar, ver
  óleo e pneus; no mapa há "Oficina mais perto" e "Bomba mais perto" (`oficinas.js`, teste `oficina`).
  O sítio é o da morada; o lugar na estrada é a faixa mais próxima
- Não: planta das lojas no minimapa; viajar de autocarro como passageiro. Não voltar a propor

### 2026-12-28, pedidos do dono do jogo (validada: seis sim, com as árvores e candeeiros)
- Pisos térreos à cota da rua, portas que abrem para casas e lojas, estádio com portões e relvado,
  polícia que só vem quando alguém liga (testes `portas`, `estadio`, `queixas`)
- Missões com história no menu, oito ao todo (teste `missoes`)
- Pessoas novas (MakeHuman, CC0; receita em `pessoas/`), conversas e controlos: comando, rato preso,
  setas ou manche, sensibilidade (testes `pessoas`, `conversas`)
- Pistola inventada, sem sangue: quem é atingido cai e levanta-se; quem está perto foge; a polícia
  responde a partir de duas luzes; guarda-se dentro de casas e lojas (teste `pistola`)
- Lojas verdadeiras (`lojas.json`, feito por `mapa/4-lojas.py`): 741 na rua, 232 no Centro Colombo em
  três pisos e 23 no Fonte Nova (teste `centro`). Certo: nomes, e o piso quando a morada traz o número
  da loja. Aproximado: o sítio no corredor, a planta interior e o piso das que não trazem número
  (perto de metade). Só nomes em texto, sem logótipos.

Peso em Leve, sem placa gráfica: rua 228 para 256 ms por imagem; dentro do Colombo 147. Memória ao
abrir 1,61 para 1,72 GB nesta máquina. Os testes correm em dois grupos de cada vez, não em quatro:
com quatro falta memória.
- Árvores e candeeiros vão abaixo quando se bate com força (teste `quedas`, ficheiro `quedas.js`).
  Candeeiros a partir de uns 18 km/h, árvores a partir de 20 a 32 conforme o tamanho e o carro.
  O carro perde velocidade e fica com dano; o candeeiro apaga-se; o trânsito trava para o que
  está caído; voltam ao sítio quando se está longe, 45 s depois.

### 2026-12-28 (validada: três sim)
- Vista ao volante: tabliê, volante, painel, navegação e espelho, nos cinco carros (teste `interior`)
- Autocarros nas paragens do mapa, com passageiros à espera que entram (teste `autocarros`)
- Trânsito com prioridade nos cruzamentos e distância na fila (teste `cruzamentos`)

Sobreposições de carros por medição: 0,056 antes, 0,005 agora. Causa principal: quem
esperava mais de 7 s deixava de ver o carro da frente. Ao volante, no modo Leve, cada
imagem demora cerca de 25% mais (o espelho desenha a rua outra vez); nas outras câmaras
não muda. Os autocarros assentam nas regras do trânsito: se só o trânsito levar "não",
o `git revert` precisa de ser acertado à mão. Num "não", retirar também o teste.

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
