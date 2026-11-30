/**
 * Demo data for the Admin Panel, generated around "today" so the dashboard always looks live.
 * Deterministic (seeded RNG): every reload of a fresh install shows the same platform.
 * In production all of this comes from the backend.
 */
import { articles, cities, clinics, coupons, doctors, healthTips, offers, products } from '@urja/shared/catalog';
import { toISODate } from '@urja/shared/format';
import { payoutFor } from '@urja/shared/payouts';
import { generateSlots, worksOn } from '@urja/shared/scheduling';
import type {
  AdminAction,
  Appointment,
  Broadcast,
  City,
  Clinic,
  ConsultMode,
  Coupon,
  Customer,
  Doctor,
  DoctorAccount,
  DoctorReview,
  Order,
  OrderStatus,
  Payout,
  Product,
  ProfileChangeRequest,
  Refund,
  SupportTicket,
} from '@urja/shared/types';

function rng(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PEOPLE: [string, number, 'male' | 'female', string][] = [
  ['Rahul Sharma', 34, 'male', 'pune'],
  ['Priya Joshi', 29, 'female', 'pune'],
  ['Amit Patil', 41, 'male', 'mumbai'],
  ['Sneha Kulkarni', 36, 'female', 'pune'],
  ['Vikas Deshmukh', 52, 'male', 'nashik'],
  ['Neha Gupta', 27, 'female', 'mumbai'],
  ['Suresh Iyer', 58, 'male', 'mumbai'],
  ['Kavita More', 45, 'female', 'pune'],
  ['Rohan Mehta', 31, 'male', 'mumbai'],
  ['Anita Pawar', 39, 'female', 'nagpur'],
  ['Manoj Shinde', 47, 'male', 'pune'],
  ['Deepa Nair', 33, 'female', 'mumbai'],
  ['Arjun Rao', 25, 'male', 'pune'],
  ['Lata Bhosale', 63, 'female', 'nashik'],
  ['Sanjay Kale', 49, 'male', 'nagpur'],
  ['Pooja Verma', 30, 'female', 'pune'],
  ['Imran Shaikh', 38, 'male', 'mumbai'],
  ['Meenal Gokhale', 42, 'female', 'pune'],
  ['Kiran Jadhav', 35, 'male', 'nashik'],
  ['Farah Khan', 28, 'female', 'mumbai'],
  ['Nitin Wagh', 55, 'male', 'nagpur'],
  ['Swati Apte', 31, 'female', 'pune'],
  ['Harish Menon', 44, 'male', 'mumbai'],
  ['Rutuja Pande', 26, 'female', 'pune'],
];

const CONCERNS = ['Low energy and stress', 'Follow-up', 'Irregular periods', 'Joint pain', 'Acidity after meals', 'Poor sleep', 'Hair fall', 'Panchakarma consultation', 'Bloating', 'Skin rashes'];

export const doctorAccountsSeed = (): DoctorAccount[] =>
  doctors.map((d, i) => ({
    doctorId: d.id,
    // Same numbers the Doctor Panel demo login accepts.
    phone: `98000000${String(i + 1).padStart(2, '0')}`,
    email: `${d.name.replace(/^Dr\.?\s*/, '').split(' ')[0].toLowerCase()}@urja.health`,
    status: 'active',
    registrationNo: `MCIM/${String(41200 + i * 317)}`,
    verified: true,
    joinedOn: `202${3 + (i % 3)}-0${(i % 8) + 1}-1${i}`,
    bank: { name: ['HDFC Bank', 'ICICI Bank', 'SBI', 'Axis Bank', 'Kotak Bank', 'Bank of Maharashtra'][i], accountLast4: String(4100 + i * 137).slice(-4), ifsc: ['HDFC0001234', 'ICIC0000456', 'SBIN0004567', 'UTIB0000789', 'KKBK0001122', 'MAHB0000345'][i] },
  }));

export type AdminSeed = {
  doctors: Doctor[];
  accounts: DoctorAccount[];
  cities: City[];
  clinics: Clinic[];
  customers: Customer[];
  appointments: Appointment[];
  orders: Order[];
  products: Product[];
  coupons: Coupon[];
  offers: typeof offers;
  tips: typeof healthTips;
  articles: typeof articles;
  doctorReviews: DoctorReview[];
  changeRequests: ProfileChangeRequest[];
  tickets: SupportTicket[];
  refunds: Refund[];
  payouts: Payout[];
  broadcasts: Broadcast[];
  activity: AdminAction[];
};

const day = (now: Date, offset: number) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset);
const isoAt = (now: Date, minsAgo: number) => new Date(now.getTime() - minsAgo * 60000).toISOString();

