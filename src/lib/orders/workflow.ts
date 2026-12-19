import type { DeliveryMethod, Order } from '@/lib/cart/store';

// Il database conserva quattro colonne di stato (ordine, pagamento, preparazione, spedizione).
// Qui diventano un'unica fase, così pannello, email e pagina cliente non possono contraddirsi.
export const orderStages = ['payment', 'to_prepare', 'preparing', 'ready', 'shipped', 'delivered', 'cancelled', 'refunded'] as const;
export type OrderStage = (typeof orderStages)[number];
export const settableStages = ['to_prepare', 'preparing', 'ready', 'shipped', 'delivered', 'cancelled'] as const;
export type SettableStage = (typeof settableStages)[number];

export type OrderState = {
  status?: Order['status'];
  paymentStatus?: string;
  fulfillmentStatus?: string;
  shippingStatus?: string;
};

export function getOrderStage(order: OrderState): OrderStage {
  if (order.status === 'refunded' || order.paymentStatus === 'refunded') return 'refunded';
  if (order.status === 'cancelled' || order.shippingStatus === 'returned') return 'cancelled';
  if (order.status === 'delivered' || order.shippingStatus === 'delivered') return 'delivered';
  if (order.status === 'shipped' || order.shippingStatus === 'shipped') return 'shipped';
  if (order.fulfillmentStatus === 'completed') return 'delivered';
  if (order.fulfillmentStatus === 'packed') return 'ready';
  if (order.fulfillmentStatus === 'preparing' || order.status === 'preparing') return 'preparing';
  if (order.fulfillmentStatus === 'ready_to_prepare' || order.paymentStatus === 'paid') return 'to_prepare';
  return 'payment';
}

export function stateForStage(stage: SettableStage, paid: boolean, delivery: DeliveryMethod): Required<Omit<OrderState, 'paymentStatus'>> {
  switch (stage) {
    case 'to_prepare': return { status: paid ? 'paid' : 'new', fulfillmentStatus: 'ready_to_prepare', shippingStatus: 'not_ready' };
    case 'preparing': return { status: 'preparing', fulfillmentStatus: 'preparing', shippingStatus: 'not_ready' };
    case 'ready': return { status: 'preparing', fulfillmentStatus: 'packed', shippingStatus: delivery === 'pickup' ? 'pickup_ready' : 'waiting_courier' };
    case 'shipped': return { status: 'shipped', fulfillmentStatus: 'completed', shippingStatus: 'shipped' };
    case 'delivered': return { status: 'delivered', fulfillmentStatus: 'completed', shippingStatus: 'delivered' };
    case 'cancelled': return { status: 'cancelled', fulfillmentStatus: 'blocked', shippingStatus: 'not_ready' };
  }
}

/** Le tappe del percorso, nell'ordine in cui le vedono negozio e cliente. */
export function stepsFor(delivery: DeliveryMethod): OrderStage[] {
  return delivery === 'pickup'
    ? ['to_prepare', 'preparing', 'ready', 'delivered']
    : ['to_prepare', 'preparing', 'ready', 'shipped', 'delivered'];
}

export function stageLabel(stage: OrderStage, delivery: DeliveryMethod): string {
  const pickup = delivery === 'pickup';
  return {
    payment: 'Da confermare',
    to_prepare: 'Da preparare',
    preparing: 'In preparazione',
    ready: pickup ? 'Pronto per il ritiro' : 'Pronto da spedire',
    shipped: 'Spedito',
    delivered: pickup ? 'Ritirato' : 'Consegnato',
    cancelled: 'Annullato',
    refunded: 'Rimborsato'
  }[stage];
}

/** Le stesse tappe raccontate al cliente. */
export function customerStageLabel(stage: OrderStage, delivery: DeliveryMethod): string {
  if (stage === 'payment') return 'In attesa di conferma';
  if (stage === 'to_prepare') return 'Ordine confermato';
  if (stage === 'ready' && delivery !== 'pickup') return 'Pacco pronto';
  return stageLabel(stage, delivery);
}

export type NextStep = { stage: SettableStage; label: string; detail: string; emailsCustomer: boolean };

export function nextStep(stage: OrderStage, delivery: DeliveryMethod): NextStep | null {
  const pickup = delivery === 'pickup';
  switch (stage) {
    case 'payment': return { stage: 'to_prepare', label: 'Conferma l’ordine', detail: 'Le scorte vengono scalate e l’ordine passa tra quelli da preparare.', emailsCustomer: false };
    case 'to_prepare': return { stage: 'preparing', label: 'Inizia a preparare', detail: 'Il cliente può sapere che ci stai lavorando.', emailsCustomer: true };
    case 'preparing': return pickup
      ? { stage: 'ready', label: 'Pronto per il ritiro', detail: 'Il cliente può passare in boutique a ritirarlo.', emailsCustomer: true }
      : { stage: 'ready', label: 'Pacco pronto', detail: 'Il pacco è chiuso e aspetta il corriere.', emailsCustomer: false };
    case 'ready': return pickup
      ? { stage: 'delivered', label: 'Segna come ritirato', detail: 'L’ordine è concluso.', emailsCustomer: false }
      : { stage: 'shipped', label: 'Segna come spedito', detail: 'Aggiungi il codice di tracciamento, se il corriere te lo ha dato.', emailsCustomer: true };
    case 'shipped': return { stage: 'delivered', label: 'Segna come consegnato', detail: 'L’ordine è concluso.', emailsCustomer: false };
    default: return null;
  }
}

export const isOpenStage = (stage: OrderStage) => !['delivered', 'cancelled', 'refunded'].includes(stage);
export const orderCode = (orderId: string) => orderId.slice(0, 8).toUpperCase();
