/** Sanity checks for order lifecycle and payout rules. Run from any app folder: npx tsx ../shared/check-orders-payouts.ts */
import assert from 'node:assert/strict';

import { canCancelOrder, nextOrderStatus, refundDue } from './orders';
import { owedViaUrja, payoutFor, PLATFORM_FEE } from './payouts';
import type { Appointment, Order } from './types';

// ---------- orders ----------
assert.equal(nextOrderStatus('placed'), 'confirmed');
assert.equal(nextOrderStatus('out_for_delivery'), 'delivered');
assert.equal(nextOrderStatus('delivered'), undefined, 'nothing after delivered');
assert.equal(nextOrderStatus('cancelled'), undefined);

const order = (o: Partial<Order>): Order => ({
  id: 'O1', items: [], subtotal: 1000, discount: 0, shipping: 0, total: 1000, address: { id: 'a', label: '', name: '', phone: '', line1: '', city: '', state: '', pincode: '' },
  paymentMethod: 'upi', paymentStatus: 'paid', status: 'placed', timeline: [], createdAt: '', ...o,
});
assert.ok(canCancelOrder(order({ status: 'confirmed' })));
assert.ok(!canCancelOrder(order({ status: 'dispatched' })), 'cannot cancel once shipped');
assert.equal(refundDue(order({})), 1000);
assert.equal(refundDue(order({ paymentMethod: 'cod', paymentStatus: 'cod_pending' })), 0, 'unpaid COD refunds nothing');

// ---------- payouts ----------
const appt = (a: Partial<Appointment>): Appointment => ({
  id: 'A', doctorId: 'd1', mode: 'online', date: '2026-11-24', time: '10:00', patient: { id: 'p', name: 'X', age: 30, gender: 'female', relation: 'self' },
  fee: 500, paymentMethod: 'upi', paymentStatus: 'paid', status: 'completed', createdAt: '', ...a,
});
const list = [
  appt({ id: 'A1' }),
  appt({ id: 'A2', mode: 'offline', fee: 600 }), // prepaid clinic visit: owed
  appt({ id: 'A3', mode: 'offline', fee: 600, paymentMethod: 'cash_at_clinic' }), // doctor kept the cash: not owed
  appt({ id: 'A4', status: 'cancelled', paymentStatus: 'refunded' }),
  appt({ id: 'A5', status: 'no_show' }),
  appt({ id: 'A6', date: '2026-12-01' }), // outside the week
  appt({ id: 'A7', doctorId: 'd2' }),
];
assert.ok(!owedViaUrja(list[2]));
const p = payoutFor(list, 'd1', '2026-11-23', '2026-11-29');
assert.equal(p.count, 2);
assert.equal(p.gross, 1100);
assert.equal(p.fee, Math.round(1100 * PLATFORM_FEE));
assert.equal(p.net, 1100 - p.fee);

console.log('orders + payouts: all checks passed');
