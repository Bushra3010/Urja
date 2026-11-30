/**
 * Payment gateway abstraction.
 *
 * The prototype uses a simulated gateway. In Phase 2 replace `simulatedGateway` with a real
 * provider SDK (e.g. Razorpay / Cashfree / PhonePe PG — all support UPI intent, cards, net banking,
 * wallets and QR). Order/amount must be created server-side and the payment signature verified
 * server-side; the client must never be trusted to mark a payment as paid.
 */
import type { PaymentMethodId } from '@/types';

export interface PaymentMethodInfo {
  id: PaymentMethodId;
  label: string;
  icon: string; // MaterialCommunityIcons
  group: 'upi' | 'card' | 'other' | 'offline';
  offline?: boolean;
  scope: ('order' | 'appointment')[];
}

export const paymentMethods: PaymentMethodInfo[] = [
  { id: 'upi', label: 'UPI ID', icon: 'at', group: 'upi', scope: ['order', 'appointment'] },
  { id: 'gpay', label: 'Google Pay', icon: 'google', group: 'upi', scope: ['order', 'appointment'] },
  { id: 'phonepe', label: 'PhonePe', icon: 'cellphone', group: 'upi', scope: ['order', 'appointment'] },
  { id: 'paytm', label: 'Paytm', icon: 'wallet', group: 'upi', scope: ['order', 'appointment'] },
  { id: 'qr', label: 'Scan QR code', icon: 'qrcode-scan', group: 'upi', scope: ['order', 'appointment'] },
  { id: 'debit_card', label: 'Debit card', icon: 'credit-card-outline', group: 'card', scope: ['order', 'appointment'] },
  { id: 'credit_card', label: 'Credit card', icon: 'credit-card', group: 'card', scope: ['order', 'appointment'] },
  { id: 'netbanking', label: 'Net banking', icon: 'bank', group: 'other', scope: ['order', 'appointment'] },
  { id: 'cod', label: 'Cash on delivery', icon: 'cash', group: 'offline', offline: true, scope: ['order'] },
  { id: 'cash_at_clinic', label: 'Cash at clinic', icon: 'cash-multiple', group: 'offline', offline: true, scope: ['appointment'] },
  { id: 'upi_at_clinic', label: 'UPI at clinic', icon: 'qrcode', group: 'offline', offline: true, scope: ['appointment'] },
];

export const paymentLabel = (id: PaymentMethodId) => paymentMethods.find((m) => m.id === id)?.label ?? id;
export const isOfflineMethod = (id: PaymentMethodId) => !!paymentMethods.find((m) => m.id === id)?.offline;

export type PaymentResult = { status: 'success'; txnId: string } | { status: 'failed'; error: string };

/** Simulated gateway. `forceFail` lets QA exercise the failed-payment-retry path. */
export async function simulatedGateway(_amount: number, _method: PaymentMethodId, forceFail = false): Promise<PaymentResult> {
  await new Promise((r) => setTimeout(r, 1200));
  if (forceFail) return { status: 'failed', error: 'Payment was declined by the bank. No money was debited.' };
  return { status: 'success', txnId: `TXN${Date.now()}` };
}
