# Miúdos 2026

App web-mobile (instalável) com o calendário de com quem ficam os miúdos:
semana, próximos períodos, estatísticas, lista para a troca, ano completo, e
alteração de dias e notas **sem iniciar sessão**.

## Acesso
Chave partilhada em `MIUDOS_TOKEN`. Abre uma vez `https://<dominio>/?token=<chave>`
no telemóvel: a chave fica guardada no dispositivo e sai do endereço. Depois,
"Adicionar ao ecrã principal". Quem tiver a chave vê e altera os dias.

## Deploy (grátis)
1. Cria um projeto no [Supabase](https://supabase.com) e copia `DATABASE_URL` e `DIRECT_URL` (ver `.env.example`).
2. Importa este repositório na [Vercel](https://vercel.com) e define `DATABASE_URL`, `DIRECT_URL` e `MIUDOS_TOKEN`.
3. O build cria a tabela `MiudosDay` sozinho.

## Dados
Calendário base em `src/lib/miudosData.ts` (folha "Miudos – Rita e Bruno 2026 v4").
As alterações ficam em `MiudosDay` e sobrepõem o base; "Repor original" apaga a
alteração do dia. Notas novas ficam marcadas "(atualização manual)".

API: `GET /api/miudos`, `PUT|DELETE /api/miudos/AAAA-MM-DD`, com o cabeçalho `x-miudos-token`.

## Pagamentos (`/pagamentos`)
Gestão dos pagamentos que se repetem todos os anos (UIC, IMI, seguro do carro,
condomínio, cartões de crédito...). Usa a mesma chave `MIUDOS_TOKEN` e a mesma
base de dados; o build cria as tabelas `Obligation` e `ObligationPayment`.

- Cada pagamento tem categoria, valor habitual (opcional), frequência
  (anual, semestral, trimestral, mensal), mês/dia de vencimento e notas.
- O calendário mostra os vencimentos do ano por mês, com totais (do ano, pago,
  em falta), os próximos a pagar e os em atraso. Marcar o visto regista o pagamento.
- API: `GET|POST /api/pagamentos`, `PUT|DELETE /api/pagamentos/ID`,
  `PUT /api/pagamentos/ID/pago`, `POST /api/pagamentos/seed` (carrega IUC, IMI,
  condomínio e seguro, sem duplicar), com o cabeçalho `x-miudos-token`.

## Viagens (`/viagens`)
O que levar em cada viagem, com uma lista por pessoa e outra em conjunto. Usa a
mesma base de dados; o build cria `Trip`, `TripPerson` e `TripItem`.

- **Dono**: entra com a chave `MIUDOS_TOKEN`. Na primeira vez é criada a viagem
  a Nova Iorque (janeiro de 2027). Cria e edita viagens, e partilha os links.
- **Acompanhantes**: link pessoal `/viagens?v=CHAVE`, que só dá acesso a essa
  viagem (não ao calendário nem aos pagamentos). Marcam, acrescentam e tiram coisas.
- **Só eu vejo**: coisas privadas da própria lista; o servidor nunca as envia aos outros.
- **Nova Iorque com neve** (`src/components/NovaIorqueNeve.tsx`): antes da partida, o
  cabeçalho mostra a cidade com neve, que aumenta quando faltam menos dias; árvore de
  Natal em dezembro e até 6 de janeiro, fogo de artifício a 31/12 e 1/1.
- **Lista base** em `src/lib/viagensCatalogo.ts` (só no servidor): cada coisa diz de
  quem é e em que tipos de viagem entra logo; o resto fica em "Outras ideias".
- API (cabeçalho `x-miudos-token` ou `x-viagem-chave`): `GET|POST /api/viagens`,
  `PUT|DELETE /api/viagens/ID`, `POST /api/viagens/ID/itens`,
  `PUT|DELETE /api/viagens/ID/itens/ITEM`.

## Casa (`/casa`)
Painel para o iPad com tudo o que é da casa em widgets. Usa a mesma chave
(`MIUDOS_TOKEN`) e a mesma base de dados; o build cria a tabela `HouseItem`.
No Safari do iPad: abrir `/casa`, partilhar, "Adicionar ao ecrã principal".

- **Widgets**: Miúdos, Calendário, A seguir, Contas, Tarefas, Compras, Férias,
  Impostos, Jantares, Receitas, Tempo (Lisboa, open-meteo.com), Recados e Apps. "Arrumar" muda
  a ordem, o tamanho e o que aparece; fica guardado em cada aparelho.
- **Sem dados repetidos**: Miúdos, Pagamentos e Viagens leem-se das próprias apps, que
  abrem dentro do painel. Só eventos, tarefas, compras, recados, jantares e os
  prazos fiscais já tratados ficam em `HouseItem` (`kind`).
- **Calendário**: junta com quem ficam os miúdos, feriados, notas, eventos, tarefas
  com prazo, pagamentos, prazos fiscais e viagens (`entriesBetween`, em `src/lib/casa.ts`).
- **Tarefas que se repetem**: ao concluir, passam para a próxima data.
- **Receitas**: as de base estão em `src/lib/receitas.ts`; as acrescentadas ou alteradas no
  painel ficam em `HouseItem`. Passam ingredientes para as Compras e vão para os Jantares.
- **Prazos fiscais** em `fiscalDates` (`src/lib/casa.ts`); rever quando a lei mudar.
- **À vista de todos**: "Esconder valores" tira os montantes do painel, e as coisas
  privadas das viagens não contam para a mala. As apps abertas a partir do painel
  mostram tudo a quem lhes tocar.
- API: `GET /api/casa`, `POST /api/casa/itens`, `PUT|DELETE /api/casa/itens/ID`,
  com o cabeçalho `x-miudos-token`.

## Tagarela (`/chat`)
App de conversas para os miúdos e os amigos, feita para o telemóvel
(instalável: "Adicionar ao ecrã principal"). Usa a mesma base de dados; o build
cria as tabelas `ChatUser`, `ChatSession`, `ChatRoom`, `ChatMember` e `ChatMessage`.

- **Entrar**: código de acesso partilhado (`CHAT_CODE`, sem diferença entre
  maiúsculas e minúsculas) + nome + PIN de 4 números. Quem cria perfil escolhe
  nome, foto (opcional) e PIN. 5 PINs errados bloqueiam esse nome 10 minutos.
- **Conversas** a dois, **grupos** com nome e o grupo **Todos**, onde entram
  todos automaticamente. Texto, emojis (só emojis = em grande), fotos,
  "a escrever…", online / visto pela última vez, vistos (✓ enviada, ✓✓ azul lida
  por todos), mensagens por ler, apagar as próprias mensagens, sair de grupos,
  apagar grupos (só quem o criou; nos grupos antigos, qualquer membro; o "Todos" não).
- **Foto do grupo**: qualquer membro muda ou tira (toca no nome do grupo); fica
  um aviso na conversa.
- **Convidar**: botão na lista (e em "Nova conversa") que gera o link
  `/chat#/convite/CÓDIGO/NOME` para partilhar (menu do telemóvel, WhatsApp ou
  copiar). Quem o abre vê quem o convidou e só escolhe nome, foto e PIN. O
  código vai depois do `#` (não chega ao servidor) e sai do endereço ao abrir.
- **Responder e reagir**: toca numa mensagem para reagir (👍 ❤️ 😂 😮 😢 🙏,
  uma por pessoa; tabela `ChatReaction`) ou responder (citação com
  `ChatMessage.replyToId`; tocar leva à original).
- **Gerir grupos**: qualquer membro adiciona pessoas e muda o nome (toca no nome do grupo).
- **Controlo parental** (`ChatUser.isAdmin`): no perfil, com o código dos pais
  `CHAT_ADMIN_CODE` (definido só na Vercel). O painel dos pais (`#/pais`) mostra
  todas as pessoas, repõe PINs (termina as sessões dessa pessoa), dá/tira o
  controlo parental, remove pessoas e muda o código de acesso (guardado em
  `ChatConfig`; sobrepõe `CHAT_CODE`). Os pais podem apagar qualquer mensagem e grupo.
- **Cor da app**: cada pessoa escolhe no perfil (verde, azul, vermelho, amarelo,
  laranja, roxo, rosa, castanho, preto; `ChatUser.theme`). As cores do desenho
  original são variáveis CSS `--tk-xxxxxx` calculadas em `src/lib/chatThemes.ts`.
- **Mensagens de voz**: microfone com a caixa vazia (MediaRecorder, até 2 min);
  `ChatMessage.audio`/`audioMs`, servidas em `GET /api/chat/audio/ID`.
- **Jogos**: jogo do galo e forca (`ChatMessage.game`, JSON; `src/lib/chatGames.ts`).
  A palavra da forca só é enviada a quem a escolheu ou no fim do jogo.
- **Modo escuro**: Automático/Claro/Escuro no perfil (`ChatUser.appearance`); as
  mesmas variáveis `--tk-*` com a luminosidade invertida.
- **Silenciar** (`ChatMember.mutedUntil`): sem notificações; 🔕 na lista.
- **Editar** mensagens (`editedAt`, mostra "editada") e **procurar** mensagens
  (`GET /api/chat/search?q=`).
- **Convites individuais** (`ChatInvite`): link `/chat#/convite/CÓDIGO/NOME` de uso
  único, válido 7 dias; já não leva o código de acesso.
- **Supabase Storage e Realtime** (opcionais): com `SUPABASE_URL` e
  `SUPABASE_SERVICE_ROLE_KEY`, as fotos e a voz novas vão para o bucket privado
  `tagarela` (criado sozinho). Com também `SUPABASE_ANON_KEY`, o servidor avisa
  cada telemóvel por Realtime (broadcast num canal secreto por pessoa, só "a
  conversa X mudou") e as consultas periódicas abrandam. Sem estas variáveis,
  tudo funciona como antes.
- **Novidades** (`#/novidades`): notas de cada versão em `src/lib/chatReleases.ts`;
  aviso "Novo" no perfil até as veres. Ao publicar uma versão, acrescenta-a no início.
- **Perfil**: mudar nome, foto e PIN; terminar sessão no telemóvel.
- **Sessão guardada**: token no telemóvel + cookie `tagarela_session` (httpOnly,
  ~1 ano, renovado sempre que a app abre). Se os dados da página se perderem, a
  sessão volta pelo cookie. Depois de sair, o telemóvel lembra-se do nome e do
  código e só pede o PIN.
- **Notificações push** (tabela `ChatPushSub`): ativam-se no aviso da lista ou no
  perfil. Não é preciso configurar nada: as chaves VAPID são geradas na primeira
  utilização e guardadas em `ChatConfig` (ou definidas em `VAPID_PUBLIC_KEY`,
  `VAPID_PRIVATE_KEY` e `VAPID_SUBJECT`). Não se notifica quem tem a conversa
  aberta. No iPhone só funcionam com a app no ecrã principal (iOS 16.4+).
- As mensagens chegam por consulta periódica (2 s com a conversa aberta), o que
  funciona na Vercel sem servidor de websockets. Fotos reduzidas no telemóvel
  (perfil 256 px, mensagens até 1280 px) e guardadas na base de dados.
- Para partilhar: envia `https://<dominio>/chat` e o código de acesso.

API (cabeçalho `x-chat-token`, ou `?t=` nas imagens): `POST /api/chat/login`,
`GET|PUT|DELETE /api/chat/me`, `GET /api/chat/users`, `GET|POST /api/chat/rooms`,
`GET|POST /api/chat/rooms/ID/messages`, `POST /api/chat/rooms/ID/typing`,
`POST /api/chat/rooms/ID/leave`, `DELETE /api/chat/rooms/ID`, `DELETE /api/chat/messages/ID`,
`GET|POST|DELETE /api/chat/push`, `POST /api/chat/push/test`,
`PUT /api/chat/rooms/ID` (foto e nome do grupo), `POST /api/chat/rooms/ID/members`,
`POST /api/chat/messages/ID/react`, `/api/chat/admin/{claim,users,users/ID,code}`, `GET /api/chat/rooms/ID/avatar`, `GET /api/chat/invite`,
`GET /api/chat/avatar/ID`, `GET /api/chat/image/ID`.

## Desafio Europeu (`/jogo`)
Jogo de gestão de futebol com jogos em 3D, instalável ("Adicionar ao ecrã
principal") e jogável a solo sem rede. O jogo é um só ficheiro,
`games/desafio-europeu/index.html`; `scripts/build-game.mjs` gera a versão da
app (`public/jogo/index.html`) no build. Não precisa de variáveis novas: usa a
mesma base de dados, em tabelas próprias (`GameUser`, `GameSession`,
`GameSave`, `GameLeague`, `GameMember`, `GameRound`).

- **Contas**: nome + palavra-passe, sem ligação às outras apps. A primeira conta
  é livre; as seguintes precisam do link de convite de uma liga. Ao criar a conta
  aparece uma vez o código de recuperação. 5 erros bloqueiam o nome 10 minutos.
- **Gravação**: a época a solo fica no aparelho e na conta. Se dois aparelhos
  tiverem versões diferentes, o jogo pergunta com qual continuar.
- **Ligas**: o anfitrião cria a liga e envia `/jogo#convite=CÓDIGO.CHAVE`. Os
  resultados de cada jornada são gravados de uma só vez. O estado é consultado a
  cada 4 s com a liga aberta.

API (cabeçalho `x-jogo: 1` nos pedidos que alteram dados; sessão em cookie
httpOnly): `GET|POST|DELETE /api/jogo/conta`, `GET|PUT /api/jogo/gravacao`,
`GET|POST /api/jogo/ligas`, `GET|PUT /api/jogo/ligas/CÓDIGO`,
`PUT /api/jogo/ligas/CÓDIGO/eu`, `GET /api/jogo/ligas/CÓDIGO/jornadas/ÉPOCA-JORNADA`.

## Onze 04 (`/onze`)
Futebol em 3D jogado em tempo real, ao estilo dos simuladores de consola de
2004. Instalável e sem servidor: as opções e a taça ficam no aparelho.

- **Jogar**: jogo rápido, dois jogadores (o segundo com comando de consola) e
  taça de oito equipas com desempate por penáltis.
- **Comandos**: passe, remate, bola longa/cruzamento e rutura; sem bola,
  pressão, segundo homem, carrinho e saída do guarda-redes. Teclado, comando
  ou toque (tabela completa no menu Comandos). Corre-se com E/Shift, R1 ou o
  botão Correr.
- **Código** em `games/onze`: `motor.js` (bola, regras, inteligência),
  `ecra.js` (câmara, comandos, menus, repetições) e `index.html`.
- `scripts/build-onze.mjs` junta-o ao motor 3D do Desafio Europeu, de onde tira
  secções pelos comentários que as abrem. Se mudares um desses comentários, o
  build para e diz qual falta. Com `--solto ficheiro.html` gera uma página única.
- `games/onze/testes` tem os testes e `games/onze/DIARIO.md` as melhorias diárias,
  que só chegam ao `main` depois de aprovadas uma a uma.

## Volta a Benfica (`/benfica`)
Jogo de mundo aberto em 3D no bairro de Benfica, em Lisboa, com as ruas, os
prédios e as subidas reais (3,5 × 2,6 km). Conduz-se a Andorinha SB, uma
shooting brake inventada. Sem servidor: o progresso fica no aparelho.

- **Jogar**: condução livre, entregas, boleias, a volta contrarrelógio, 18
  postais para descobrir, trânsito, peões, polícia, dia/noite e chuva.
- **Comandos**: WASD ou setas, Espaço (travão de mão), S com o carro parado ou
  X (marcha-atrás, com câmara e sensores), E ou F (sair/entrar em qualquer carro
  estacionado ou parado no trânsito), V (câmara, com vista
  ao volante),
  C (olhar para trás), M (mapa); também toque e comando de consola (B: marcha-atrás).
- **Imagem**: Leve, Alta ou Máxima, no menu. Nos telemóveis começa em Leve.
- **Código** em `public/benfica` (módulos simples, sem build). `three.js` é o
  three 0.180 empacotado com esbuild a partir de `games/benfica/mapa/three.entrada.js`.
- **Relevo**: as altitudes são reais; a ondulação dos jardins (`relevo` em
  `mundo.js`) e as lombas (`porLombas` em `rede.js`) são acrescentadas pelo jogo.
- **Mapa**: `games/benfica/mapa/refazer.sh` volta a gerar `public/benfica/dados`
  a partir do OpenStreetMap/Overture (ODbL) e das Terrain Tiles.
- **Testes**: `node games/benfica/testes/correr.js [nome...]` (precisa do Playwright).

## Nortada (`/nortada`)
Jogo de tiro tático original, em 3D e na primeira pessoa, 5 contra 5 com bots, à
volta da Avenida Dr. Francisco de Sá Carneiro, em Oeiras, com as ruas, os
prédios e o relevo reais. Equipas, armas e lojas são inventadas. Sem servidor.

- **Jogar**: *Postos* (rondas até 7, ou até 4 na partida curta; a Nortada liga um emissor no Pátio ou no
  Largo, a Maré impede; loja no início da ronda) ou *Vale-tudo* (40 abates, ou 20)
  ou *Treino* (alvos, um minuto). No menu escolhe-se também o tempo: tarde, pôr do sol, nevoeiro ou noite.
- **Comandos**: WASD, rato, R, E, B, G, Tab (lista no menu); também por toque ou com comando de consola.
- **Código** em `public/nortada` (módulos simples, sem build; usa o `three.js` do
  Volta a Benfica): `mundo.js` (mapa, colisões, caminhos), `regras.js` (rondas,
  combate, bots), `armas.js` (valores), `cidade.js`, `modelos.js`, `som.js`, `comando.js`, `jogo.js`.
- **Mapa**: `games/nortada/mapa/refazer.sh` volta a gerar `mapa.js` (ODbL).
- **Testes** em `games/nortada/testes`: `node mundo.mjs`, `node partidas.mjs [n] [dificuldade]`
  (partidas só com bots, para medir o equilíbrio), `node ordens.mjs`, `node treino.mjs`, `node avisos.mjs`, `node equilibrio.mjs`, `node duracao.mjs` e `node fluxo.js` (precisa do Playwright).
- `games/nortada/DIARIO.md` tem as melhorias diárias, que só chegam ao `main` depois de aprovadas uma a uma.

## Estado
Primeiro deploy na Vercel.

## 2027 (provisório)

O calendário de 2027 vem da folha "Miudos - Rita e Bruno 2027 v1" e está
fechado de janeiro a março e **provisório** a partir de abril (separador
"2027 · provisório desde abril", dias mais claros e aviso no cartão do dia). Está em `src/lib/miudosData.ts` (`BASE_S_2027`,
`BASE_NOTES_2027`, `HOLIDAYS_2027`). Quando for confirmado, muda
`PROVISIONAL_FROM` para uma data futura (ex.: `"9999-01-01"`) para tirar a marca.

## Fábrica (`/fabrica`)
Tudo o que está feito, em curso e à espera de resposta, numa só lista. App instalável com chave própria,
`FABRICA_TOKEN` (diferente da dos Miúdos): abre uma vez `https://<dominio>/fabrica?token=<chave>`.
O build cria a tabela `FabricaDoc`. API: `GET|POST /api/fabrica`, `GET /api/fabrica/chave`.

Como se passa de um pedido a uma novidade no site, e como o sistema aprende: `fabrica/README.md`.
