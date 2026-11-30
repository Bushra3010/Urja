/** Sanity checks for slot generation and duplicate-booking rules. Run: npx tsx scripts/check-scheduling.ts */
import assert from 'node:assert/strict';

import { doctors } from '../src/data/catalog';
import { availableDates, canModify, generateSlots, validateBooking } from '../src/services/scheduling';
import type { Appointment, Patient } from '../src/types';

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

console.log('✓ scheduling checks passed');
