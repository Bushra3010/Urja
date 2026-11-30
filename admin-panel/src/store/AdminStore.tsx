/**
 * Admin Panel state + actions. Persisted to AsyncStorage for the prototype.
 * Each action maps to one backend endpoint later; screens only use this hook, so they won't change.
 * Every action that changes data is written to the activity log (read by Super Admin).
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

import { newId, toISODate } from '@urja/shared/format';
import { canCancelOrder, nextOrderStatus, refundDue } from '@urja/shared/orders';
import { paidAtClinic, payoutFor } from '@urja/shared/payouts';
import { canModify, validateBooking, bookingErrorMessage } from '@urja/shared/scheduling';
import type {
  AdminAction,
  Appointment,
  Article,
  Broadcast,
  City,
  Clinic,
  Coupon,
  Customer,
  Doctor,
  DoctorAccount,
  DoctorReview,
  HealthTip,
  Offer,
  Order,
  Payout,
  Product,
  ProfileChangeRequest,
  Refund,
  SupportTicket,
} from '@urja/shared/types';
import type { AdminUser } from '@/services/auth';
import { seedAdmin, weekRange } from '@/services/seed';

const STORAGE_KEY = 'urja.admin.v1';

type Data = {
  doctors: Doctor[];
  accounts: DoctorAccount[];
  cities: City[];
  clinics: Clinic[];
  customers: Customer[];
  appointments: Appointment[];
  orders: Order[];
  products: Product[];
  coupons: Coupon[];
  offers: Offer[];
  tips: HealthTip[];
  articles: Article[];
  doctorReviews: DoctorReview[];
  changeRequests: ProfileChangeRequest[];
  tickets: SupportTicket[];
  refunds: Refund[];
  payouts: Payout[];
  broadcasts: Broadcast[];
  activity: AdminAction[];
};

type State = Data & { user: AdminUser | null; seeded: boolean };

const emptyData: Data = {
  doctors: [],
  accounts: [],
  cities: [],
  clinics: [],
  customers: [],
  appointments: [],
  orders: [],
  products: [],
  coupons: [],
  offers: [],
  tips: [],
  articles: [],
  doctorReviews: [],
  changeRequests: [],
  tickets: [],
  refunds: [],
  payouts: [],
  broadcasts: [],
  activity: [],
};
const empty: State = { ...emptyData, user: null, seeded: false };

export type Result = { ok: true } | { ok: false; error: string };
const OK: Result = { ok: true };
const fail = (error: string): Result => ({ ok: false, error });

const nowIso = () => new Date().toISOString();

/** Put an order's units back on the shelf (or take them off with sign -1). */
const restock = (products: Product[], o: Order, sign: 1 | -1 = 1) =>
  products.map((p) => {
    const line = o.items.find((it) => it.productId === p.id);
    if (!line || p.stock == null) return p;
    const stock = Math.max(0, p.stock + sign * line.qty);
    return { ...p, stock, inStock: stock > 0 };
  });

