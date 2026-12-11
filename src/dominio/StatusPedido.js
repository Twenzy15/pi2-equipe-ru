// DOMÍNIO — estados possíveis de um pedido (mesmos valores do CHECK em 01_schema.sql)
export const StatusPedido = Object.freeze({
  RECEBIDO: 'recebido',
  ACEITO: 'aceito',
  DESPACHADO: 'despachado',
  FINALIZADO: 'finalizado',
  CANCELADO: 'cancelado',
});
