# Painel

Uma só página, `public/fabrica/index.html`, com as mesmas fichas em dois sítios. **Usa sempre o
primeiro que estiver ligado**, nunca os dois:

1. **App no site**: https://personal-xanaduvercel.vercel.app/fabrica. `GET /api/fabrica` devolve
   `{papel, docs: [{path, data, version}]}`; `POST /api/fabrica` recebe `{ops: [{op, path, data, ifVersion}]}`
   com `op` `set`, `update` ou `delete`, tudo ou nada. Não ponhas chave no pedido: a rede do ambiente
   junta o cabeçalho `x-fabrica-token` (a chave do Claude, que o dono copia da app em "Ligar o Claude").
   O servidor recusa que o Claude responda a decisões. Se der 401, 404 ou 503, ainda não está ligada.
2. **Artefacto privado**: https://claude.ai/artifact/STkqdXEfgAFw6rq6ePXUep
   (`ce30d227-cf82-4308-b288-27d2afe9fdcd`), com `db_list`, `db_get` e `db_write` do servidor `claude-artifacts`.

`ifVersion` é obrigatório em tudo o que já existe. Datas em milissegundos (`Date.now()`).
Se nenhum funcionar, mostra o cartão na conversa e diz que o painel não foi atualizado.

| Onde | Campos |
|---|---|
| `decisoes/ID` | `titulo`, `detalhe`, `atencao`, `area`, `ordem`, `versao`, `experimentar` (https), `estado`, `decididoPor` (`agente`, se não foi o dono), e da resposta: `resposta`, `respostaA`, `nota`, `respondidaEm`; ao fechar: `resultado`, `fechadaEm` |
| `pedidos/ID` | `texto`, `aceite`, `area`, `ordem` (menor primeiro), `estado`, `criadoEm`, `resultado` |
| `projetos/ID` | `nome`, `grupo` (Família, Jogos, Trabalho, Escola, Ferramentas), `estado` (`pronto`, `ativo`, `parado`), `resumo`, `quando` (última mexida), `url`, `conversa`, `ciclo`, `aSeguir`, `espera` (o que falta o dono fazer; vazio se nada) |
| `estado/documentos` | `lista` de `{nome, tipo, url, quando}` |
| `estado/inspecao` | `onde`, `quando`, `falta`, `resultados`: lista de `{nome, ok, s}` |
| `estado/licoes` | `lista`: cópia de `LICOES.md`, sem formatação |
| `estado/automaticos` | `vistoEm` e `lista` de `{id, nome, hora ("HH:MM"), dia (0 domingo a 6; sem ele, todos os dias), faz, conversa, ultima, agora}`; `agora` é `trabalha`, `espera` (pelo dono) ou vazio |
| `estado/atividade` | `lista` de `{quando, texto}`, as 20 mais recentes: o que a fábrica fez |
| `estado/agente` | `ligado` (**só o dono muda**), `mudadoEm`, `apps`: lista de `{nome, repo, pasta, paginas, vercel, testar}` das apps fora deste repositório |
| `registo/ID` | o que o agente decidiu ou reparou, uma ficha por coisa: ver `AGENTE.md` |
| `estado/envio` | escrito pela página: a última mensagem que o dono mandou ao Claude |
| `estado/fabrica` | `atualizadoEm` (ao mudar, a página deixa de mostrar o último envio) |

Estados de uma decisão: `aberta` -> `respondida` (só o dono) -> `em curso` -> `fechada`. As do agente vão de `aberta` a `fechada`, depois de aplicadas.
Estados de um pedido: `novo`, `falta decidir`, `pronto`, `em curso`, `por validar`, `feito`, `retirado`.

## Mensagens do painel
No artefacto, os botões mandam um comentário ao Claude, que acorda a conversa da fábrica. Lê o fio,
faz e responde lá em poucas palavras:

- "Aplica as minhas respostas do painel": as regras 3 a 6, já.
- "Corre agora: NOME": confirma com `list_triggers` e `list_sessions` que não está a correr nem à
  espera de resposta, e usa `fire_trigger` na tarefa com esse nome.
- "Começa já este pedido: ...": o pedido já está na fila; segue a skill `fabrica` com ele.
- "Desfaz: TÍTULO (registo ID)": lê a ficha, `git revert` do commit dela, e o resto como em `AGENTE.md`.

O comentário só dá ordem de começar. O "sim" que conta continua a ser o que está no cartão (regra 3).

## Regras
1. **Nunca escrevas `resposta`, `respostaA` nem `estado: respondida`.** Isso é o dono a decidir.
   O agente decide à parte, com `decididoPor`, e só com `estado/agente` ligado.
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
6. Ao acabar, `fechada` com `resultado` numa frase, e atualiza `projetos`, `estado/inspecao`,
   `estado/licoes` se mudaram, `estado/automaticos`, `estado/atividade` e `estado/fabrica`.
7. Nada de chaves, PINs ou dados da família no painel.
8. O repositório é público: nomes de projetos de trabalho e documentos ficam só nas fichas, nunca no código.
9. Projeto ou página nova do dono: acrescenta a ficha, para o painel continuar a ter tudo.
