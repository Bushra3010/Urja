/**
 * Domain models. These mirror the shapes the backend API should return,
 * so the mock service layer can be swapped for real HTTP calls without touching screens.
 */

export type ID = string;
export type ConsultMode = 'online' | 'offline';
export type LanguageCode = 'en' | 'hi' | 'mr';

export interface City {
  id: ID;
  name: string;
  state: string;
}

export interface Clinic {
  id: ID;
  cityId: ID;
  name: string;
  address: string;
  phone: string;
  lat: number;
  lng: number;
}

/** A doctor's recurring presence at one clinic. Adding a new location = adding a schedule. */
export interface ClinicSchedule {
  clinicId: ID;
  /** 0 = Sunday … 6 = Saturday */
  visitingDays: number[];
  morning?: { start: string; end: string }; // "HH:mm"
  evening?: { start: string; end: string };
}

export interface Doctor {
  id: ID;
  name: string;
  photoUrl?: string;
  qualification: string;
  experienceYears: number;
  specialization: string;
  languages: string[];
  about: string;
  rating: number;
  reviewCount: number;
  fees: { offline: number; online: number };
  onlineAvailable: boolean;
  offlineAvailable: boolean;
  /** Online consultation hours (applies every listed day) */
  onlineSchedule?: { days: number[]; start: string; end: string };
  schedules: ClinicSchedule[];
  slotMinutes: number;
  /** Leave / blocked dates. No new bookings are offered inside them. */
  leaves?: Leave[];
}

/** A blocked date range. scope: 'all' = every clinic + online, 'online' = online only, otherwise a clinicId. */
export interface Leave {
  id: ID;
  from: string; // YYYY-MM-DD, inclusive
  to: string; // YYYY-MM-DD, inclusive
  scope: 'all' | 'online' | ID;
  reason?: string;
}

export interface Slot {
  time: string; // "HH:mm"
  session: 'morning' | 'evening' | 'online';
  available: boolean;
}

export interface Patient {
  id: ID;
  name: string;
  age: number;
  gender: 'male' | 'female' | 'other';
  relation: 'self' | 'spouse' | 'child' | 'parent' | 'other';
  phone?: string;
}

export type AppointmentStatus = 'confirmed' | 'completed' | 'cancelled' | 'no_show';

export interface Appointment {
  id: ID;
  doctorId: ID;
  mode: ConsultMode;
  cityId?: ID;
  clinicId?: ID;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  patient: Patient;
  concern?: string;
  fee: number;
  paymentMethod: PaymentMethodId;
  paymentStatus: 'paid' | 'pay_at_clinic' | 'refunded' | 'failed';
  status: AppointmentStatus;
  createdAt: string;
  rescheduledFrom?: { date: string; time: string };
  /** Who cancelled, and why (shown to the other side). */
  cancelledBy?: 'patient' | 'doctor' | 'admin';
  cancelReason?: string;
  /** Set by the doctor/clinic when the patient arrives for an in-clinic visit. */
  checkedInAt?: string;
  prescriptionId?: ID;
  /** Booked by the doctor as a follow-up to this appointment. */
  followUpOf?: ID;
}

export type ProductCategoryId = 'medicines' | 'sexual-wellness' | 'wellness' | 'personal-care' | 'packages';

export interface ProductCategory {
  id: ProductCategoryId;
  name: string;
  icon: string; // MaterialCommunityIcons name
  tint: string;
}

export interface Review {
  id: ID;
  author: string;
  rating: number;
  comment: string;
  date: string;
}

export interface Product {
  id: ID;
  name: string;
  categoryId: ProductCategoryId;
  shortDescription: string;
  description: string;
  benefits: string[];
  usage: string;
  ingredients: string[];
  price: number;
  mrp: number;
  size: string;
  rating: number;
  reviewCount: number;
  reviews: Review[];
  icon: string;
  tint: string;
  inStock: boolean;
  isCombo?: boolean;
  comboItemIds?: ID[];
  tags: string[];
  /** Shown discreetly (plain packaging note) */
  discreet?: boolean;
}

export interface CartItem {
  productId: ID;
  qty: number;
}

export interface Coupon {
  code: string;
  description: string;
  type: 'percent' | 'flat';
  value: number;
  minOrder: number;
  maxDiscount?: number;
}

export interface Address {
  id: ID;
  label: string;
  name: string;
  phone: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  pincode: string;
}

export type PaymentMethodId =
  | 'upi'
  | 'gpay'
  | 'phonepe'
  | 'paytm'
  | 'debit_card'
  | 'credit_card'
  | 'netbanking'
  | 'qr'
  | 'cod'
  | 'cash_at_clinic'
  | 'upi_at_clinic';

export type OrderStatus = 'placed' | 'confirmed' | 'dispatched' | 'out_for_delivery' | 'delivered' | 'cancelled' | 'return_requested' | 'refunded';

