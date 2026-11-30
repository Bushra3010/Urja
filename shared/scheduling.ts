/**
 * Doctor availability + slot generation + duplicate-booking rules.
 *
 * IMPORTANT: this runs on the client for the prototype. The backend must enforce the same rules
 * atomically (e.g. a UNIQUE index on (doctor_id, date, time) WHERE status = 'confirmed',
 * plus a per-patient check inside the booking transaction). The client checks are for UX only.
 */
import type { Appointment, ConsultMode, Doctor, Patient, Slot } from './types';
import { fromISODate, fromMinutes, toISODate, toMinutes } from './format';

/** Minimum minutes between "now" and a bookable slot today. */
const LEAD_MINUTES = 30;
export const BOOKING_WINDOW_DAYS = 14;

export function clinicIdsForCity(doctor: Doctor, cityId: string, clinicCity: (clinicId: string) => string | undefined) {
  return doctor.schedules.filter((s) => clinicCity(s.clinicId) === cityId).map((s) => s.clinicId);
}

/** True if a leave blocks this mode/clinic on this date. */
export function onLeave(doctor: Doctor, mode: ConsultMode, clinicId: string | undefined, iso: string) {
  return (doctor.leaves ?? []).some(
    (l) => iso >= l.from && iso <= l.to && (l.scope === 'all' || (mode === 'online' ? l.scope === 'online' : l.scope === clinicId)),
  );
}

export function worksOn(doctor: Doctor, mode: ConsultMode, clinicId: string | undefined, date: Date) {
  const day = date.getDay();
  if (onLeave(doctor, mode, clinicId, toISODate(date))) return false;
  if (mode === 'online') return !!doctor.onlineAvailable && !!doctor.onlineSchedule?.days.includes(day);
  const sched = doctor.schedules.find((s) => s.clinicId === clinicId);
  return !!doctor.offlineAvailable && !!sched?.visitingDays.includes(day);
}

function rangeSlots(start: string, end: string, step: number, session: Slot['session']) {
  const out: Omit<Slot, 'available'>[] = [];
  for (let t = toMinutes(start); t + step <= toMinutes(end); t += step) out.push({ time: fromMinutes(t), session });
  return out;
}

/**
 * True if this doctor already has an appointment at this date+time (any mode / any clinic).
 * Only cancelled appointments free the slot — a visit finished early still used it.
 */
export function isSlotTaken(appointments: Appointment[], doctorId: string, date: string, time: string, ignoreId?: string) {
  return appointments.some(
    (a) => a.id !== ignoreId && a.status !== 'cancelled' && a.doctorId === doctorId && a.date === date && a.time === time,
  );
}

export function generateSlots(params: {
  doctor: Doctor;
  mode: ConsultMode;
  clinicId?: string;
  date: string;
  appointments: Appointment[];
  ignoreAppointmentId?: string;
  now?: Date;
}): Slot[] {
  const { doctor, mode, clinicId, date, appointments, ignoreAppointmentId } = params;
  const now = params.now ?? new Date();
  const d = fromISODate(date);
  if (!worksOn(doctor, mode, clinicId, d)) return [];

  let raw: Omit<Slot, 'available'>[] = [];
  if (mode === 'online' && doctor.onlineSchedule) {
    raw = rangeSlots(doctor.onlineSchedule.start, doctor.onlineSchedule.end, doctor.slotMinutes, 'online');
  } else {
    const sched = doctor.schedules.find((s) => s.clinicId === clinicId);
    if (sched?.morning) raw.push(...rangeSlots(sched.morning.start, sched.morning.end, doctor.slotMinutes, 'morning'));
    if (sched?.evening) raw.push(...rangeSlots(sched.evening.start, sched.evening.end, doctor.slotMinutes, 'evening'));
  }

  const isToday = date === toISODate(now);
  const nowMins = now.getHours() * 60 + now.getMinutes() + LEAD_MINUTES;

  return raw.map((s) => ({
    ...s,
    available:
      !(isToday && toMinutes(s.time) < nowMins) &&
      !isSlotTaken(appointments, doctor.id, date, s.time, ignoreAppointmentId),
  }));
}