/** Monday–Sunday weeks; returns the [from, to] of the week `weeksAgo` before the current one. */
export function weekRange(now: Date, weeksAgo: number) {
  const mondayOffset = (now.getDay() + 6) % 7;
  const from = day(now, -mondayOffset - weeksAgo * 7);
  const to = new Date(from.getFullYear(), from.getMonth(), from.getDate() + 6);
  return { from: toISODate(from), to: toISODate(to) };
}

export function seedAdmin(now = new Date()): AdminSeed {
  const rand = rng(20261);
  const pick = <T,>(arr: readonly T[]) => arr[Math.floor(rand() * arr.length)];
  const nowMins = now.getHours() * 60 + now.getMinutes();

  const customers: Customer[] = PEOPLE.map(([name, , , city], i) => ({
    id: `CU-${1001 + i}`,
    name,
    phone: `9${String(820000000 + i * 1234567).slice(0, 9)}`,
    email: i % 3 === 0 ? undefined : `${name.split(' ')[0].toLowerCase()}.${name.split(' ')[1].toLowerCase()}@example.com`,
    city: cities.find((c) => c.id === city)?.name,
    joinedOn: toISODate(day(now, -(20 + i * 9))),
    status: i === 17 ? 'blocked' : 'active',
    ...(i === 17 ? { blockReason: 'Repeated no-shows and chargeback abuse' } : {}),
  }));
  const ageOf = (c: Customer) => PEOPLE[customers.indexOf(c)][1];
  const genderOf = (c: Customer) => PEOPLE[customers.indexOf(c)][2];

  // ---------- appointments: every doctor, 30 days back to 10 days ahead ----------
  const appointments: Appointment[] = [];
  let n = 1;
  for (const doctor of doctors) {
    const modes: { mode: ConsultMode; clinicId?: string }[] = [
      ...(doctor.onlineAvailable ? [{ mode: 'online' as const }] : []),
      ...(doctor.offlineAvailable ? doctor.schedules.map((s) => ({ mode: 'offline' as const, clinicId: s.clinicId })) : []),
    ];
    for (let offset = -30; offset <= 10; offset++) {
      const date = day(now, offset);
      const iso = toISODate(date);
      for (const m of modes) {
        if (!worksOn(doctor, m.mode, m.clinicId, date)) continue;
        const slots = generateSlots({ doctor, mode: m.mode, clinicId: m.clinicId, date: iso, appointments, now: new Date(0) });
        const density = offset > 3 ? 0.15 : 0.3;
        for (const s of slots) {
          if (rand() > density) continue;
          const [h, mm] = s.time.split(':').map(Number);
          const isPast = offset < 0 || (offset === 0 && h * 60 + mm + doctor.slotMinutes <= nowMins);
          const person = pick(customers.filter((c) => c.status === 'active'));
          if (appointments.some((a) => a.doctorId === doctor.id && a.date === iso && a.patient.id === person.id)) continue;
          const roll = rand();
          let status: Appointment['status'] = 'confirmed';
          if (isPast) status = roll < 0.07 ? 'cancelled' : roll < 0.12 ? 'no_show' : 'completed';
          else if (roll < 0.05) status = 'cancelled';
          const online = m.mode === 'online';
          const atClinic = !online && rand() < 0.6;
          const a: Appointment = {
            id: `APT-${String(n++).padStart(5, '0')}`,
            doctorId: doctor.id,
            mode: m.mode,
            clinicId: m.clinicId,
            cityId: m.clinicId ? clinics.find((c) => c.id === m.clinicId)?.cityId : undefined,
            date: iso,
            time: s.time,
            patient: { id: person.id, name: person.name, age: ageOf(person), gender: genderOf(person), relation: 'self', phone: person.phone },
            concern: pick(CONCERNS),
            fee: online ? doctor.fees.online : doctor.fees.offline,
            paymentMethod: online ? pick(['upi', 'gpay', 'phonepe', 'credit_card'] as const) : atClinic ? pick(['cash_at_clinic', 'upi_at_clinic'] as const) : 'upi',
            paymentStatus: atClinic ? (status === 'completed' ? 'paid' : 'pay_at_clinic') : 'paid',
            status,
            createdAt: new Date(date.getTime() - 3 * 86400000).toISOString(),
            ...(status === 'cancelled' ? { cancelledBy: 'patient' as const, cancelReason: pick(['Travelling', 'Feeling better', 'Work commitment']) } : {}),
          };
          appointments.push(a);
        }
      }
    }
  }

  // ---------- refunds for cancelled prepaid appointments ----------
  const refunds: Refund[] = [];
  let r = 1;
  for (const a of appointments) {
    if (a.status !== 'cancelled' || a.paymentMethod === 'cash_at_clinic' || a.paymentMethod === 'upi_at_clinic') continue;
    const old = a.date < toISODate(day(now, -4));
    refunds.push({
      id: `RF-${String(r++).padStart(4, '0')}`,
      refType: 'appointment',
      refId: a.id,
      amount: a.fee,
      method: a.paymentMethod,
      reason: `Cancelled by patient: ${a.cancelReason}`,
      status: old ? 'processed' : 'pending',
      createdAt: a.createdAt,
      ...(old ? { processedAt: new Date(new Date(a.createdAt).getTime() + 2 * 86400000).toISOString() } : {}),
    });
    if (old) a.paymentStatus = 'refunded';
  }

  // ---------- products with inventory ----------
  const stockFor: Record<string, number> = { p1: 142, p2: 88, p3: 9, p4: 64, p5: 120, p6: 0, p7: 37, p8: 12, p9: 21, p10: 45 };
  const prods: Product[] = products.map((p) => ({ ...structuredClone(p), stock: stockFor[p.id] ?? 50, inStock: (stockFor[p.id] ?? 50) > 0, listed: true }));
  // One review that needs moderating (contact details in a public review).
  prods[2].reviews = [...prods[2].reviews, { id: 'PR-flag', author: 'Anonymous', rating: 1, comment: 'Did nothing for me. Call me on 98XXXXXX12 for a cheaper supplier.', date: toISODate(day(now, -1)) }];

  // ---------- orders ----------
  const orders: Order[] = [];
  const flow: OrderStatus[] = ['placed', 'confirmed', 'dispatched', 'out_for_delivery', 'delivered'];
  for (let i = 0; i < 38; i++) {
    const c = pick(customers.filter((x) => x.status === 'active'));
    const daysAgo = i < 6 ? 0 : i < 10 ? 1 : Math.floor(2 + rand() * 26);
    const created = new Date(day(now, -daysAgo).getTime() + (9 + Math.floor(rand() * 10)) * 3600000);
    if (created > now) created.setTime(now.getTime() - (i + 1) * 17 * 60000);
    const lines = Array.from({ length: 1 + Math.floor(rand() * 3) }, () => pick(prods.filter((p) => p.id !== 'p6')));
    const items = [...new Map(lines.map((p) => [p.id, p])).values()].map((p) => ({ productId: p.id, name: p.name, qty: 1 + Math.floor(rand() * 2), price: p.price }));
    const subtotal = items.reduce((s, it) => s + it.price * it.qty, 0);
    const coupon = subtotal >= 499 && rand() < 0.3 ? 'URJA10' : undefined;
    const discount = coupon ? Math.min(200, Math.round(subtotal * 0.1)) : 0;
    const shipping = subtotal - discount >= 499 ? 0 : 49;
    const cod = rand() < 0.3;
    // Older orders are further along.
    let stage = daysAgo === 0 ? (i < 4 ? 0 : 1) : daysAgo === 1 ? 2 : daysAgo <= 3 ? 3 : 4;
    let status: OrderStatus = flow[stage];
    const timeline: Order['timeline'] = [];
    for (let k = 0; k <= stage; k++) timeline.push({ status: flow[k], at: new Date(created.getTime() + k * 20 * 3600000).toISOString() });
    let cancelReason: string | undefined;
    let returnReason: string | undefined;
    if (i === 12 || i === 25) {
      stage = 0;
      status = 'cancelled';
      timeline.splice(1);
      timeline.push({ status: 'cancelled', at: new Date(created.getTime() + 2 * 3600000).toISOString() });
      cancelReason = 'Ordered by mistake';
    } else if (i === 9 || i === 17) {
      status = 'return_requested';
      timeline.push({ status: 'return_requested', at: isoAt(now, 60 * (i === 9 ? 5 : 30)) });
      returnReason = i === 9 ? 'Seal was broken on delivery' : 'Received wrong size';
    }
    const delivered = status === 'delivered' || status === 'return_requested';
    const o: Order = {
      id: `ORD-${String(52010 + i)}`,
      items,
      subtotal,
      discount,
      shipping,
      total: subtotal - discount + shipping,
      couponCode: coupon,
      address: { id: 'a', label: 'Home', name: c.name, phone: c.phone, line1: `${10 + i}, ${pick(['Lane 4', 'Sector 7', 'MG Road', 'Station Road'])}`, city: c.city ?? 'Pune', state: 'Maharashtra', pincode: `4${11000 + i * 37}`.slice(0, 6) },
      paymentMethod: cod ? 'cod' : pick(['upi', 'gpay', 'credit_card', 'netbanking'] as const),
      paymentStatus: cod ? (delivered ? 'paid' : 'cod_pending') : 'paid',
      status,
      timeline,
      createdAt: created.toISOString(),
      customerId: c.id,
      ...(stage >= 2 && status !== 'cancelled' ? { shipment: { courier: pick(['Delhivery', 'Blue Dart', 'India Post']), awb: `AWB${String(7700100 + i * 913)}` } } : {}),
      ...(cancelReason ? { cancelReason } : {}),
      ...(returnReason ? { returnReason } : {}),
    };
    if (status === 'cancelled' && o.paymentStatus === 'paid') {
      const done = daysAgo > 4;
      refunds.push({ id: `RF-${String(r++).padStart(4, '0')}`, refType: 'order', refId: o.id, amount: o.total, method: o.paymentMethod, reason: cancelReason!, status: done ? 'processed' : 'pending', createdAt: timeline[timeline.length - 1].at, ...(done ? { processedAt: isoAt(now, 60 * 24 * (daysAgo - 3)) } : {}) });
      if (done) o.paymentStatus = 'refunded';
    }
    orders.push(o);
  }
  orders.sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  // ---------- doctor reviews (one needs moderation) ----------
  const REVIEWS = [
    'Very patient and explained everything clearly.',
    'The diet plan made a real difference within a month.',
    'Clinic was on time and the doctor listened carefully.',
    'Online consult was smooth, medicines were delivered in 2 days.',
    'Helpful, but the waiting time at the clinic was long.',
  ];
  const doctorReviews: DoctorReview[] = doctors.flatMap((d, di) =>
    REVIEWS.slice(0, 3 + (di % 3)).map((comment, i) => ({
      id: `DR-${d.id}-${i + 1}`,
      doctorId: d.id,
      patientName: `${customers[(di * 5 + i * 3) % customers.length].name.split(' ')[0]} ${customers[(di * 5 + i * 3) % customers.length].name.split(' ')[1][0]}.`,
      rating: i === 4 ? 3 : i % 2 ? 4 : 5,
      comment,
      date: toISODate(day(now, -(i * 5 + di + 1))),
    })),
  );
  doctorReviews.unshift({ id: 'DR-flag', doctorId: 'd2', patientName: 'Guest', rating: 1, comment: 'Total fraud!!! These people are cheats, avoid. WhatsApp me at 97XXXXXX40 for proof.', date: toISODate(day(now, 0)) });

  // ---------- pending profile changes from doctors ----------
  const changeRequests: ProfileChangeRequest[] = [
    { id: 'CR-1', doctorId: 'd1', field: 'fees', from: 'Online ₹500 · Clinic ₹600', to: 'Online ₹600 · Clinic ₹700', proposedFees: { online: 600, offline: 700 }, status: 'pending', at: isoAt(now, 60 * 20) },
    { id: 'CR-2', doctorId: 'd4', field: 'qualification', from: doctors[3].qualification, to: `${doctors[3].qualification}, PhD (Ayurveda)`, status: 'pending', at: isoAt(now, 60 * 50) },
    { id: 'CR-3', doctorId: 'd6', field: 'specialization', from: 'Skin & Hair', to: doctors[5].specialization, status: 'approved', at: isoAt(now, 60 * 24 * 9) },
  ];

  // ---------- payouts: last 3 completed weeks paid, last week not yet run ----------
  const payouts: Payout[] = [];
  for (let w = 4; w >= 2; w--) {
    const { from, to } = weekRange(now, w);
    for (const d of doctors) {
      const { net } = payoutFor(appointments, d.id, from, to);
      if (!net) continue;
      payouts.push({ id: `PO-${to.replace(/-/g, '')}-${d.id}`, doctorId: d.id, periodFrom: from, periodTo: to, amount: net, status: 'paid', reference: `UTR${to.replace(/-/g, '')}${d.id.toUpperCase()}`, paidOn: toISODate(day(now, -(w - 1) * 7 + 2)) });
    }
  }

  // ---------- support ----------
  const cancelledOrder = orders.find((o) => o.status === 'cancelled');
  const returnOrder = orders.find((o) => o.status === 'return_requested');
  const tickets: SupportTicket[] = [
    {
      id: 'TK-3101',
      from: { kind: 'customer', id: customers[1].id, name: customers[1].name },
      subject: 'Refund not received yet',
      category: 'payment',
      refId: cancelledOrder?.id,
      status: 'open',
      priority: 'high',
      messages: [{ from: 'user', text: 'I cancelled my order 3 days ago but the refund has not come to my UPI account.', at: isoAt(now, 95) }],
      createdAt: isoAt(now, 95),
    },
    {
      id: 'TK-3102',
      from: { kind: 'customer', id: customers[5].id, name: customers[5].name },
      subject: 'Could not join online consultation',
      category: 'appointment',
      status: 'open',
      priority: 'normal',
      messages: [{ from: 'user', text: 'The video kept loading and the doctor could not see me. Can I get another slot free?', at: isoAt(now, 240) }],
      createdAt: isoAt(now, 240),
    },
    {
      id: 'TK-3103',
      from: { kind: 'doctor', id: 'd5', name: doctors[4].name },
      subject: 'Payout amount looks lower',
      category: 'payment',
      status: 'waiting',
      priority: 'normal',
      messages: [
        { from: 'user', text: 'My payout for last week seems lower than my consultations.', at: isoAt(now, 60 * 26) },
        { from: 'admin', text: 'Clinic visits paid in cash are collected by you directly, so they are not part of the payout. Can you share which bookings you think are missing?', at: isoAt(now, 60 * 24) },
      ],
      createdAt: isoAt(now, 60 * 26),
    },
    {
      id: 'TK-3104',
      from: { kind: 'customer', id: customers[8].id, name: customers[8].name },
      subject: 'Return pickup',
      category: 'order',
      refId: returnOrder?.id,
      status: 'open',
      priority: 'normal',
      messages: [{ from: 'user', text: 'When will the courier pick up the return?', at: isoAt(now, 60 * 4) }],
      createdAt: isoAt(now, 60 * 4),
    },
    {
      id: 'TK-3090',
      from: { kind: 'customer', id: customers[3].id, name: customers[3].name },
      subject: 'Change phone number on account',
      category: 'account',
      status: 'resolved',
      priority: 'normal',
      messages: [
        { from: 'user', text: 'I have a new number, please update it.', at: isoAt(now, 60 * 24 * 6) },
        { from: 'admin', text: 'For security, please update it from Profile → Edit profile; it will ask for an OTP on the new number.', at: isoAt(now, 60 * 24 * 6 - 40) },
      ],
      createdAt: isoAt(now, 60 * 24 * 6),
    },
  ];

  const broadcasts: Broadcast[] = [
    { id: 'BC-1', audience: 'all_customers', title: 'Festival Wellness Sale', body: 'Up to 25% off on wellness products with DIWALI25.', sentAt: isoAt(now, 60 * 24 * 12), recipients: customers.length - 1 },
    { id: 'BC-2', audience: 'city', cityId: 'nagpur', title: 'Now open in Nagpur', body: 'Book a visit at URJA Clinic, Dharampeth.', sentAt: isoAt(now, 60 * 24 * 25), recipients: 3 },
  ];

  const activity: AdminAction[] = [
    { id: 'AC-3', admin: 'Operations Admin', action: 'Approved profile change', target: `${doctors[5].name}: specialization`, at: isoAt(now, 60 * 24 * 9) },
    { id: 'AC-2', admin: 'Operations Admin', action: 'Blocked customer', target: customers[17].name, at: isoAt(now, 60 * 24 * 11) },
    { id: 'AC-1', admin: 'Operations Admin', action: 'Sent broadcast', target: 'Festival Wellness Sale', at: isoAt(now, 60 * 24 * 12) },
  ];

  return {
    doctors: structuredClone(doctors),
    accounts: doctorAccountsSeed(),
    cities: structuredClone(cities),
    clinics: clinics.map((c) => ({ ...c, active: true })),
    customers,
    appointments,
    orders,
    products: prods,
    coupons: coupons.map((c, i) => ({ ...c, active: c.code !== 'DIWALI25', usedCount: [214, 96, 388][i] ?? 0, ...(c.code === 'DIWALI25' ? { validTill: toISODate(day(now, -18)) } : {}), ...(c.code === 'WELCOME100' ? { firstOrderOnly: true } : {}) })),
    offers: structuredClone(offers),
    tips: structuredClone(healthTips),
    articles: structuredClone(articles),
    doctorReviews,
    changeRequests,
    tickets,
    refunds,
    payouts,
    broadcasts,
    activity,
  };
}
