/**
 * Doctor Panel state + actions. Persisted to AsyncStorage for the prototype.
 * Phase 3 replaces each action with an API call; screens only use this hook, so they don't change.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

import { doctors as catalogDoctors } from '@urja/shared/catalog';
import { newId } from '@urja/shared/format';
import { strandedAppointments, validateBooking, type BookingCheck } from '@urja/shared/scheduling';
import type {
  AccessLogEntry,
  AppNotification,
  Appointment,
  ConsultMessage,
  ConsultMode,
  Doctor,
  DoctorReview,
  LanguageCode,
  Leave,
  PatientProfile,
  Payout,
  Prescription,
  PrescriptionTemplate,
  ProfileChangeRequest,
  SharedReport,
} from '@urja/shared/types';
import { seedForDoctor } from '@/services/seed';

const STORAGE_KEY = 'urja.doctor.v1';

type State = {
  language: LanguageCode;
  doctorId: string | null;
  doctor: Doctor | null;
  appointments: Appointment[];
  patients: PatientProfile[];
  prescriptions: Prescription[];
  reports: SharedReport[];
  reviews: DoctorReview[];
  payouts: Payout[];
  notifications: AppNotification[];
  templates: PrescriptionTemplate[];
  messages: Record<string, ConsultMessage[]>;
  accessLog: AccessLogEntry[];
  changeRequests: ProfileChangeRequest[];
  /** In-clinic: the doctor has toggled "accepting walk-in / online now". */
  availableNow: boolean;
};

const empty: State = {
  language: 'en',
  doctorId: null,
  doctor: null,
  appointments: [],
  patients: [],
  prescriptions: [],
  reports: [],
  reviews: [],
  payouts: [],
  notifications: [],
  templates: [],
  messages: {},
  accessLog: [],
  changeRequests: [],
  availableNow: true,
};

type Result = { ok: true } | { ok: false; error: string };
const fail = (error: string): Result => ({ ok: false, error });

const bookingErrors: Record<Exclude<BookingCheck, { ok: true }>['reason'], string> = {
  slot_taken: 'That slot is already booked. Pick another time.',
  duplicate_patient: 'This patient already has an appointment with you on that day.',
  past_slot: 'That time has already passed.',
};

const notify = (s: State, n: Omit<AppNotification, 'id' | 'at' | 'read'>): AppNotification[] => [
  { ...n, id: newId('N'), at: new Date().toISOString(), read: false },
  ...s.notifications,
];

const patch = (id: string, fn: (a: Appointment) => Appointment) => (s: State) => ({
  ...s,
  appointments: s.appointments.map((a) => (a.id === id ? fn(a) : a)),
});

