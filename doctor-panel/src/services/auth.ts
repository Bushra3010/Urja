/**
 * Mock doctor authentication.
 *
 * Doctors don't self-register: URJA Admin creates the account and verifies credentials (Phase 4).
 * Production: SMS OTP provider + email/password with server-side hashing, short-lived tokens in
 * expo-secure-store, and optional 2FA for web sign-in.
 */
import { doctors } from '@urja/shared/catalog';

export const DEMO_OTP = '123456';
export const DEMO_PASSWORD = 'Urja@123';

/** Registered doctor accounts (would come from the backend). */
export const doctorAccounts = doctors.map((d, i) => ({
  doctorId: d.id,
  phone: `98000000${String(i + 1).padStart(2, '0')}`,
  email: `${d.name.replace(/^Dr\.?\s*/, '').split(' ')[0].toLowerCase()}@urja.health`,
}));

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export const isValidPhone = (p: string) => /^[6-9]\d{9}$/.test(p.replace(/\D/g, ''));
export const isValidEmail = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e.trim());

export async function requestOtp(phone: string) {
  await wait(500);
  const acc = doctorAccounts.find((a) => a.phone === phone.replace(/\D/g, ''));
  if (!acc) return { ok: false as const, error: 'This number is not registered as an URJA doctor. Please contact URJA Admin.' };
  return { ok: true as const };
}

export async function verifyOtp(phone: string, otp: string) {
  await wait(500);
  const acc = doctorAccounts.find((a) => a.phone === phone.replace(/\D/g, ''));
  if (!acc) return { ok: false as const, error: 'Account not found.' };
  if (otp !== DEMO_OTP) return { ok: false as const, error: 'Incorrect OTP. Please try again.' };
  return { ok: true as const, doctorId: acc.doctorId };
}

export async function loginWithEmail(email: string, password: string) {
  await wait(600);
  const acc = doctorAccounts.find((a) => a.email === email.trim().toLowerCase());
  if (!acc || password !== DEMO_PASSWORD) return { ok: false as const, error: 'Email or password is incorrect.' };
  return { ok: true as const, doctorId: acc.doctorId };
}

export async function sendPasswordReset(email: string) {
  await wait(500);
  return { ok: true as const, email };
}
