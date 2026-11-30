/**
 * Global client state for the prototype, persisted to AsyncStorage.
 * Screens only talk to this hook, so swapping to a real API means changing the action bodies here.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

import { coupons, products } from '@/data/catalog';
import { bookingErrorMessage, validateBooking } from '@/services/scheduling';
import { isOfflineMethod } from '@/services/payments';
import type {
  Address,
  Appointment,
  AppNotification,
  CartItem,
  Coupon,
  LanguageCode,
  MedicalRecord,
  Order,
  Patient,
  PaymentMethodId,
  Transaction,
  User,
} from '@/types';
import { newId, toISODate } from '@/utils/format';

const STORAGE_KEY = 'urja.state.v1';
export const FREE_SHIPPING_ABOVE = 499;
export const SHIPPING_FEE = 49;

type Session = { kind: 'user'; user: User } | { kind: 'guest' } | null;

interface PersistedState {
  language: LanguageCode;
  session: Session;
  cart: CartItem[];
  wishlist: string[];
  appointments: Appointment[];
  orders: Order[];
  transactions: Transaction[];
  addresses: Address[];
  family: Patient[];
  records: MedicalRecord[];
  notifications: AppNotification[];
  loyaltyPoints: number;
  consents: { marketing: boolean; whatsapp: boolean; dataSharing: boolean };
}

const initialState: PersistedState = {
  language: 'en',
  session: null,
  cart: [],
  wishlist: [],
  appointments: [],
  orders: [],
  transactions: [],
  addresses: [],
  family: [],
  records: [],
  notifications: [],
  loyaltyPoints: 0,
  consents: { marketing: false, whatsapp: true, dataSharing: false },
};

/** Demo history so records / prescriptions screens are not empty after first login. */
function seedForNewUser(user: User): Partial<PersistedState> {
  const past = new Date();
  past.setDate(past.getDate() - 12);
  const date = toISODate(past);
  const self: Patient = { id: 'self', name: user.name || 'Self', age: 32, gender: user.gender ?? 'other', relation: 'self', phone: user.phone };
  return {
    family: [self],
    appointments: [
      {
        id: 'APT-DEMO1', doctorId: 'd2', mode: 'offline', cityId: 'pune', clinicId: 'c-pune-kothrud', date, time: '10:30',
        patient: self, concern: 'Lower back pain', fee: 800, paymentMethod: 'upi', paymentStatus: 'paid', status: 'completed',
        createdAt: past.toISOString(),
      },
    ],
    records: [
      {
        id: 'REC-DEMO1', type: 'prescription', title: 'Prescription — Lower back pain', doctorName: 'Dr. Rajesh Kulkarni', date,
        notes: 'Avoid cold foods. Warm sesame oil massage daily. Follow up in 3 weeks.',
        medicines: [
          { name: 'Yograj Guggulu', dosage: '2 tabs twice daily after food', duration: '21 days' },
          { name: 'Mahanarayan Oil', dosage: 'Local application at night', duration: '21 days' },
        ],
      },
      { id: 'REC-DEMO2', type: 'consultation', title: 'Consultation summary', doctorName: 'Dr. Rajesh Kulkarni', date, notes: 'Vata imbalance; lumbar stiffness. Panchakarma (Kati Basti) suggested.' },
    ],
    notifications: [
      { id: 'N-WELCOME', type: 'offer', title: 'Welcome to URJA 🌿', body: 'Use WELCOME100 for ₹100 off your first order.', at: new Date().toISOString(), read: false },
    ],
    loyaltyPoints: 50,
  };
}

export interface BookingDraft {
  doctorId: string;
  mode: Appointment['mode'];
  cityId?: string;
  clinicId?: string;
  date: string;
  time: string;
  patient: Patient;
  concern?: string;
  fee: number;
}

export function priceCart(cart: CartItem[], coupon?: Coupon) {
  const lines = cart
    .map((c) => ({ ...c, product: products.find((p) => p.id === c.productId) }))
    .filter((l): l is CartItem & { product: (typeof products)[number] } => !!l.product);
  const subtotal = lines.reduce((s, l) => s + l.product.price * l.qty, 0);
  const mrpTotal = lines.reduce((s, l) => s + l.product.mrp * l.qty, 0);
  let discount = 0;
  if (coupon && subtotal >= coupon.minOrder) {
    discount = coupon.type === 'flat' ? coupon.value : Math.round((subtotal * coupon.value) / 100);
    if (coupon.maxDiscount) discount = Math.min(discount, coupon.maxDiscount);
  }
  const shipping = subtotal === 0 || subtotal >= FREE_SHIPPING_ABOVE ? 0 : SHIPPING_FEE;
  return { lines, subtotal, mrpTotal, discount, shipping, total: Math.max(0, subtotal - discount + shipping) };
}