export interface Order {
  id: ID;
  items: { productId: ID; name: string; qty: number; price: number }[];
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  couponCode?: string;
  address: Address;
  paymentMethod: PaymentMethodId;
  paymentStatus: 'paid' | 'cod_pending' | 'refunded' | 'failed';
  status: OrderStatus;
  timeline: { status: OrderStatus; at: string }[];
  createdAt: string;
}

export interface Transaction {
  id: ID;
  refType: 'order' | 'appointment';
  refId: ID;
  amount: number;
  method: PaymentMethodId;
  status: 'success' | 'failed' | 'refunded' | 'pending';
  at: string;
}

export interface User {
  id: ID;
  name: string;
  email?: string;
  phone?: string;
  gender?: 'male' | 'female' | 'other';
  dob?: string;
  emailVerified: boolean;
  phoneVerified: boolean;
  provider: 'phone' | 'email' | 'google';
}

export interface HealthTip {
  id: ID;
  title: string;
  body: string;
  category: 'daily' | 'lifestyle' | 'diet' | 'yoga' | 'treatment' | 'doctor-advice';
  icon: string;
}

export interface Article {
  id: ID;
  title: string;
  summary: string;
  body: string;
  topic: 'male' | 'female' | 'awareness' | 'general';
  readMinutes: number;
}

export interface Offer {
  id: ID;
  title: string;
  subtitle: string;
  code?: string;
  tint: string;
}

export interface AppNotification {
  id: ID;
  type: 'appointment' | 'order' | 'payment' | 'offer' | 'doctor';
  title: string;
  body: string;
  at: string;
  read: boolean;
}

export interface MedicalRecord {
  id: ID;
  type: 'prescription' | 'report' | 'consultation';
  title: string;
  doctorName?: string;
  date: string;
  notes?: string;
  medicines?: { name: string; dosage: string; duration: string }[];
}

// ---------------------------------------------------------------------------
// Doctor-side models (Doctor Panel). Patient data here is confidential: the API must only return
// records for patients who have booked with the requesting doctor, and log every access.
// ---------------------------------------------------------------------------

export type Dosha = 'vata' | 'pitta' | 'kapha';

/** A patient as the doctor sees them (one record per person, across visits). */
export interface PatientProfile {
  id: ID;
  name: string;
  age: number;
  gender: Patient['gender'];
  phone: string;
  city?: string;
  allergies: string[];
  conditions: string[];
  prakriti?: Dosha[];
}

export type MedicineTiming = 'empty_stomach' | 'before_food' | 'after_food' | 'with_food' | 'bedtime';

export interface PrescriptionMedicine {
  name: string;
  /** Links to a store product so the patient can order it in one tap. */
  productId?: ID;
  dose: string; // "1 tablet", "5 ml"
  frequency: string; // "1-0-1"
  timing: MedicineTiming;
  anupana?: string; // vehicle: warm water, milk, honey…
  durationDays: number;
}

export interface Prescription {
  id: ID;
  appointmentId?: ID;
  doctorId: ID;
  patientId: ID;
  patientName: string;
  date: string; // YYYY-MM-DD
  complaints: string;
  diagnosis: string;
  vikriti?: Dosha[];
  vitals?: { bp?: string; pulse?: string; weightKg?: string };
  medicines: PrescriptionMedicine[];
  diet?: string;
  lifestyle?: string;
  yoga?: string;
  followUpDate?: string;
  /** Private to the doctor; never shown to the patient. */
  privateNotes?: string;
  createdAt: string;
}

export interface PrescriptionTemplate {
  id: ID;
  name: string;
  diagnosis: string;
  medicines: PrescriptionMedicine[];
  diet?: string;
  lifestyle?: string;
  yoga?: string;
}

/** A report the patient uploaded and shared with this doctor. */
export interface SharedReport {
  id: ID;
  patientId: ID;
  title: string;
  kind: 'lab' | 'scan' | 'prescription' | 'other';
  date: string;
  summary?: string;
}

export interface DoctorReview {
  id: ID;
  doctorId: ID;
  patientName: string;
  rating: number;
  comment: string;
  date: string;
  reply?: string;
}

export interface Payout {
  id: ID;
  doctorId: ID;
  periodFrom: string;
  periodTo: string;
  amount: number;
  status: 'scheduled' | 'paid';
  reference?: string;
  paidOn?: string;
}

export interface ConsultMessage {
  id: ID;
  from: 'doctor' | 'patient';
  text: string;
  at: string;
}

/** Audit trail: every time the doctor opens a patient's record. */
export interface AccessLogEntry {
  id: ID;
  patientId: ID;
  action: 'viewed_record' | 'viewed_report' | 'wrote_prescription' | 'joined_consult';
  at: string;
}

/** Changes that need Admin approval before going live on the customer app. */
export interface ProfileChangeRequest {
  id: ID;
  field: 'fees' | 'qualification' | 'specialization';
  from: string;
  to: string;
  status: 'pending' | 'approved' | 'rejected';
  at: string;
}