function useStoreValue() {
  const [state, setState] = useState<State>(empty);
  const [hydrated, setHydrated] = useState(false);
  const stateRef = useRef(state);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (!raw) return;
        const loaded: State = { ...empty, ...JSON.parse(raw) };
        stateRef.current = loaded;
        setState(loaded);
      })
      .catch(() => {})
      .finally(() => setHydrated(true));
  }, []);

  useEffect(() => {
    if (hydrated) AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state)).catch(() => {});
  }, [state, hydrated]);

  /** Apply synchronously to the ref too, so back-to-back actions (double clicks) see each other. */
  const commit = useCallback((fn: (s: State) => State) => {
    const next = fn(stateRef.current);
    stateRef.current = next;
    setState(next);
  }, []);

  /** Commit a change and record it in the activity log. */
  const act = useCallback(
    (action: string, target: string, fn: (s: State) => State) =>
      commit((s) => {
        const next = fn(s);
        if (next === s) return s;
        const entry: AdminAction = { id: newId('AC'), admin: s.user?.name ?? 'Admin', action, target, at: nowIso() };
        return { ...next, activity: [entry, ...next.activity] };
      }),
    [commit],
  );

  const get = () => stateRef.current;

  // ---------- session ----------
  const signIn = useCallback(
    (user: AdminUser) => commit((s) => (s.seeded ? { ...s, user } : { ...s, ...seedAdmin(), user, seeded: true })),
    [commit],
  );
  const signOut = useCallback(() => commit((s) => ({ ...s, user: null })), [commit]);
  /** Prototype only: regenerate demo data around today's date. */
  const resetDemo = useCallback(() => commit((s) => ({ ...s, ...seedAdmin() })), [commit]);

  // ---------- appointments ----------
  const cancelAppointment = useCallback(
    (id: string, reason: string): Result => {
      const a = get().appointments.find((x) => x.id === id);
      if (!a) return fail('Appointment not found.');
      if (a.status !== 'confirmed') return fail('Only confirmed appointments can be cancelled.');
      const refundable = a.paymentStatus === 'paid' && !paidAtClinic(a);
      act('Cancelled appointment', `${a.id} · ${a.patient.name}`, (s) => ({
        ...s,
        appointments: s.appointments.map((x) => (x.id === id ? { ...x, status: 'cancelled', cancelledBy: 'admin', cancelReason: reason } : x)),
        refunds: refundable
          ? [{ id: newId('RF'), refType: 'appointment', refId: a.id, amount: a.fee, method: a.paymentMethod, reason: `Cancelled by URJA: ${reason}`, status: 'pending', createdAt: nowIso() }, ...s.refunds]
          : s.refunds,
      }));
      return OK;
    },
    [act],
  );

  const rescheduleAppointment = useCallback(
    (id: string, to: { mode: Appointment['mode']; clinicId?: string; date: string; time: string }): Result => {
      const s = get();
      const a = s.appointments.find((x) => x.id === id);
      if (!a) return fail('Appointment not found.');
      if (a.status !== 'confirmed') return fail('Only confirmed appointments can be rescheduled.');
      const check = validateBooking({ appointments: s.appointments, doctorId: a.doctorId, date: to.date, time: to.time, patient: a.patient, ignoreAppointmentId: a.id });
      if (!check.ok) return fail(bookingErrorMessage[check.reason]);
      const cityId = to.clinicId ? s.clinics.find((c) => c.id === to.clinicId)?.cityId : undefined;
      act('Rescheduled appointment', `${a.id} · ${a.patient.name} → ${to.date} ${to.time}`, (st) => ({
        ...st,
        appointments: st.appointments.map((x) =>
          x.id === id ? { ...x, mode: to.mode, clinicId: to.clinicId, cityId, date: to.date, time: to.time, rescheduledFrom: { date: a.date, time: a.time } } : x,
        ),
      }));
      return OK;
    },
    [act],
  );

  // ---------- doctors ----------
  const addDoctor = useCallback(
    (doctor: Doctor, account: Omit<DoctorAccount, 'doctorId' | 'status' | 'verified' | 'joinedOn'>): Result => {
      const s = get();
      if (s.accounts.some((a) => a.phone === account.phone)) return fail('Another doctor already uses this mobile number.');
      if (s.accounts.some((a) => a.email === account.email)) return fail('Another doctor already uses this email.');
      act('Added doctor', doctor.name, (st) => ({
        ...st,
        doctors: [...st.doctors, doctor],
        accounts: [...st.accounts, { ...account, doctorId: doctor.id, status: 'invited', verified: false, joinedOn: toISODate(new Date()) }],
      }));
      return OK;
    },
    [act],
  );

  const updateDoctor = useCallback(
    (next: Doctor, account?: Partial<DoctorAccount>) =>
      act('Edited doctor profile', next.name, (s) => ({
        ...s,
        doctors: s.doctors.map((d) => (d.id === next.id ? next : d)),
        accounts: account ? s.accounts.map((a) => (a.doctorId === next.id ? { ...a, ...account } : a)) : s.accounts,
      })),
    [act],
  );

  const setDoctorStatus = useCallback(
    (doctorId: string, status: DoctorAccount['status']) => {
      const d = get().doctors.find((x) => x.id === doctorId);
      act(status === 'suspended' ? 'Suspended doctor' : 'Re-activated doctor', d?.name ?? doctorId, (s) => ({
        ...s,
        accounts: s.accounts.map((a) => (a.doctorId === doctorId ? { ...a, status } : a)),
      }));
    },
    [act],
  );

  const verifyDoctor = useCallback(
    (doctorId: string) => {
      const d = get().doctors.find((x) => x.id === doctorId);
      act('Verified doctor credentials', d?.name ?? doctorId, (s) => ({
        ...s,
        accounts: s.accounts.map((a) => (a.doctorId === doctorId ? { ...a, verified: true } : a)),
      }));
    },
    [act],
  );

  const resolveChangeRequest = useCallback(
    (id: string, approve: boolean, note?: string): Result => {
      const s = get();
      const r = s.changeRequests.find((x) => x.id === id);
      if (!r || r.status !== 'pending') return fail('This request was already handled.');
      const d = s.doctors.find((x) => x.id === r.doctorId);
      if (!d) return fail('Doctor not found.');
      let updated = d;
      if (approve) {
        if (r.field === 'fees') {
          if (!r.proposedFees) return fail('This request has no fee amounts. Ask the doctor to submit it again.');
          updated = { ...d, fees: { ...r.proposedFees } };
        } else updated = { ...d, [r.field]: r.to };
      }
      act(approve ? 'Approved profile change' : 'Rejected profile change', `${d.name}: ${r.field}`, (st) => ({
        ...st,
        doctors: st.doctors.map((x) => (x.id === d.id ? updated : x)),
        changeRequests: st.changeRequests.map((x) => (x.id === id ? { ...x, status: approve ? 'approved' : 'rejected', note } : x)),
      }));
      return OK;
    },
    [act],
  );

  // ---------- clinics & cities ----------
  const saveClinic = useCallback(
    (c: Clinic) => {
      const exists = get().clinics.some((x) => x.id === c.id);
      act(exists ? 'Edited clinic' : 'Added clinic', c.name, (s) => ({ ...s, clinics: exists ? s.clinics.map((x) => (x.id === c.id ? c : x)) : [...s.clinics, c] }));
    },
    [act],
  );
  const setClinicActive = useCallback(
    (id: string, active: boolean) => {
      const c = get().clinics.find((x) => x.id === id);
      act(active ? 'Re-opened clinic' : 'Closed clinic', c?.name ?? id, (s) => ({ ...s, clinics: s.clinics.map((x) => (x.id === id ? { ...x, active } : x)) }));
    },
    [act],
  );
  const addCity = useCallback(
    (name: string, state: string): Result => {
      const id = name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-');
      if (!id) return fail('Enter a city name.');
      if (get().cities.some((c) => c.id === id)) return fail('That city already exists.');
      act('Added city', name.trim(), (s) => ({ ...s, cities: [...s.cities, { id, name: name.trim(), state: state.trim() || 'Maharashtra' }] }));
      return OK;
    },
    [act],
  );

  // ---------- customers ----------
  const setCustomerStatus = useCallback(
    (id: string, blocked: boolean, reason?: string) => {
      const c = get().customers.find((x) => x.id === id);
      act(blocked ? 'Blocked customer' : 'Unblocked customer', c?.name ?? id, (s) => ({
        ...s,
        customers: s.customers.map((x) => (x.id === id ? { ...x, status: blocked ? 'blocked' : 'active', blockReason: blocked ? reason : undefined } : x)),
      }));
    },
    [act],
  );

  // ---------- orders ----------
  const advanceOrder = useCallback(
    (id: string, shipment?: { courier: string; awb: string }): Result => {
      const o = get().orders.find((x) => x.id === id);
      if (!o) return fail('Order not found.');
      const next = nextOrderStatus(o.status);
      if (!next) return fail('This order cannot move forward.');
      if (next === 'dispatched' && (!shipment?.courier.trim() || !shipment.awb.trim())) return fail('Enter the courier and tracking (AWB) number.');
      // Stock is taken off the shelf when the order is confirmed (packed), not when the customer orders.
      const products = get().products;
      if (next === 'confirmed') {
        const short = o.items.find((it) => (products.find((p) => p.id === it.productId)?.stock ?? 0) < it.qty);
        if (short) return fail(`Not enough stock of ${short.name}.`);
      }
      act(`Order → ${next.replace(/_/g, ' ')}`, o.id, (s) => ({
        ...s,
        products: next === 'confirmed' ? restock(s.products, o, -1) : s.products,
        orders: s.orders.map((x) =>
          x.id === id
            ? {
                ...x,
                status: next,
                timeline: [...x.timeline, { status: next, at: nowIso() }],
                ...(shipment ? { shipment: { courier: shipment.courier.trim(), awb: shipment.awb.trim() } } : {}),
                // Courier collects cash on delivery.
                ...(next === 'delivered' && x.paymentStatus === 'cod_pending' ? { paymentStatus: 'paid' as const } : {}),
              }
            : x,
        ),
      }));
      return OK;
    },
    [act],
  );

  const cancelOrder = useCallback(
    (id: string, reason: string): Result => {
      const o = get().orders.find((x) => x.id === id);
      if (!o) return fail('Order not found.');
      if (!canCancelOrder(o)) return fail('This order has already left the warehouse and cannot be cancelled.');
      const amount = refundDue(o);
      act('Cancelled order', `${o.id} · ${reason}`, (s) => ({
        ...s,
        orders: s.orders.map((x) => (x.id === id ? { ...x, status: 'cancelled', cancelReason: reason, timeline: [...x.timeline, { status: 'cancelled', at: nowIso() }] } : x)),
        // Only confirmed orders had their stock taken off the shelf.
        products: o.status === 'confirmed' ? restock(s.products, o) : s.products,
        refunds: amount
          ? [{ id: newId('RF'), refType: 'order', refId: o.id, amount, method: o.paymentMethod, reason: `Cancelled by URJA: ${reason}`, status: 'pending', createdAt: nowIso() }, ...s.refunds]
          : s.refunds,
      }));
      return OK;
    },
    [act],
  );

  const resolveReturn = useCallback(
    (id: string, approve: boolean, note?: string): Result => {
      const s0 = get();
      const o = s0.orders.find((x) => x.id === id);
      if (!o || o.status !== 'return_requested') return fail('There is no open return on this order.');
      if (approve && s0.refunds.some((r) => r.refId === id)) return fail('A refund already exists for this order.');
      act(approve ? 'Approved return' : 'Rejected return', `${o.id}${note ? ` · ${note}` : ''}`, (s) => ({
        ...s,
        orders: approve ? s.orders : s.orders.map((x) => (x.id === id ? { ...x, status: 'delivered', timeline: [...x.timeline, { status: 'delivered', at: nowIso() }] } : x)),
        products: approve ? restock(s.products, o) : s.products,
        refunds: approve
          ? [{ id: newId('RF'), refType: 'order', refId: o.id, amount: o.total, method: o.paymentMethod, reason: `Return: ${o.returnReason ?? 'approved'}`, status: 'pending', createdAt: nowIso() }, ...s.refunds]
          : s.refunds,
      }));
      return OK;
    },
    [act],
  );

  // ---------- refunds ----------
  const processRefund = useCallback(
    (id: string): Result => {
      const r = get().refunds.find((x) => x.id === id);
      if (!r || r.status !== 'pending') return fail('This refund was already processed.');
      act('Processed refund', `${r.refId} · ₹${r.amount}`, (s) => ({
        ...s,
        refunds: s.refunds.map((x) => (x.id === id ? { ...x, status: 'processed', processedAt: nowIso() } : x)),
        appointments: r.refType === 'appointment' ? s.appointments.map((a) => (a.id === r.refId ? { ...a, paymentStatus: 'refunded' } : a)) : s.appointments,
        orders:
          r.refType === 'order'
            ? s.orders.map((o) =>
                o.id === r.refId
                  ? { ...o, paymentStatus: 'refunded', ...(o.status === 'return_requested' ? { status: 'refunded' as const, timeline: [...o.timeline, { status: 'refunded' as const, at: nowIso() }] } : {}) }
                  : o,
              )
            : s.orders,
      }));
      return OK;
    },
    [act],
  );

  // ---------- payouts ----------
  /** Create scheduled payouts for last week's completed, URJA-collected visits. */
  const runPayouts = useCallback((): Result & { count?: number } => {
    const s = get();
    const { from, to } = weekRange(new Date(), 1);
    const due = s.doctors
      .filter((d) => !s.payouts.some((p) => p.doctorId === d.id && p.periodFrom === from))
      .map((d) => ({ d, ...payoutFor(s.appointments, d.id, from, to) }))
      .filter((x) => x.net > 0);
    if (!due.length) return fail('Payouts for last week have already been created.');
    act('Created weekly payouts', `${from} – ${to} · ${due.length} doctors`, (st) => ({
      ...st,
      payouts: [
        ...st.payouts,
        ...due.map((x) => ({ id: `PO-${to.replace(/-/g, '')}-${x.d.id}`, doctorId: x.d.id, periodFrom: from, periodTo: to, amount: x.net, status: 'scheduled' as const })),
      ],
    }));
    return { ok: true, count: due.length };
  }, [act]);

  const markPayoutPaid = useCallback(
    (id: string, reference: string): Result => {
      if (!reference.trim()) return fail('Enter the bank transfer reference (UTR).');
      const p = get().payouts.find((x) => x.id === id);
      if (!p || p.status === 'paid') return fail('This payout is already marked paid.');
      act('Marked payout paid', `${p.id} · ${reference.trim()}`, (s) => ({
        ...s,
        payouts: s.payouts.map((x) => (x.id === id ? { ...x, status: 'paid', reference: reference.trim(), paidOn: toISODate(new Date()) } : x)),
      }));
      return OK;
    },
    [act],
  );

  // ---------- catalogue ----------
  const saveProduct = useCallback(
    (p: Product) => {
      const exists = get().products.some((x) => x.id === p.id);
      const next = { ...p, inStock: (p.stock ?? 0) > 0 };
      act(exists ? 'Edited product' : 'Added product', p.name, (s) => ({ ...s, products: exists ? s.products.map((x) => (x.id === p.id ? next : x)) : [next, ...s.products] }));
    },
    [act],
  );
  const adjustStock = useCallback(
    (id: string, delta: number) => {
      const p = get().products.find((x) => x.id === id);
      if (!p) return;
      const stock = Math.max(0, (p.stock ?? 0) + delta);
      act('Updated stock', `${p.name}: ${p.stock ?? 0} → ${stock}`, (s) => ({ ...s, products: s.products.map((x) => (x.id === id ? { ...x, stock, inStock: stock > 0 } : x)) }));
    },
    [act],
  );
  const setProductListed = useCallback(
    (id: string, listed: boolean) => {
      const p = get().products.find((x) => x.id === id);
      act(listed ? 'Listed product' : 'Unlisted product', p?.name ?? id, (s) => ({ ...s, products: s.products.map((x) => (x.id === id ? { ...x, listed } : x)) }));
    },
    [act],
  );

  const saveCoupon = useCallback(
    (c: Coupon, originalCode?: string): Result => {
      const code = c.code.trim().toUpperCase();
      if (!/^[A-Z0-9]{4,16}$/.test(code)) return fail('Code must be 4–16 letters or numbers.');
      const s = get();
      if (code !== originalCode && s.coupons.some((x) => x.code === code)) return fail('A coupon with this code already exists.');
      if (c.value <= 0 || (c.type === 'percent' && c.value > 90)) return fail('Enter a valid discount.');
      const next = { ...c, code };
      act(originalCode ? 'Edited coupon' : 'Created coupon', code, (st) => ({
        ...st,
        coupons: originalCode ? st.coupons.map((x) => (x.code === originalCode ? next : x)) : [next, ...st.coupons],
      }));
      return OK;
    },
    [act],
  );
  const setCouponActive = useCallback(
    (code: string, active: boolean) => act(active ? 'Activated coupon' : 'Paused coupon', code, (s) => ({ ...s, coupons: s.coupons.map((x) => (x.code === code ? { ...x, active } : x)) })),
    [act],
  );

  const saveOffer = useCallback(
    (o: Offer) => {
      const exists = get().offers.some((x) => x.id === o.id);
      act(exists ? 'Edited banner' : 'Added banner', o.title, (s) => ({ ...s, offers: exists ? s.offers.map((x) => (x.id === o.id ? o : x)) : [...s.offers, o] }));
    },
    [act],
  );
  const deleteOffer = useCallback(
    (id: string) => {
      const o = get().offers.find((x) => x.id === id);
      act('Removed banner', o?.title ?? id, (s) => ({ ...s, offers: s.offers.filter((x) => x.id !== id) }));
    },
    [act],
  );
  const saveTip = useCallback(
    (t: HealthTip) => {
      const exists = get().tips.some((x) => x.id === t.id);
      act(exists ? 'Edited health tip' : 'Added health tip', t.title, (s) => ({ ...s, tips: exists ? s.tips.map((x) => (x.id === t.id ? t : x)) : [...s.tips, t] }));
    },
    [act],
  );
  const deleteTip = useCallback(
    (id: string) => {
      const t = get().tips.find((x) => x.id === id);
      act('Removed health tip', t?.title ?? id, (s) => ({ ...s, tips: s.tips.filter((x) => x.id !== id) }));
    },
    [act],
  );
  const saveArticle = useCallback(
    (a: Article) => {
      const exists = get().articles.some((x) => x.id === a.id);
      act(exists ? 'Edited article' : 'Published article', a.title, (s) => ({ ...s, articles: exists ? s.articles.map((x) => (x.id === a.id ? a : x)) : [...s.articles, a] }));
    },
    [act],
  );
  const deleteArticle = useCallback(
    (id: string) => {
      const a = get().articles.find((x) => x.id === id);
      act('Removed article', a?.title ?? id, (s) => ({ ...s, articles: s.articles.filter((x) => x.id !== id) }));
    },
    [act],
  );

  // ---------- reviews ----------
  const setDoctorReviewHidden = useCallback(
    (id: string, hidden: boolean) => {
      const r = get().doctorReviews.find((x) => x.id === id);
      act(hidden ? 'Hid doctor review' : 'Restored doctor review', `${r?.patientName ?? ''}: “${r?.comment.slice(0, 40) ?? id}”`, (s) => ({
        ...s,
        doctorReviews: s.doctorReviews.map((x) => (x.id === id ? { ...x, hidden } : x)),
      }));
    },
    [act],
  );
  const setProductReviewHidden = useCallback(
    (productId: string, reviewId: string, hidden: boolean) => {
      const p = get().products.find((x) => x.id === productId);
      act(hidden ? 'Hid product review' : 'Restored product review', p?.name ?? productId, (s) => ({
        ...s,
        products: s.products.map((x) => (x.id === productId ? { ...x, reviews: x.reviews.map((rv) => (rv.id === reviewId ? { ...rv, hidden } : rv)) } : x)),
      }));
    },
    [act],
  );

  // ---------- support ----------
  const replyTicket = useCallback(
    (id: string, text: string, status: SupportTicket['status']): Result => {
      const t = get().tickets.find((x) => x.id === id);
      if (!t) return fail('Ticket not found.');
      if (!text.trim() && status === t.status) return fail('Write a reply.');
      act(text.trim() ? 'Replied to ticket' : `Ticket → ${status}`, `${t.id} · ${t.subject}`, (s) => ({
        ...s,
        tickets: s.tickets.map((x) => (x.id === id ? { ...x, status, messages: text.trim() ? [...x.messages, { from: 'admin', text: text.trim(), at: nowIso() }] : x.messages } : x)),
      }));
      return OK;
    },
    [act],
  );

  // ---------- broadcast ----------
  const sendBroadcast = useCallback(
    (b: Omit<Broadcast, 'id' | 'sentAt' | 'recipients'>): Result & { recipients?: number } => {
      if (!b.title.trim() || !b.body.trim()) return fail('Enter a title and a message.');
      const s = get();
      const city = s.cities.find((c) => c.id === b.cityId)?.name;
      const recipients =
        b.audience === 'doctors'
          ? s.accounts.filter((a) => a.status === 'active').length
          : s.customers.filter((c) => c.status === 'active' && (b.audience === 'all_customers' || c.city === city)).length;
      if (!recipients) return fail('Nobody matches this audience.');
      act('Sent broadcast', b.title.trim(), (st) => ({
        ...st,
        broadcasts: [{ ...b, title: b.title.trim(), body: b.body.trim(), id: newId('BC'), sentAt: nowIso(), recipients }, ...st.broadcasts],
      }));
      return { ok: true, recipients };
    },
    [act],
  );

  const actions = {
    signIn,
    signOut,
    resetDemo,
    cancelAppointment,
    rescheduleAppointment,
    addDoctor,
    updateDoctor,
    setDoctorStatus,
    verifyDoctor,
    resolveChangeRequest,
    saveClinic,
    setClinicActive,
    addCity,
    setCustomerStatus,
    advanceOrder,
    cancelOrder,
    resolveReturn,
    processRefund,
    runPayouts,
    markPayoutPaid,
    saveProduct,
    adjustStock,
    setProductListed,
    saveCoupon,
    setCouponActive,
    saveOffer,
    deleteOffer,
    saveTip,
    deleteTip,
    saveArticle,
    deleteArticle,
    setDoctorReviewHidden,
    setProductReviewHidden,
    replyTicket,
    sendBroadcast,
  };

  return useMemo(() => ({ ...state, hydrated, signedIn: !!state.user, ...actions }), [state, hydrated]); // eslint-disable-line react-hooks/exhaustive-deps
}

/** Re-export so screens can check "can this still be changed" with the same rule as the apps. */
export { canModify };

type Store = ReturnType<typeof useStoreValue>;
const Ctx = createContext<Store | null>(null);

export function AdminStoreProvider({ children }: { children: React.ReactNode }) {
  const value = useStoreValue();
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAdmin() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAdmin must be used inside AdminStoreProvider');
  return v;
}
