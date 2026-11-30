/** Order lifecycle rules, shared by the customer app (tracking) and the Admin Panel (fulfilment). */
import type { Order, OrderStatus } from './types';

/** Forward steps Admin can move an order through. */
const NEXT: Partial<Record<OrderStatus, OrderStatus>> = {
  placed: 'confirmed',
  confirmed: 'dispatched',
  dispatched: 'out_for_delivery',
  out_for_delivery: 'delivered',
};

export const nextOrderStatus = (s: OrderStatus) => NEXT[s];

/** Cancelling is only possible before the parcel leaves the warehouse. */
export const canCancelOrder = (o: Order) => o.status === 'placed' || o.status === 'confirmed';

/** Returns are accepted within 7 days of delivery (see the customer FAQ). */
export const RETURN_WINDOW_DAYS = 7;

export function deliveredAt(o: Order) {
  return [...o.timeline].reverse().find((t) => t.status === 'delivered')?.at;
}

/** Money to send back when an order is cancelled or a return is approved. COD orders not yet paid get nothing back. */
export function refundDue(o: Order) {
  return o.paymentStatus === 'paid' ? o.total : 0;
}

export const orderStatusLabel: Record<OrderStatus, string> = {
  placed: 'Placed',
  confirmed: 'Confirmed',
  dispatched: 'Dispatched',
  out_for_delivery: 'Out for delivery',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
  return_requested: 'Return requested',
  refunded: 'Refunded',
};

/** Stock at or below this shows as "low" in Admin. */
export const LOW_STOCK = 15;
