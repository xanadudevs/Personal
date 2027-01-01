---
name: melhorar-fabrica
description: Revê como os ciclos da fábrica têm corrido e propõe até três melhorias às regras e às verificações. Usar quando o dono pede para rever ou melhorar a fábrica, ou na revisão semanal.
---
# Melhorar a fábrica

Aqui o produto é a própria fábrica, não as apps.

1. **Recolher factos** desde a última revisão: `git log origin/main`, os `git revert`, as
   registo do agente (o que o dono desfez é o sinal mais importante) e as decisões em `games/*/DIARIO.md` e no painel (`fabrica/PAINEL.md`), com as notas do dono, testes instáveis, trabalho repetido.
2. **Correr** `node fabrica/verificar.mjs --tudo`. Se algo falhar no `main`, isso é o primeiro ponto.
3. **Procurar padrões**: a mesma correção duas vezes, um "não" que se podia ter previsto, uma
   lição que não foi seguida, uma verificação que nunca apanha nada, uma regra que já não se aplica.
4. **Propor até três melhorias**, cada uma com o facto que a justifica. Por ordem de preferência:
   uma verificação automática, uma mudança numa skill ou diário, uma lição. Retirar regras também conta.
5. **Provar**: uma verificação nova tem de falhar com o erro antigo e passar com ele corrigido.
6. **Cartão** de sim/não por melhoria, um commit cada, no painel e na conversa. Nada entra no `main` sem "sim" do dono ou, com ele ligado, do agente (`fabrica/AGENTE.md`).

Nunca, nem com o "sim" do agente: enfraquecer uma verificação, alargar os poderes do agente ou o que se faz sem perguntar, ou mudar tarefas
agendadas sem um "sim". Se não houver nada que valha a pena, diz isso e acaba.