/** Upcoming dates (within the booking window) on which the doctor works for this mode/clinic. */
export function availableDates(doctor: Doctor, mode: ConsultMode, clinicId?: string, from = new Date()) {
  const out: string[] = [];
  for (let i = 0; i < BOOKING_WINDOW_DAYS; i++) {
    const d = new Date(from.getFullYear(), from.getMonth(), from.getDate() + i);
    if (worksOn(doctor, mode, clinicId, d)) out.push(toISODate(d));
  }
  return out;
}

export function isAvailableToday(doctor: Doctor, now = new Date()) {
  const online = worksOn(doctor, 'online', undefined, now);
  const offline = doctor.schedules.some((s) => worksOn(doctor, 'offline', s.clinicId, now));
  return { online, offline, any: online || offline };
}

/**
 * Does this appointment still fall on a slot the doctor's (possibly edited) schedule offers?
 * Used to warn the doctor before saving schedule changes or leave that would strand existing bookings.
 * Existing bookings are never cancelled automatically — the doctor reschedules or cancels each one.
 */
export function fitsSchedule(doctor: Doctor, a: Appointment) {
  if (!worksOn(doctor, a.mode, a.clinicId, fromISODate(a.date))) return false;
  const slots = generateSlots({ doctor, mode: a.mode, clinicId: a.clinicId, date: a.date, appointments: [], now: new Date(0) });
  return slots.some((s) => s.time === a.time);
}

/** Future confirmed bookings that a schedule change or leave would strand. */
export function strandedAppointments(doctor: Doctor, appointments: Appointment[], now = new Date()) {
  return appointments.filter((a) => a.doctorId === doctor.id && isUpcoming(a, now) && !fitsSchedule(doctor, a));
}

const patientKey = (p: Patient) => `${p.name.trim().toLowerCase()}|${p.relation}`;

export type BookingCheck = { ok: true } | { ok: false; reason: 'slot_taken' | 'duplicate_patient' | 'past_slot' };

/** Runs the duplicate-booking rules right before committing. */
export function validateBooking(params: {
  appointments: Appointment[];
  doctorId: string;
  date: string;
  time: string;
  patient: Patient;
  ignoreAppointmentId?: string;
  now?: Date;
}): BookingCheck {
  const { appointments, doctorId, date, time, patient, ignoreAppointmentId } = params;
  const now = params.now ?? new Date();
  const slotStart = fromISODate(date);
  slotStart.setMinutes(toMinutes(time));
  if (slotStart.getTime() < now.getTime()) return { ok: false, reason: 'past_slot' };
  if (isSlotTaken(appointments, doctorId, date, time, ignoreAppointmentId)) return { ok: false, reason: 'slot_taken' };
  const dup = appointments.some(
    (a) =>
      a.id !== ignoreAppointmentId &&
      a.status === 'confirmed' &&
      a.doctorId === doctorId &&
      a.date === date &&
      patientKey(a.patient) === patientKey(patient),
  );
  if (dup) return { ok: false, reason: 'duplicate_patient' };
  return { ok: true };
}

export const bookingErrorMessage: Record<Exclude<BookingCheck, { ok: true }>['reason'], string> = {
  slot_taken: 'This slot was just booked by someone else. Please pick another time.',
  duplicate_patient: 'This patient already has an appointment with this doctor on the same day. You can reschedule it instead.',
  past_slot: 'This time has already passed. Please pick a later slot.',
};

/** Allow reschedule/cancel only up to 2 hours before the slot. */
export function canModify(a: Appointment, now = new Date()) {
  if (a.status !== 'confirmed') return false;
  const start = fromISODate(a.date);
  start.setMinutes(toMinutes(a.time));
  return start.getTime() - now.getTime() > 2 * 60 * 60 * 1000;
}

export function isUpcoming(a: Appointment, now = new Date()) {
  const start = fromISODate(a.date);
  start.setMinutes(toMinutes(a.time) + 30);
  return a.status === 'confirmed' && start.getTime() >= now.getTime();
}