function useStoreValue() {
  const [state, setState] = useState<State>(empty);
  const [hydrated, setHydrated] = useState(false);
  const stateRef = useRef(state);
  const lock = useRef(false);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (!raw) return;
        const loaded: State = { ...empty, ...JSON.parse(raw) };
        // Update the ref now: child screens' effects (e.g. access logging) run before this
        // component's ref-sync effect, and must not commit on top of the empty initial state.
        stateRef.current = loaded;
        setState(loaded);
      })
      .catch(() => {})
      .finally(() => setHydrated(true));
  }, []);

  useEffect(() => {
    if (hydrated) AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state)).catch(() => {});
  }, [state, hydrated]);

  /** Apply a change synchronously to the ref too, so back-to-back actions see each other. */
  const commit = useCallback((fn: (s: State) => State) => {
    const next = fn(stateRef.current);
    stateRef.current = next;
    setState(next);
  }, []);

  // ---------- session ----------
  const signIn = useCallback(
    (doctorId: string) => {
      const doctor = catalogDoctors.find((d) => d.id === doctorId);
      if (!doctor) return;
      commit((s) => {
        if (s.doctorId === doctorId && s.doctor) return s; // same doctor signing back in keeps their data
        return { ...empty, language: s.language, doctorId, doctor: structuredClone(doctor), ...seedForDoctor(doctor) };
      });
    },
    [commit],
  );

  const signOut = useCallback(() => commit((s) => ({ ...s, doctorId: null })), [commit]);

  /** Sign out and wipe this device's copy of patient data (shared/lost device). */
  const signOutAndClear = useCallback(() => commit((s) => ({ ...empty, language: s.language })), [commit]);

  const setLanguage = useCallback((language: LanguageCode) => commit((s) => ({ ...s, language })), [commit]);
  const setAvailableNow = useCallback((availableNow: boolean) => commit((s) => ({ ...s, availableNow })), [commit]);

  // ---------- appointments ----------
  const checkIn = useCallback((id: string) => commit(patch(id, (a) => ({ ...a, checkedInAt: new Date().toISOString() }))), [commit]);

  const markNoShow = useCallback((id: string) => commit(patch(id, (a) => ({ ...a, status: 'no_show' }))), [commit]);

  const completeWithoutPrescription = useCallback(
    (id: string) => commit(patch(id, (a) => ({ ...a, status: 'completed', paymentStatus: a.paymentStatus === 'pay_at_clinic' ? 'paid' : a.paymentStatus }))),
    [commit],
  );

  const markCollected = useCallback((id: string) => commit(patch(id, (a) => ({ ...a, paymentStatus: 'paid' }))), [commit]);

  const cancelAppointment = useCallback(
    (id: string, reason: string): Result => {
      const a = stateRef.current.appointments.find((x) => x.id === id);
      if (!a || a.status !== 'confirmed') return fail('This appointment can no longer be cancelled.');
      commit((s) => ({
        ...patch(id, (x) => ({
          ...x,
          status: 'cancelled',
          cancelledBy: 'doctor',
          cancelReason: reason,
          paymentStatus: x.paymentStatus === 'paid' ? 'refunded' : x.paymentStatus,
        }))(s),
        notifications: notify(s, {
          type: 'appointment',
          title: 'Appointment cancelled',
          body: `${a.patient.name} has been notified${a.paymentStatus === 'paid' ? ' and a full refund started' : ''}.`,
        }),
      }));
      return { ok: true };
    },
    [commit],
  );

  const rescheduleAppointment = useCallback(
    (id: string, date: string, time: string): Result => {
      if (lock.current) return fail('Please wait…');
      lock.current = true;
      try {
        const s = stateRef.current;
        const a = s.appointments.find((x) => x.id === id);
        if (!a || a.status !== 'confirmed') return fail('Only confirmed appointments can be rescheduled.');
        const check = validateBooking({ appointments: s.appointments, doctorId: a.doctorId, date, time, patient: a.patient, ignoreAppointmentId: id });
        if (!check.ok) return fail(bookingErrors[check.reason]);
        commit((st) => ({
          ...patch(id, (x) => ({ ...x, date, time, rescheduledFrom: { date: x.date, time: x.time }, checkedInAt: undefined }))(st),
          notifications: notify(st, { type: 'appointment', title: 'Appointment rescheduled', body: `${a.patient.name} has been notified of the new time.` }),
        }));
        return { ok: true };
      } finally {
        lock.current = false;
      }
    },
    [commit],
  );

  /** Doctor books a follow-up for an existing patient. Same duplicate rules as customer booking. */
  const bookFollowUp = useCallback(
    (params: { patientId: string; mode: ConsultMode; clinicId?: string; date: string; time: string; followUpOf?: string; free: boolean }): Result & { id?: string } => {
      if (lock.current) return fail('Please wait…');
      lock.current = true;
      try {
        const s = stateRef.current;
        const doctor = s.doctor;
        const p = s.patients.find((x) => x.id === params.patientId);
        if (!doctor || !p) return fail('Patient not found.');
        const patient = { id: p.id, name: p.name, age: p.age, gender: p.gender, relation: 'self' as const, phone: p.phone };
        const check = validateBooking({ appointments: s.appointments, doctorId: doctor.id, date: params.date, time: params.time, patient });
        if (!check.ok) return fail(bookingErrors[check.reason]);
        const fee = params.free ? 0 : params.mode === 'online' ? doctor.fees.online : doctor.fees.offline;
        const a: Appointment = {
          id: newId('APT'),
          doctorId: doctor.id,
          mode: params.mode,
          clinicId: params.clinicId,
          date: params.date,
          time: params.time,
          patient,
          concern: 'Follow-up',
          fee,
          paymentMethod: params.mode === 'online' ? 'upi' : 'cash_at_clinic',
          paymentStatus: fee === 0 ? 'paid' : params.mode === 'online' ? 'paid' : 'pay_at_clinic',
          status: 'confirmed',
          createdAt: new Date().toISOString(),
          followUpOf: params.followUpOf,
        };
        commit((st) => ({
          ...st,
          appointments: [...st.appointments, a],
          notifications: notify(st, { type: 'appointment', title: 'Follow-up booked', body: `${p.name} will get a confirmation and reminder.` }),
        }));
        return { ok: true, id: a.id };
      } finally {
        lock.current = false;
      }
    },
    [commit],
  );

  // ---------- consultation ----------
  const sendMessage = useCallback(
    (appointmentId: string, text: string) =>
      commit((s) => ({
        ...s,
        messages: { ...s.messages, [appointmentId]: [...(s.messages[appointmentId] ?? []), { id: newId('M'), from: 'doctor', text, at: new Date().toISOString() }] },
      })),
    [commit],
  );

  const savePrescription = useCallback(
    (rx: Omit<Prescription, 'id' | 'createdAt' | 'doctorId'>): string => {
      const id = newId('RX');
      commit((s) => {
        const full: Prescription = { ...rx, id, doctorId: s.doctorId ?? '', createdAt: new Date().toISOString() };
        let next: State = { ...s, prescriptions: [full, ...s.prescriptions] };
        if (rx.appointmentId) {
          next = patch(rx.appointmentId, (a) => ({
            ...a,
            status: 'completed',
            prescriptionId: id,
            paymentStatus: a.paymentStatus === 'pay_at_clinic' ? 'paid' : a.paymentStatus,
          }))(next);
        }
        next.accessLog = [{ id: newId('L'), patientId: rx.patientId, action: 'wrote_prescription', at: full.createdAt }, ...s.accessLog];
        return next;
      });
      return id;
    },
    [commit],
  );

  const logAccess = useCallback(
    (patientId: string, action: AccessLogEntry['action']) =>
      commit((s) => {
        // Collapse repeat views within a minute (re-renders, back/forward).
        const last = s.accessLog[0];
        if (last && last.patientId === patientId && last.action === action && Date.now() - new Date(last.at).getTime() < 60000) return s;
        return { ...s, accessLog: [{ id: newId('L'), patientId, action, at: new Date().toISOString() }, ...s.accessLog].slice(0, 300) };
      }),
    [commit],
  );

  const updatePatientNotes = useCallback(
    (patientId: string, data: Pick<PatientProfile, 'allergies' | 'conditions' | 'prakriti'>) =>
      commit((s) => ({ ...s, patients: s.patients.map((p) => (p.id === patientId ? { ...p, ...data } : p)) })),
    [commit],
  );

  // ---------- templates ----------
  const saveTemplate = useCallback(
    (t: Omit<PrescriptionTemplate, 'id'>) => commit((s) => ({ ...s, templates: [...s.templates, { ...t, id: newId('TPL') }] })),
    [commit],
  );
  const deleteTemplate = useCallback((id: string) => commit((s) => ({ ...s, templates: s.templates.filter((t) => t.id !== id) })), [commit]);

  // ---------- availability ----------
  /** Returns bookings the change would strand so the screen can warn first. */
  const previewDoctorChange = useCallback((next: Doctor) => strandedAppointments(next, stateRef.current.appointments), []);

  const updateDoctor = useCallback((next: Doctor) => commit((s) => ({ ...s, doctor: next })), [commit]);

  const addLeave = useCallback(
    (leave: Omit<Leave, 'id'>) =>
      commit((s) => (s.doctor ? { ...s, doctor: { ...s.doctor, leaves: [...(s.doctor.leaves ?? []), { ...leave, id: newId('LV') }] } } : s)),
    [commit],
  );
  const removeLeave = useCallback(
    (id: string) => commit((s) => (s.doctor ? { ...s, doctor: { ...s.doctor, leaves: (s.doctor.leaves ?? []).filter((l) => l.id !== id) } } : s)),
    [commit],
  );

  // ---------- profile ----------
  const updateProfile = useCallback(
    (data: Partial<Pick<Doctor, 'about' | 'languages'>>, requests: Omit<ProfileChangeRequest, 'id' | 'status' | 'at'>[]) =>
      commit((s) => {
        if (!s.doctor) return s;
        const newReqs = requests.map((r) => ({ ...r, id: newId('REQ'), status: 'pending' as const, at: new Date().toISOString() }));
        return {
          ...s,
          doctor: { ...s.doctor, ...data },
          changeRequests: [...newReqs, ...s.changeRequests.filter((r) => !(r.status === 'pending' && requests.some((q) => q.field === r.field)))],
        };
      }),
    [commit],
  );

  const replyToReview = useCallback(
    (id: string, reply: string) => commit((s) => ({ ...s, reviews: s.reviews.map((r) => (r.id === id ? { ...r, reply } : r)) })),
    [commit],
  );

  const markNotificationsRead = useCallback(() => commit((s) => ({ ...s, notifications: s.notifications.map((n) => ({ ...n, read: true })) })), [commit]);

  return {
    ...state,
    hydrated,
    signedIn: !!state.doctorId && !!state.doctor,
    signIn,
    signOut,
    signOutAndClear,
    setLanguage,
    setAvailableNow,
    checkIn,
    markNoShow,
    completeWithoutPrescription,
    markCollected,
    cancelAppointment,
    rescheduleAppointment,
    bookFollowUp,
    sendMessage,
    savePrescription,
    logAccess,
    updatePatientNotes,
    saveTemplate,
    deleteTemplate,
    previewDoctorChange,
    updateDoctor,
    addLeave,
    removeLeave,
    updateProfile,
    replyToReview,
    markNotificationsRead,
  };
}

type Store = ReturnType<typeof useStoreValue>;
const Ctx = createContext<Store | null>(null);

export function DoctorStoreProvider({ children }: { children: React.ReactNode }) {
  const value = useStoreValue();
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useDoctor() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useDoctor must be used inside DoctorStoreProvider');
  return v;
}

/** The signed-in doctor. Screens under (tabs) are only reachable when signed in. */
export function useMe() {
  const { doctor } = useDoctor();
  return doctor as Doctor;
}

export function useMemoSorted(appointments: Appointment[]) {
  return useMemo(() => [...appointments].sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`)), [appointments]);
}
