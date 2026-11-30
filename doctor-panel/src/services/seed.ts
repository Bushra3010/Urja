/**
 * Demo data for one doctor, generated relative to "today" so the dashboard always looks live.
 * Deterministic (seeded RNG) so the same doctor always gets the same patients and history.
 * In production all of this comes from the backend, scoped to the signed-in doctor.
 */
import { clinics, products } from '@urja/shared/catalog';
import { fromISODate, toISODate } from '@urja/shared/format';
import { generateSlots, worksOn } from '@urja/shared/scheduling';
import type {
  AppNotification,
  Appointment,
  ConsultMode,
  Doctor,
  DoctorReview,
  PatientProfile,
  Payout,
  Prescription,
  PrescriptionMedicine,
  PrescriptionTemplate,
  SharedReport,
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

const PEOPLE: Omit<PatientProfile, 'id'>[] = [
  { name: 'Rahul Sharma', age: 34, gender: 'male', phone: '9822011223', city: 'Pune', allergies: [], conditions: ['Stress', 'Low stamina'], prakriti: ['vata', 'pitta'] },
  { name: 'Priya Joshi', age: 29, gender: 'female', phone: '9823344556', city: 'Pune', allergies: ['Sulfa drugs'], conditions: ['PCOS'], prakriti: ['kapha'] },
  { name: 'Amit Patil', age: 41, gender: 'male', phone: '9850012345', city: 'Mumbai', allergies: [], conditions: ['Type 2 diabetes'], prakriti: ['kapha', 'pitta'] },
  { name: 'Sneha Kulkarni', age: 36, gender: 'female', phone: '9860023456', city: 'Pune', allergies: ['Peanuts'], conditions: ['Hypothyroidism'], prakriti: ['vata'] },
  { name: 'Vikas Deshmukh', age: 52, gender: 'male', phone: '9890034567', city: 'Nashik', allergies: [], conditions: ['Knee osteoarthritis', 'Hypertension'], prakriti: ['vata'] },
  { name: 'Neha Gupta', age: 27, gender: 'female', phone: '9970045678', city: 'Mumbai', allergies: [], conditions: ['Acne', 'Irregular cycles'], prakriti: ['pitta'] },
  { name: 'Suresh Iyer', age: 58, gender: 'male', phone: '9920056789', city: 'Mumbai', allergies: ['Penicillin'], conditions: ['Acidity', 'Insomnia'], prakriti: ['pitta', 'vata'] },
  { name: 'Kavita More', age: 45, gender: 'female', phone: '9881067890', city: 'Pune', allergies: [], conditions: ['Menopause symptoms'], prakriti: ['vata', 'pitta'] },
  { name: 'Rohan Mehta', age: 31, gender: 'male', phone: '9819078901', city: 'Mumbai', allergies: [], conditions: ['Hair fall'], prakriti: ['pitta'] },
  { name: 'Anita Pawar', age: 39, gender: 'female', phone: '9767089012', city: 'Nagpur', allergies: ['Lactose'], conditions: ['IBS'], prakriti: ['vata'] },
  { name: 'Manoj Shinde', age: 47, gender: 'male', phone: '9765090123', city: 'Pune', allergies: [], conditions: ['Obesity', 'Fatty liver'], prakriti: ['kapha'] },
  { name: 'Deepa Nair', age: 33, gender: 'female', phone: '9930101234', city: 'Mumbai', allergies: [], conditions: ['Infertility evaluation'], prakriti: ['vata', 'kapha'] },
  { name: 'Arjun Rao', age: 25, gender: 'male', phone: '9945112345', city: 'Pune', allergies: [], conditions: ['Performance anxiety'], prakriti: ['vata'] },
  { name: 'Lata Bhosale', age: 63, gender: 'female', phone: '9422123456', city: 'Nashik', allergies: ['Aspirin'], conditions: ['Arthritis', 'Constipation'], prakriti: ['vata'] },
  { name: 'Sanjay Kale', age: 49, gender: 'male', phone: '9423134567', city: 'Nagpur', allergies: [], conditions: ['Psoriasis'], prakriti: ['pitta', 'kapha'] },
  { name: 'Pooja Verma', age: 30, gender: 'female', phone: '9545145678', city: 'Pune', allergies: [], conditions: ['Migraine'], prakriti: ['pitta'] },
];

const CONCERNS = [
  'Low energy and stress for 3 months',
  'Follow-up on previous treatment',
  'Irregular periods',
  'Joint pain in the morning',
  'Acidity after meals',
  'Poor sleep',
  'Hair fall and dandruff',
  'Wants a Panchakarma consultation',
  'Bloating and constipation',
  'Skin rashes',
];

const med = (name: string, productId: string | undefined, dose: string, frequency: string, timing: PrescriptionMedicine['timing'], anupana: string, durationDays: number): PrescriptionMedicine => ({
  name,
  productId,
  dose,
  frequency,
  timing,
  anupana,
  durationDays,
});

const pid = (name: string) => products.find((p) => p.name.toLowerCase().includes(name))?.id;

export const defaultTemplates: PrescriptionTemplate[] = [
  {
    id: 'tpl-stress',
    name: 'Stress & low stamina',
    diagnosis: 'Vata vriddhi with Ojas kshaya (stress-related fatigue)',
    medicines: [
      med('Ashwagandha Gold Capsules', pid('ashwagandha'), '1 capsule', '1-0-1', 'after_food', 'Warm milk', 30),
      med('Brahmi Vati', undefined, '1 tablet', '0-0-1', 'bedtime', 'Warm water', 30),
    ],
    diet: 'Warm, freshly cooked meals. Add ghee, dates and soaked almonds. Avoid cold drinks and late dinners.',
    lifestyle: 'Sleep by 10:30 pm. Abhyanga (oil massage) with sesame oil twice a week.',
    yoga: 'Anulom Vilom 10 min, Bhramari 5 rounds, Shavasana daily.',
  },
  {
    id: 'tpl-acidity',
    name: 'Acidity (Amlapitta)',
    diagnosis: 'Amlapitta — Pitta aggravation',
    medicines: [
      med('Avipattikar Churna', undefined, '3 g', '1-0-1', 'before_food', 'Lukewarm water', 21),
      med('Kamdudha Ras', undefined, '1 tablet', '1-0-1', 'after_food', 'Water', 21),
    ],
    diet: 'Avoid spicy, sour, fried food, tea/coffee on empty stomach. Prefer rice, moong dal, coconut water.',
    lifestyle: 'Do not skip meals. Avoid lying down for 2 hours after dinner.',
    yoga: 'Vajrasana 5 min after meals, Sheetali pranayama.',
  },
  {
    id: 'tpl-joint',
    name: 'Joint pain (Sandhivata)',
    diagnosis: 'Sandhivata — Vata in joints',
    medicines: [
      med('Yograj Guggulu', undefined, '2 tablets', '1-0-1', 'after_food', 'Warm water', 45),
      med('Mahanarayan Oil (massage on joints)', undefined, 'Local application', '1-0-1', 'empty_stomach', 'Warm compress after', 45),
    ],
    diet: 'Avoid cold, dry and stale food. Include ginger, garlic, ghee and warm soups.',
    lifestyle: 'Gentle walking 30 min. Keep joints warm.',
    yoga: 'Joint mobility (Sukshma vyayama), Tadasana, Vrikshasana as tolerated.',
  },
  {
    id: 'tpl-pcos',
    name: 'PCOS / irregular cycles',
    diagnosis: 'Artava kshaya with Kapha-Vata imbalance (PCOS)',
    medicines: [
      med('Shatavari Kalpa', pid('shatavari'), '1 tsp', '1-0-1', 'after_food', 'Warm milk', 60),
      med('Kanchanar Guggulu', undefined, '2 tablets', '1-0-1', 'after_food', 'Warm water', 60),
    ],
    diet: 'Low sugar, high fibre. Avoid maida, bakery items and late-night snacking.',
    lifestyle: '45 minutes of brisk activity daily. Regular sleep and wake times.',
    yoga: 'Surya Namaskar 6 rounds, Baddha Konasana, Bhujangasana.',
  },
];

const REVIEW_TEXT = [
  'Very patient and explained everything clearly. Felt comfortable discussing a private issue.',
  'Medicines worked well within a month. Clinic staff was helpful.',
  'Online consult was smooth and on time. Got the prescription immediately.',
  'Good doctor, but the waiting time at the clinic was long.',
  'Diet advice was practical and easy to follow.',
  'Highly recommended. Genuine Ayurvedic approach without pushing products.',
  'The follow-up reminder was useful. Improvement in sleep already.',
  'Knowledgeable and respectful. Would visit again.',
];

export type DoctorSeed = {
  patients: PatientProfile[];
  appointments: Appointment[];
  prescriptions: Prescription[];
  reports: SharedReport[];
  reviews: DoctorReview[];
  payouts: Payout[];
  notifications: AppNotification[];
  templates: PrescriptionTemplate[];
};

export function seedForDoctor(doctor: Doctor, now = new Date()): DoctorSeed {
  const rand = rng(doctor.id.split('').reduce((s, c) => s + c.charCodeAt(0), 7));
  const pick = <T,>(arr: T[]) => arr[Math.floor(rand() * arr.length)];
  const today = toISODate(now);
  const nowMins = now.getHours() * 60 + now.getMinutes();

  const patients: PatientProfile[] = PEOPLE.map((p, i) => ({ ...p, id: `P-${doctor.id}-${i + 1}` }));
  const appointments: Appointment[] = [];
  const prescriptions: Prescription[] = [];

  const modes: { mode: ConsultMode; clinicId?: string }[] = [
    ...(doctor.onlineAvailable ? [{ mode: 'online' as const }] : []),
    ...(doctor.offlineAvailable ? doctor.schedules.map((s) => ({ mode: 'offline' as const, clinicId: s.clinicId })) : []),
  ];

  let n = 1;
  for (let offset = -35; offset <= 12; offset++) {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset);
    const iso = toISODate(date);
    for (const m of modes) {
      if (!worksOn(doctor, m.mode, m.clinicId, date)) continue;
      const slots = generateSlots({ doctor, mode: m.mode, clinicId: m.clinicId, date: iso, appointments, now: new Date(0) });
      // Fuller near today, thinner far ahead.
      const density = offset > 3 ? 0.25 : 0.5;
      for (const s of slots) {
        if (rand() > density) continue;
        const [h, mm] = s.time.split(':').map(Number);
        const isPast = offset < 0 || (offset === 0 && h * 60 + mm + doctor.slotMinutes <= nowMins);
        const person = pick(patients);
        // One booking per patient per doctor per day (same rule the customer app enforces).
        if (appointments.some((a) => a.date === iso && a.patient.id === person.id)) continue;
        const roll = rand();
        let status: Appointment['status'] = 'confirmed';
        if (isPast) status = roll < 0.08 ? 'cancelled' : roll < 0.15 ? 'no_show' : 'completed';
        else if (roll < 0.06) status = 'cancelled';
        const online = m.mode === 'online';
        const payAtClinic = !online && rand() < 0.6;
        const id = `APT-${doctor.id.toUpperCase()}-${String(n++).padStart(4, '0')}`;
        const a: Appointment = {
          id,
          doctorId: doctor.id,
          mode: m.mode,
          clinicId: m.clinicId,
          cityId: m.clinicId ? clinics.find((c) => c.id === m.clinicId)?.cityId : undefined,
          date: iso,
          time: s.time,
          patient: { id: person.id, name: person.name, age: person.age, gender: person.gender, relation: 'self', phone: person.phone },
          concern: pick(CONCERNS),
          fee: online ? doctor.fees.online : doctor.fees.offline,
          paymentMethod: online ? pick(['upi', 'gpay', 'phonepe', 'credit_card'] as const) : payAtClinic ? pick(['cash_at_clinic', 'upi_at_clinic'] as const) : 'upi',
          paymentStatus: status === 'cancelled' && !payAtClinic ? 'refunded' : payAtClinic ? 'pay_at_clinic' : 'paid',
          status,
          createdAt: new Date(date.getTime() - 3 * 86400000).toISOString(),
          ...(status === 'cancelled' ? { cancelledBy: 'patient' as const, cancelReason: pick(['Travelling', 'Feeling better', 'Clashing work commitment']) } : {}),
        };
        if (status === 'completed') {
          const tpl = pick(defaultTemplates);
          const rx: Prescription = {
            id: `RX-${id.slice(4)}`,
            appointmentId: id,
            doctorId: doctor.id,
            patientId: person.id,
            patientName: person.name,
            date: iso,
            complaints: a.concern ?? '',
            diagnosis: tpl.diagnosis,
            vitals: { bp: `${110 + Math.floor(rand() * 30)}/${70 + Math.floor(rand() * 15)}`, pulse: `${68 + Math.floor(rand() * 16)}` },
            medicines: tpl.medicines,
            diet: tpl.diet,
            lifestyle: tpl.lifestyle,
            yoga: tpl.yoga,
            followUpDate: toISODate(new Date(date.getTime() + 21 * 86400000)),
            createdAt: new Date(date.getTime() + 3600000).toISOString(),
          };
          prescriptions.push(rx);
          a.prescriptionId = rx.id;
        }
        appointments.push(a);
      }
    }
  }

  // The earliest confirmed in-clinic patient today has already arrived and is waiting.
  const waiting = appointments.filter((a) => a.date === today && a.status === 'confirmed' && a.mode === 'offline').sort((x, y) => x.time.localeCompare(y.time))[0];
  if (waiting) waiting.checkedInAt = new Date(now.getTime() - 10 * 60000).toISOString();

  const reports: SharedReport[] = [
    { id: 'R1', patientId: patients[2].id, title: 'HbA1c & fasting sugar', kind: 'lab', date: toISODate(new Date(now.getTime() - 9 * 86400000)), summary: 'HbA1c 7.4%, FBS 138 mg/dL' },
    { id: 'R2', patientId: patients[1].id, title: 'Pelvic ultrasound', kind: 'scan', date: toISODate(new Date(now.getTime() - 20 * 86400000)), summary: 'Bilateral polycystic ovaries' },
    { id: 'R3', patientId: patients[3].id, title: 'Thyroid profile', kind: 'lab', date: toISODate(new Date(now.getTime() - 5 * 86400000)), summary: 'TSH 6.8 mIU/L' },
    { id: 'R4', patientId: patients[4].id, title: 'Knee X-ray', kind: 'scan', date: toISODate(new Date(now.getTime() - 30 * 86400000)), summary: 'Reduced joint space, mild osteophytes' },
    { id: 'R5', patientId: patients[0].id, title: 'CBC & Vitamin D', kind: 'lab', date: toISODate(new Date(now.getTime() - 2 * 86400000)), summary: 'Vitamin D 14 ng/mL (low)' },
    { id: 'R6', patientId: patients[10].id, title: 'Liver function test', kind: 'lab', date: toISODate(new Date(now.getTime() - 12 * 86400000)), summary: 'SGPT 68 U/L (raised)' },
  ];

  const reviews: DoctorReview[] = REVIEW_TEXT.map((comment, i) => ({
    id: `REV-${i + 1}`,
    doctorId: doctor.id,
    patientName: patients[(i * 3) % patients.length].name.split(' ')[0] + ' ' + patients[(i * 3) % patients.length].name.split(' ')[1][0] + '.',
    rating: i === 3 ? 3 : i % 3 === 0 ? 4 : 5,
    comment,
    date: toISODate(new Date(now.getTime() - (i * 4 + 1) * 86400000)),
    ...(i === 1 ? { reply: 'Thank you! Please continue the medicines for one more month.' } : {}),
  }));

  // Weekly payouts of online fees for the last 4 weeks.
  const payouts: Payout[] = [];
  for (let w = 4; w >= 1; w--) {
    const to = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (w - 1) * 7 - now.getDay());
    const from = new Date(to.getFullYear(), to.getMonth(), to.getDate() - 6);
    const fromIso = toISODate(from);
    const toIso = toISODate(to);
    const amount = appointments
      .filter((a) => a.status === 'completed' && a.paymentStatus === 'paid' && a.date >= fromIso && a.date <= toIso)
      .reduce((s, a) => s + a.fee, 0);
    payouts.push({
      id: `PO-${toIso.replace(/-/g, '')}`,
      doctorId: doctor.id,
      periodFrom: fromIso,
      periodTo: toIso,
      amount: Math.round(amount * (1 - PLATFORM_FEE)),
      status: w === 1 ? 'scheduled' : 'paid',
      ...(w === 1 ? {} : { reference: `UTR${toIso.replace(/-/g, '')}${doctor.id.toUpperCase()}`, paidOn: toISODate(new Date(to.getTime() + 2 * 86400000)) }),
    });
  }

  const nextConfirmed = appointments.filter((a) => a.status === 'confirmed' && a.date >= today).sort((x, y) => `${x.date}${x.time}`.localeCompare(`${y.date}${y.time}`));
  const iso = (mins: number) => new Date(now.getTime() - mins * 60000).toISOString();
  const notifications: AppNotification[] = [
    ...(nextConfirmed[0] ? [{ id: 'N1', type: 'appointment' as const, title: 'New booking', body: `${nextConfirmed[0].patient.name} booked ${nextConfirmed[0].mode === 'online' ? 'an online consult' : 'a clinic visit'}.`, at: iso(25), read: false }] : []),
    { id: 'N2', type: 'doctor', title: 'Report shared with you', body: `${patients[0].name} shared "CBC & Vitamin D".`, at: iso(180), read: false },
    { id: 'N3', type: 'payment', title: 'Payout processed', body: 'Your weekly payout has been credited to your bank account.', at: iso(60 * 26), read: true },
    { id: 'N4', type: 'appointment', title: 'Appointment cancelled', body: 'A patient cancelled tomorrow’s slot. The slot is open again.', at: iso(60 * 30), read: true },
  ];

  return { patients, appointments, prescriptions, reports, reviews, payouts, notifications, templates: defaultTemplates };
}

/** Share of online consultation fees retained by URJA. Placeholder until the business sets it in the Admin Panel. */
export const PLATFORM_FEE = 0.1;

export const isoAddDays = (iso: string, days: number) => {
  const d = fromISODate(iso);
  d.setDate(d.getDate() + days);
  return toISODate(d);
};
