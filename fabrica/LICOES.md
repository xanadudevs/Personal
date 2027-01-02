# Lições

Uma linha por regra, com o motivo. Só entram coisas que aconteceram. Se uma lição puder
virar teste, vira teste e sai daqui. Máximo de 30: para entrar mais uma, junta-se ou retira-se outra.

- As versões de teste do Vercel usam a base de dados verdadeira: mudança em `prisma/schema.prisma` só se envia depois de um "sim". Um ramo desatualizado chegava a apagar tabelas novas (`scripts/db-push.mjs`).
- Juntar o `main` ao ramo antes de começar, para não trabalhar sobre uma versão velha.
- Um commit por novidade: um "não" resolve-se com `git revert`, e o teste dessa novidade sai também.
- Se duas novidades dependem uma da outra, dizer no cartão: retirar só uma pode exigir acerto à mão (Benfica, 28 de dezembro).
- O Onze 04 usa o motor do Desafio Europeu: mexer em `games/desafio-europeu/index.html` obriga a testar os dois.
- Ver sempre as imagens em tamanho de telemóvel: botões sobrepostos já foram criticados em mais de um jogo.
- Medir antes e depois quando se mexe em desenho ou desempenho, e escrever os dois números.
- Um teste que às vezes falha (`transito` do Benfica, 1 em 3) corre-se também na versão anterior antes de culpar a mudança. Nunca se desliga.
- Há testes que escrevem a falha mas saem com código 0: ler o texto, não só o código.
- Confirmar que um endereço responde antes de o dar ao dono: um antigo da Vercel (`personal-rho-pied`) dava 404. O site é `personal-xanaduvercel.vercel.app`.
- Depois de um `git rebase`, confirmar com `git status` que acabou antes de testar ou enviar: um que parou a meio deixou marcas de conflito no jogo e os testes falharam todos (Onze, 29 de dezembro).
- Um "não" sem motivo não se volta a propor: planta das lojas no minimapa e viagem de autocarro (Benfica, 29 de dezembro), continuar um jogo a meio (Onze 04, 29 de dezembro), recordes no menu (Onze 04, 1 de janeiro).
- Uma resposta no painel não faz nada sozinha: dois "sim" do dono ficaram um dia por aplicar e a app foi entregue vazia (29 de dezembro). Antes de entregar, abrir com os dados verdadeiros e confirmar que cada botão provoca trabalho.
- Um limite de teste que depende de sorteio mede-se em várias épocas ou jogos antes de se fixar: o do onze da jornada foi escolhido com duas e falhava em mais de metade (Desafio, 1 de janeiro).
- Peças repetidas que estão vazias também custam: a relva pesava 35% numa rua sem relva. Medir também onde a novidade não aparece (Benfica, 1 de janeiro).
- Antes de dar um nome novo a uma coisa do jogo, procurar se já existe: `J.troca` já era trocar de arma e as equipas deixaram de mudar de lado. O teste passou à primeira porque aceitava um "ou" que tapava a falha (Nortada, 1 de janeiro).
- Texto desenhado dentro de uma imagem vê-se com a letra do site, não com a que o computador dos testes põe no lugar: o título da gala cabia no teste e ficava cortado no jogo (Desafio, 2 de janeiro).
- Um teste novo só serve depois de se estragar a novidade de propósito, peça a peça, e ele falhar: o das casas passava sem móveis, sem cortinas e sem profundidade, e o agente disse "não" (Benfica, 2 de janeiro).
