# Repositório pessoal: apps da família e jogos

Fala em português de Portugal, sem jargão. O que cada app faz está no `README.md`.

- Nada entra no `main` (vai logo para o site) sem um "sim" do dono ou, com o agente ligado no painel, sem o "sim" do agente `dono` depois dos testes. Regras e limites: `fabrica/AGENTE.md`. Tudo o que ele decide vai para o registo.
- Pergunta antes de enviar um ramo que mude `prisma/schema.prisma`, chaves, PINs ou permissões.
- Trabalho nos jogos: segue o `DIARIO.md` de cada jogo. Trabalho nas apps: usa a skill `fabrica`.
- Antes de apresentar algo como feito: `node fabrica/verificar.mjs` (precisa de `npm ci`).
- As decisões do dono e a fila de pedidos estão no painel: lê `fabrica/PAINEL.md` antes de começar uma ronda ou um pedido, e põe lá cada cartão, além de o mostrares na conversa.
- Quando algo falhar por um motivo que se pode repetir, ou o dono disser "não", acrescenta a regra a `fabrica/LICOES.md`.

@fabrica/LICOES.md
