# Pedidos

Fila das apps (Miúdos, Pagamentos, Viagens, Casa, Tagarela) e da própria fábrica.
Estados: `novo`, `falta decidir`, `pronto`, `em curso`, `por validar`. No máximo um
`em curso` e um `por validar`. Os terminados passam para o fim, com a data e a decisão.

## Fila
### 1. Testar as apps com dados (`novo`)
- Porquê: a inspeção abre as apps sem base de dados; guardar e apagar não é testado.
- Aceite quando: numa base de dados local e descartável, o verificador muda um dia nos
  Miúdos, marca um pagamento como pago e troca uma mensagem na Tagarela, e volta a ler cada um.

## Terminados
