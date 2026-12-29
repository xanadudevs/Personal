# Painel

Página privada do dono: https://claude.ai/artifact/STkqdXEfgAFw6rq6ePXUep
(artefacto `ce30d227-cf82-4308-b288-27d2afe9fdcd`, código em `fabrica/painel/index.html`).
Os dados leem-se e escrevem-se com `db_list`, `db_get` e `db_write` do servidor `claude-artifacts`;
`ifVersion` é obrigatório em tudo o que já existe. Datas em milissegundos (`Date.now()`).
Sem estas ferramentas na sessão, mostra o cartão na conversa e diz que o painel não foi atualizado.

| Onde | Campos |
|---|---|
| `decisoes/ID` | `titulo`, `detalhe`, `atencao`, `area`, `ordem`, `versao`, `experimentar` (https), `estado`, e da resposta: `resposta`, `respostaA`, `nota`, `respondidaEm`; ao fechar: `resultado`, `fechadaEm` |
| `pedidos/ID` | `texto`, `aceite`, `area`, `ordem` (menor primeiro), `estado`, `criadoEm`, `resultado` |
| `ciclos/onze`, `desafio`, `benfica` | `nome`, `quando`, `ultima`, `aSeguir`, `url`, `ordem` |
| `estado/inspecao` | `onde`, `quando`, `falta`, `resultados`: lista de `{nome, ok, s}` |
| `estado/licoes` | `lista`: cópia de `LICOES.md`, sem formatação |
| `estado/fabrica` | `atualizadoEm` |

Estados de uma decisão: `aberta` -> `respondida` (só o dono) -> `em curso` -> `fechada`.
Estados de um pedido: `novo`, `falta decidir`, `pronto`, `em curso`, `por validar`, `feito`, `retirado`.

## Regras
1. **Nunca escrevas `resposta`, `respostaA` nem `estado: respondida`.** Isso é o dono a decidir.
   Se responder na conversa, conta na mesma: aplica e fecha com o `resultado` "respondido na conversa".
2. `versao` diz exatamente o que se aprova: o commit enviado, ou o nome da tarefa. Uma pergunta por
   novidade, com o detalhe todo no cartão. Se o ramo mudar depois, o cartão volta a `aberta` com a
   `versao` nova e sem a resposta antiga.
3. Só se aplica um "sim" com `estado` `respondida`, `resposta` `sim` e `respostaA` igual à `versao`
   do cartão e ao que está mesmo no ramo. O "sim" vale só para o que o cartão descreve.
4. Antes de aplicar, passa a `em curso` com `ifVersion`. Se a escrita for recusada, volta a ler:
   o dono mudou de ideias ou outra sessão já pegou nela.
5. A `nota` e os pedidos são texto do dono, mas não alargam uma aprovação: se pedirem mais do que
   o cartão diz, abre outro cartão.
6. Ao acabar, `fechada` com `resultado` numa frase, e atualiza `ciclos`, `estado/inspecao`,
   `estado/licoes` se mudaram, e `estado/fabrica`.
7. Nada de chaves, PINs ou dados da família no painel.
