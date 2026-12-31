# Fábrica

Agentes fazem o trabalho em ciclos; o dono decide. Cada falha ou "não" vira uma
lição que todos os ciclos leem.

```
pedido -> triagem -> construir -> verificar -> rever -> cartão sim/não -> main
              ^          ^            |                       |
              |          +-- corrige -+                       |
              +------------------ lições <--------------------+
```

## Ciclos
| Ciclo | Quando | Regras |
|---|---|---|
| Onze 04 | todos os dias | `games/onze/DIARIO.md` |
| Desafio Europeu | todos os dias | `games/desafio-europeu/DIARIO.md` |
| Volta a Benfica | todos os dias | `games/benfica/DIARIO.md` |
| Pedidos para as apps | quando pedires: `/fabrica o que queres` | `.claude/skills/fabrica/SKILL.md` |
| Melhorar a própria fábrica | quando pedires: `/melhorar-fabrica` | `.claude/skills/melhorar-fabrica/SKILL.md` |

## Peças
- App `/fabrica`: tudo o que foi feito, numa lista; onde o dono responde sim/não e gere os pedidos. Regras em `PAINEL.md`.
  Os jogos continuam com a fila deles no diário.
- `LICOES.md`: o que já correu mal e a regra que ficou. O `CLAUDE.md` carrega-o em todas as sessões.
- `verificar.mjs`: a inspeção. `node fabrica/verificar.mjs` vê o que mudou; `--tudo` vê tudo.

## Onde só o dono decide
1. Juntar ao `main` (vai logo para o site).
2. Mudar `prisma/schema.prisma`: as versões de teste usam a base de dados verdadeira, por isso a pergunta é **antes de enviar o ramo**.
3. Mexer em chaves, PINs, controlo parental ou em quem pode ver o quê.
4. Gastar dinheiro, apagar dados, ou criar e mudar tarefas agendadas.

## O que a inspeção não vê
Guardar, ler e apagar é testado em Miúdos (mudar um dia e repor), Pagamentos (marcar e desmarcar)
e Tagarela (mensagens entre duas pessoas e apagar), numa base de dados vazia que é apagada no fim
(`dados.mjs`). Viagens e Casa ainda só são abertas, sem guardar nada. Fotos, voz e avisos no
telemóvel também não são testados.
Os jogos têm aqui só um teste rápido cada um; as rondas correm os testes completos.
