---
name: fabrica
description: Leva um pedido para as apps da família (Miúdos, Pagamentos, Viagens, Casa, Tagarela) da ideia até ao cartão de sim/não. Usar quando o dono pede uma novidade ou correção numa app, ou diz "próximo pedido". Os jogos seguem o DIARIO.md de cada um.
---
# Fábrica: um pedido de cada vez

Pedido: $ARGUMENTS

A fila e as respostas estão no painel: lê `fabrica/PAINEL.md`. Começa sempre por aplicar as
decisões `respondida`. Depois, sem pedido, pega no primeiro `pronto` da fila, ou faz a triagem do
primeiro `novo`. Se houver um `por validar` sem resposta, não comeces outro. Um pedido novo do
dono fica registado na fila entretanto.

1. **Triagem.** Traz o `main` para o ramo. Lê o código em causa. Escreve o pedido no
   painel com o porquê e "aceite quando" (coisas que se podem ver ou testar).
   Decide sozinho o que tiver resposta óbvia. Só perguntas ao dono o que mudar o resultado;
   nesse caso fica `falta decidir` e perguntas já, tudo de uma vez.
2. **Construir.** Só o que está em "aceite quando". Um commit por novidade. Se precisares de
   mudar a base de dados, chaves ou permissões, para e pergunta antes de enviar o ramo.
3. **Verificar.** `node fabrica/verificar.mjs`, mais uma prova de cada ponto de "aceite quando".
   Vê as imagens. Se falhar, encontra a causa, corrige e repete. À terceira tentativa sem
   resolver, para e explica o que sabes. Nunca enfraqueças um teste para ele passar.
4. **Rever.** Usa a skill `code-review` sobre a diferença para o `main` e corrige o que for
   verdade. Se mudaste código, volta ao passo 3.
5. **Decisão.** Com o agente ligado (`fabrica/AGENTE.md`), é ele que responde a cada novidade e não há cartão,
   a não ser que responda "pergunta". Com ele parado: envia só o ramo e marca `por validar`. Põe no painel uma decisão
   por novidade. Diz em poucas linhas o que mudou, como experimentar e o que não foi testado. Uma pergunta de sim/não por novidade.
6. **Fechar.** Sim: junta ao `main`, confirma que o site tem a versão nova. Não: `git revert`
   e pergunta-se o motivo, se não foi dito. Fecha a decisão no painel e passa o pedido a `feito`.
7. **Aprender.** Houve uma falha que se pode repetir, ou um "não"? De preferência acrescenta
   uma verificação a `fabrica/verificar.mjs`; se não der, uma linha em `fabrica/LICOES.md`.
   Se correu tudo bem, não inventes uma lição.
