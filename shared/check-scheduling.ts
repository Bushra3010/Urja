/** Sanity checks for slot generation and duplicate-booking rules. Run from either app folder: npx tsx ../shared/check-scheduling.ts */
import assert from 'node:assert/strict';

import { doctors } from './catalog';
import { availableDates, canModify, generateSlots, strandedAppointments, validateBooking } from './scheduling';
import type { Appointment, Patient } from './types';

const now = new Date(2026, 11, 1, 9, 0); // Tue 1 Dec 2026, 09:00
const d1 = doctors.find((d) => d.id === 'd1')!; // FC Road: Mon/Wed/Fri
const self: Patient = { id: 'p1', name: 'Asha', age: 30, gender: 'female', relation: 'self' };

const dates = availableDates(d1, 'offline', 'c-pune-fc', now);
assert.ok(dates.length > 0 && dates.every((d) => [1, 3, 5].includes(new Date(d + 'T00:00').getDay())), 'only visiting days');
const date = dates[0];
const slots = generateSlots({ doctor: d1, mode: 'offline', clinicId: 'c-pune-fc', date, appointments: [], now });
assert.equal(slots.filter((s) => s.session === 'morning').length, 9, '10:00–13:00 @20min = 9 slots');
assert.ok(slots.some((s) => s.session === 'evening'));

const booked: Appointment = {
  id: 'A1', doctorId: 'd1', mode: 'offline', clinicId: 'c-pune-fc', date, time: '10:00', patient: self, fee: 600,
  paymentMethod: 'upi', paymentStatus: 'paid', status: 'confirmed', createdAt: now.toISOString(),
};
const after = generateSlots({ doctor: d1, mode: 'offline', clinicId: 'c-pune-fc', date, appointments: [booked], now });
assert.equal(after.find((s) => s.time === '10:00')!.available, false, 'booked slot hidden');

// same slot, other patient → slot_taken
const other: Patient = { ...self, id: 'p2', name: 'Ravi' };
assert.deepEqual(validateBooking({ appointments: [booked], doctorId: 'd1', date, time: '10:00', patient: other, now }), { ok: false, reason: 'slot_taken' });
// same patient, same doctor, same day, different slot → duplicate_patient
assert.deepEqual(validateBooking({ appointments: [booked], doctorId: 'd1', date, time: '11:00', patient: { ...self, name: ' asha ' }, now }), { ok: false, reason: 'duplicate_patient' });
// different patient, free slot → ok
assert.deepEqual(validateBooking({ appointments: [booked], doctorId: 'd1', date, time: '11:00', patient: other, now }), { ok: true });
// cancelled bookings free the slot
assert.deepEqual(validateBooking({ appointments: [{ ...booked, status: 'cancelled' }], doctorId: 'd1', date, time: '10:00', patient: other, now }), { ok: true });
// rescheduling ignores its own booking
assert.deepEqual(validateBooking({ appointments: [booked], doctorId: 'd1', date, time: '11:00', patient: self, ignoreAppointmentId: 'A1', now }), { ok: true });
// past slot rejected
assert.deepEqual(validateBooking({ appointments: [], doctorId: 'd1', date: '2026-11-30', time: '10:00', patient: self, now }), { ok: false, reason: 'past_slot' });
// today's slots before now+30min are unavailable
const todaySlots = generateSlots({ doctor: d1, mode: 'online', date: '2026-12-01', appointments: [], now: new Date(2026, 11, 1, 14, 50) });
assert.equal(todaySlots.find((s) => s.time === '15:00')!.available, false);
assert.equal(todaySlots.find((s) => s.time === '15:20')!.available, true);
// modification window: 2 hours
assert.equal(canModify({ ...booked, date: '2026-12-01', time: '10:30' }, now), false);
assert.equal(canModify({ ...booked, date: '2026-12-01', time: '11:30' }, now), true);

// a visit finished early still holds its slot; no-shows too
assert.deepEqual(validateBooking({ appointments: [{ ...booked, status: 'completed' }], doctorId: 'd1', date, time: '10:00', patient: other, now }), { ok: false, reason: 'slot_taken' });
assert.deepEqual(validateBooking({ appointments: [{ ...booked, status: 'no_show' }], doctorId: 'd1', date, time: '10:00', patient: other, now }), { ok: false, reason: 'slot_taken' });

// leave blocks new bookings for its scope only
const onLeave = { ...d1, leaves: [{ id: 'L1', from: date, to: date, scope: 'c-pune-fc' }] };
assert.ok(!availableDates(onLeave, 'offline', 'c-pune-fc', now).includes(date), 'clinic leave hides the date');
assert.deepEqual(generateSlots({ doctor: onLeave, mode: 'offline', clinicId: 'c-pune-fc', date, appointments: [], now }), []);
const onlineOnDate = availableDates(d1, 'online', undefined, now).includes(date);
assert.equal(availableDates(onLeave, 'online', undefined, now).includes(date), onlineOnDate, 'clinic leave does not block online');
const allLeave = { ...d1, leaves: [{ id: 'L2', from: date, to: date, scope: 'all' }] };
assert.ok(!availableDates(allLeave, 'online', undefined, now).includes(date), 'full leave blocks online too');

// schedule edits and leave never cancel bookings, but report the ones they strand
assert.deepEqual(strandedAppointments(d1, [booked], now), []);
assert.deepEqual(strandedAppointments(onLeave, [booked], now).map((a) => a.id), ['A1']);
const noMornings = { ...d1, schedules: d1.schedules.map((s) => (s.clinicId === 'c-pune-fc' ? { ...s, morning: undefined } : s)) };
assert.deepEqual(strandedAppointments(noMornings, [booked], now).map((a) => a.id), ['A1']);
const longerSlots = { ...d1, slotMinutes: 30 };
assert.deepEqual(strandedAppointments(longerSlots, [{ ...booked, time: '10:20' }], now).map((a) => a.id), ['A1'], '10:20 is not on a 30-min grid');

console.log('✓ scheduling checks passed');