export function findCoupon(code: string, subtotal: number): { coupon?: Coupon; error?: string } {
  const coupon = coupons.find((c) => c.code === code.trim().toUpperCase());
  if (!coupon) return { error: 'Invalid coupon code' };
  if (subtotal < coupon.minOrder) return { error: `Add items worth ₹${coupon.minOrder - subtotal} more to use this coupon` };
  return { coupon };
}

function useStoreValue() {
  const [state, setState] = useState<PersistedState>(initialState);
  const [hydrated, setHydrated] = useState(false);
  const bookingLock = useRef(false);
  /** Latest appointments, updated synchronously on booking so rapid repeat taps see the new booking. */
  const apptsRef = useRef<Appointment[]>(state.appointments);
  useEffect(() => {
    apptsRef.current = state.appointments;
  }, [state.appointments]);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => raw && setState({ ...initialState, ...JSON.parse(raw) }))
      .catch(() => {})
      .finally(() => setHydrated(true));
  }, []);

  useEffect(() => {
    if (hydrated) AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state)).catch(() => {});
  }, [state, hydrated]);

  const patch = useCallback((p: Partial<PersistedState> | ((s: PersistedState) => Partial<PersistedState>)) => {
    setState((s) => ({ ...s, ...(typeof p === 'function' ? p(s) : p) }));
  }, []);

  const notify = useCallback(
    (n: Omit<AppNotification, 'id' | 'at' | 'read'>) =>
      patch((s) => ({ notifications: [{ ...n, id: newId('N'), at: new Date().toISOString(), read: false }, ...s.notifications] })),
    [patch],
  );

  // ---------- auth ----------
  const signIn = useCallback(
    (user: User) =>
      patch((s) => {
        const isFirst = s.appointments.length === 0 && s.records.length === 0;
        return { session: { kind: 'user', user }, ...(isFirst ? seedForNewUser(user) : {}) };
      }),
    [patch],
  );
  const continueAsGuest = useCallback(() => patch({ session: { kind: 'guest' } }), [patch]);
  const signOut = useCallback(() => patch({ session: null }), [patch]);
  const deleteAccount = useCallback(() => setState({ ...initialState, language: state.language }), [state.language]);
  const updateUser = useCallback(
    (u: Partial<User>) =>
      patch((s) => (s.session?.kind === 'user' ? { session: { kind: 'user', user: { ...s.session.user, ...u } } } : {})),
    [patch],
  );

  // ---------- cart / wishlist ----------
  const addToCart = useCallback(
    (productId: string, qty = 1) =>
      patch((s) => {
        const existing = s.cart.find((c) => c.productId === productId);
        return {
          cart: existing
            ? s.cart.map((c) => (c.productId === productId ? { ...c, qty: Math.min(10, c.qty + qty) } : c))
            : [...s.cart, { productId, qty }],
        };
      }),
    [patch],
  );
  const setQty = useCallback(
    (productId: string, qty: number) =>
      patch((s) => ({
        cart: qty <= 0 ? s.cart.filter((c) => c.productId !== productId) : s.cart.map((c) => (c.productId === productId ? { ...c, qty: Math.min(10, qty) } : c)),
      })),
    [patch],
  );
  const toggleWishlist = useCallback(
    (productId: string) =>
      patch((s) => ({ wishlist: s.wishlist.includes(productId) ? s.wishlist.filter((w) => w !== productId) : [...s.wishlist, productId] })),
    [patch],
  );

  // ---------- appointments ----------
  /**
   * Commits a booking after re-running duplicate checks against the latest state.
   * A ref lock blocks double-taps from creating two bookings.
   */
  const bookAppointment = useCallback(
    (draft: BookingDraft, payment: { method: PaymentMethodId; txnId?: string }): { ok: true; appointment: Appointment } | { ok: false; error: string } => {
      if (bookingLock.current) return { ok: false, error: 'Booking already in progress' };
      bookingLock.current = true;
      try {
        const check = validateBooking({ appointments: apptsRef.current, ...draft });
        if (!check.ok) return { ok: false, error: bookingErrorMessage[check.reason] };
        const offline = isOfflineMethod(payment.method);
        const appointment: Appointment = {
          id: newId('APT'),
          ...draft,
          paymentMethod: payment.method,
          paymentStatus: offline ? 'pay_at_clinic' : 'paid',
          status: 'confirmed',
          createdAt: new Date().toISOString(),
        };
        apptsRef.current = [appointment, ...apptsRef.current];
        patch((s) => ({
          appointments: [appointment, ...s.appointments.filter((a) => a.id !== appointment.id)],
          transactions: offline
            ? s.transactions
            : [{ id: payment.txnId ?? newId('TXN'), refType: 'appointment', refId: appointment.id, amount: draft.fee, method: payment.method, status: 'success', at: appointment.createdAt }, ...s.transactions],
        }));
        notify({ type: 'appointment', title: 'Appointment confirmed', body: `Your appointment on ${draft.date} at ${draft.time} is confirmed.` });
        return { ok: true, appointment };
      } finally {
        bookingLock.current = false;
      }
    },
    [patch, notify],
  );

  const cancelAppointment = useCallback(
    (id: string) =>
      patch((s) => {
        const a = s.appointments.find((x) => x.id === id);
        if (!a) return {};
        const refund = a.paymentStatus === 'paid';
        return {
          appointments: s.appointments.map((x) => (x.id === id ? { ...x, status: 'cancelled', paymentStatus: refund ? 'refunded' : x.paymentStatus } : x)),
          transactions: refund
            ? [{ id: newId('RFD'), refType: 'appointment', refId: id, amount: a.fee, method: a.paymentMethod, status: 'refunded', at: new Date().toISOString() }, ...s.transactions]
            : s.transactions,
          notifications: [
            { id: newId('N'), type: 'appointment', title: 'Appointment cancelled', body: refund ? `Refund of ₹${a.fee} initiated to your original payment method (5–7 days).` : 'Your appointment has been cancelled.', at: new Date().toISOString(), read: false },
            ...s.notifications,
          ],
        };
      }),
    [patch],
  );

  const rescheduleAppointment = useCallback(
    (id: string, date: string, time: string): { ok: true } | { ok: false; error: string } => {
      const a = state.appointments.find((x) => x.id === id);
      if (!a) return { ok: false, error: 'Appointment not found' };
      const check = validateBooking({ appointments: state.appointments, doctorId: a.doctorId, date, time, patient: a.patient, ignoreAppointmentId: id });
      if (!check.ok) return { ok: false, error: bookingErrorMessage[check.reason] };
      patch((s) => ({
        appointments: s.appointments.map((x) => (x.id === id ? { ...x, date, time, rescheduledFrom: { date: x.date, time: x.time } } : x)),
      }));
      notify({ type: 'appointment', title: 'Appointment rescheduled', body: `New time: ${date} at ${time}.` });
      return { ok: true };
    },
    [state.appointments, patch, notify],
  );

  // ---------- orders ----------
  const placeOrder = useCallback(
    (input: { address: Address; coupon?: Coupon; method: PaymentMethodId; txnId?: string; items?: CartItem[] }) => {
      const items = input.items ?? state.cart;
      const priced = priceCart(items, input.coupon);
      const now = new Date().toISOString();
      const cod = input.method === 'cod';
      const order: Order = {
        id: newId('ORD'),
        items: priced.lines.map((l) => ({ productId: l.productId, name: l.product.name, qty: l.qty, price: l.product.price })),
        subtotal: priced.subtotal,
        discount: priced.discount,
        shipping: priced.shipping,
        total: priced.total,
        couponCode: input.coupon?.code,
        address: input.address,
        paymentMethod: input.method,
        paymentStatus: cod ? 'cod_pending' : 'paid',
        status: 'placed',
        timeline: [{ status: 'placed', at: now }],
        createdAt: now,
      };
      patch((s) => ({
        orders: [order, ...s.orders],
        cart: input.items ? s.cart : [],
        loyaltyPoints: s.loyaltyPoints + Math.floor(priced.total / 100),
        transactions: cod
          ? s.transactions
          : [{ id: input.txnId ?? newId('TXN'), refType: 'order', refId: order.id, amount: order.total, method: input.method, status: 'success', at: now }, ...s.transactions],
      }));
      notify({ type: 'order', title: 'Order placed', body: `Order ${order.id} for ₹${order.total} has been placed.` });
      return order;
    },
    [state.cart, patch, notify],
  );

  const recordFailedPayment = useCallback(
    (refType: Transaction['refType'], amount: number, method: PaymentMethodId) =>
      patch((s) => ({
        transactions: [{ id: newId('TXN'), refType, refId: '-', amount, method, status: 'failed', at: new Date().toISOString() }, ...s.transactions],
      })),
    [patch],
  );

  const updateOrderStatus = useCallback(
    (id: string, status: Order['status']) =>
      patch((s) => {
        const o = s.orders.find((x) => x.id === id);
        if (!o) return {};
        const refund = (status === 'cancelled' || status === 'refunded') && o.paymentStatus === 'paid';
        return {
          orders: s.orders.map((x) =>
            x.id === id
              ? { ...x, status, paymentStatus: refund ? 'refunded' : x.paymentStatus, timeline: [...x.timeline, { status, at: new Date().toISOString() }] }
              : x,
          ),
          transactions: refund
            ? [{ id: newId('RFD'), refType: 'order', refId: id, amount: o.total, method: o.paymentMethod, status: 'refunded', at: new Date().toISOString() }, ...s.transactions]
            : s.transactions,
        };
      }),
    [patch],
  );

  // ---------- profile collections ----------
  const saveAddress = useCallback(
    (a: Omit<Address, 'id'> & { id?: string }) => {
      const id = a.id ?? newId('ADR');
      patch((s) => ({ addresses: [...s.addresses.filter((x) => x.id !== id), { ...a, id }] }));
      return id;
    },
    [patch],
  );
  const removeAddress = useCallback((id: string) => patch((s) => ({ addresses: s.addresses.filter((x) => x.id !== id) })), [patch]);
  const saveFamilyMember = useCallback(
    (p: Omit<Patient, 'id'> & { id?: string }) => {
      const id = p.id ?? newId('FAM');
      patch((s) => ({ family: [...s.family.filter((x) => x.id !== id), { ...p, id }] }));
      return id;
    },
    [patch],
  );
  const removeFamilyMember = useCallback((id: string) => patch((s) => ({ family: s.family.filter((x) => x.id !== id) })), [patch]);
  const addRecord = useCallback((r: Omit<MedicalRecord, 'id'>) => patch((s) => ({ records: [{ ...r, id: newId('REC') }, ...s.records] })), [patch]);
  const markNotificationsRead = useCallback(() => patch((s) => ({ notifications: s.notifications.map((n) => ({ ...n, read: true })) })), [patch]);
  const setLanguage = useCallback((language: LanguageCode) => patch({ language }), [patch]);
  const setConsents = useCallback((c: Partial<PersistedState['consents']>) => patch((s) => ({ consents: { ...s.consents, ...c } })), [patch]);

  const user = state.session?.kind === 'user' ? state.session.user : null;

  return useMemo(
    () => ({
      ...state,
      hydrated,
      user,
      isGuest: state.session?.kind === 'guest',
      cartCount: state.cart.reduce((s, c) => s + c.qty, 0),
      unreadCount: state.notifications.filter((n) => !n.read).length,
      signIn, continueAsGuest, signOut, deleteAccount, updateUser,
      addToCart, setQty, toggleWishlist,
      bookAppointment, cancelAppointment, rescheduleAppointment,
      placeOrder, recordFailedPayment, updateOrderStatus,
      saveAddress, removeAddress, saveFamilyMember, removeFamilyMember, addRecord,
      notify, markNotificationsRead, setLanguage, setConsents,
    }),
    [state, hydrated, user, signIn, continueAsGuest, signOut, deleteAccount, updateUser, addToCart, setQty, toggleWishlist, bookAppointment, cancelAppointment, rescheduleAppointment, placeOrder, recordFailedPayment, updateOrderStatus, saveAddress, removeAddress, saveFamilyMember, removeFamilyMember, addRecord, notify, markNotificationsRead, setLanguage, setConsents],
  );
}

type Store = ReturnType<typeof useStoreValue>;
const StoreContext = createContext<Store | null>(null);

export function AppStoreProvider({ children }: { children: React.ReactNode }) {
  const value = useStoreValue();
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useApp() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useApp must be used inside AppStoreProvider');
  return ctx;
}
