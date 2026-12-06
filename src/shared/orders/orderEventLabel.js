// The API stores history events as `order.<action>`.
const eventLabels = {
  'order.submitted': 'Pedido recibido',
  'order.reward_submitted': 'Canje registrado',
  'order.edited': 'Pedido editado',
  'order.start-preparation': 'Preparación iniciada',
  'order.ready': 'Pedido marcado como listo',
  'order.dispatch': 'Pedido despachado',
  'order.deliver': 'Pedido entregado',
  'order.cancel': 'Pedido cancelado',
  'order.expired': 'Pedido vencido',
};
const UNKNOWN_EVENT_LABEL = 'Actualización del pedido';

export function orderEventLabel(eventName) {
  return eventLabels[eventName] || UNKNOWN_EVENT_LABEL;
}
