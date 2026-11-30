/** Numbers for the dashboard and reports. Pure functions over store data. */
import { toISODate } from '@urja/shared/format';
import { LOW_STOCK } from '@urja/shared/orders';
import { weekRange } from '@/services/seed';
import { strandedAppointments } from '@urja/shared/scheduling';
import type { Appointment, Doctor, DoctorAccount, Order, Payout, Product } from '@urja/shared/types';

/** Store sales that stuck: not cancelled, not refunded. */
export const countsAsSale = (o: Order) => o.status !== 'cancelled' && o.status !== 'refunded';

export function salesByDay(orders: Order[], appointments: Appointment[], days: string[]) {
  return days.map((d) => ({
    date: d,
    store: orders.filter((o) => countsAsSale(o) && toISODate(new Date(o.createdAt)) === d).reduce((s, o) => s + o.total, 0),
    consults: appointments.filter((a) => a.date === d && a.status === 'completed' && a.paymentStatus === 'paid').reduce((s, a) => s + a.fee, 0),
  }));
}

export const lastNDays = (now: Date, n: number) =>
  Array.from({ length: n }, (_, i) => toISODate(new Date(now.getFullYear(), now.getMonth(), now.getDate() - (n - 1 - i))));

export const lowStock = (products: Product[]) => products.filter((p) => p.listed !== false && (p.stock ?? 0) <= LOW_STOCK);

/** Booked appointments that no longer fit their doctor's timings or leave, across all doctors. */
export const allStranded = (doctors: Doctor[], appointments: Appointment[], now: Date) => doctors.flatMap((d) => strandedAppointments(d, appointments, now));

/** Bookings that a suspended doctor still has coming up. */
export const suspendedWithBookings = (accounts: DoctorAccount[], appointments: Appointment[], now: Date) => {
  const today = toISODate(now);
  return appointments.filter((a) => a.status === 'confirmed' && a.date >= today && accounts.find((x) => x.doctorId === a.doctorId)?.status === 'suspended');
};

export const payoutsDue = (payouts: Payout[], now: Date) => !payouts.some((p) => p.periodFrom === weekRange(now, 1).from);

/** Public reviews that look abusive or share contact details. */
export const looksFlagged = (comment: string, rating: number) => rating <= 1 || /\d{2,}[xX•*]{2,}|\b\d{10}\b|whatsapp|call me|fraud|cheat/i.test(comment);
