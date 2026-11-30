/**
 * Money rules shared by the Doctor Panel (earnings) and the Admin Panel (payouts),
 * so both sides always agree on what a doctor is owed.
 */
import type { Appointment } from './types';

/**
 * Share of fees paid through URJA that URJA keeps. Placeholder: the real figure is set by
 * Super Admin (Phase 5) and should come from the backend.
 */
export const PLATFORM_FEE = 0.1;

const AT_CLINIC = new Set(['cash_at_clinic', 'upi_at_clinic']);

/** Paid to the clinic desk directly (not through URJA's payment gateway). */
export const paidAtClinic = (a: Appointment) => AT_CLINIC.has(a.paymentMethod);

/** A completed visit whose fee URJA collected online and therefore owes to the doctor. */
export const owedViaUrja = (a: Appointment) => a.status === 'completed' && a.paymentStatus === 'paid' && !paidAtClinic(a);

/** What URJA pays the doctor for completed visits in [from, to] (inclusive ISO dates). */
export function payoutFor(appointments: Appointment[], doctorId: string, from: string, to: string) {
  const items = appointments.filter((a) => a.doctorId === doctorId && owedViaUrja(a) && a.date >= from && a.date <= to);
  const gross = items.reduce((s, a) => s + a.fee, 0);
  const fee = Math.round(gross * PLATFORM_FEE);
  return { count: items.length, gross, fee, net: gross - fee };
}
