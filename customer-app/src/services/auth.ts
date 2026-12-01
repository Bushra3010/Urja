/**
 * Authentication service (mock).
 *
 * Phase 2: replace with the real backend — SMS OTP via provider (MSG91 / Twilio / Firebase Auth),
 * email+password with hashed storage and verification e-mail, and Google Sign-In
 * (`expo-auth-session` / `@react-native-google-signin/google-signin`). Tokens should be stored
 * with `expo-secure-store`, never in AsyncStorage.
 */
import type { User } from '@/types';
import { newId } from '@/utils/format';

/** Demo OTP so the prototype can be clicked through. */
export const DEMO_OTP = '123456';

const wait = (ms = 700) => new Promise((r) => setTimeout(r, ms));

export const isValidPhone = (p: string) => /^[6-9]\d{9}$/.test(p.replace(/\D/g, '').slice(-10));
export const isValidEmail = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e.trim());
export const isStrongPassword = (p: string) => p.length >= 8 && /[A-Za-z]/.test(p) && /\d/.test(p);

export async function requestOtp(phone: string) {
  await wait();
  if (!isValidPhone(phone)) throw new Error('Enter a valid 10-digit Indian mobile number');
  return { sentTo: phone, expiresInSec: 60 };
}

export async function verifyOtp(phone: string, code: string): Promise<User> {
  await wait();
  if (code !== DEMO_OTP) throw new Error('Incorrect OTP. Please try again.');
  // Demo profile (matches the brand mockup) until the real backend returns the account.
  return { id: newId('U'), name: 'Rahul Sharma', email: 'rahul@gmail.com', phone, emailVerified: false, phoneVerified: true, provider: 'phone' };
}

export async function loginWithEmail(email: string, password: string): Promise<User> {
  await wait();
  if (!isValidEmail(email)) throw new Error('Enter a valid email address');
  if (password.length < 8) throw new Error('Incorrect email or password');
  return { id: newId('U'), name: email.split('@')[0], email, emailVerified: true, phoneVerified: false, provider: 'email' };
}

export async function loginWithGoogle(): Promise<User> {
  await wait(900);
  return { id: newId('U'), name: 'Google User', email: 'user@gmail.com', emailVerified: true, phoneVerified: false, provider: 'google' };
}

export async function register(input: {
  name: string;
  email: string;
  phone: string;
  password: string;
  gender?: User['gender'];
  dob?: string;
}): Promise<User> {
  await wait();
  if (input.name.trim().length < 2) throw new Error('Please enter your full name');
  if (!isValidEmail(input.email)) throw new Error('Enter a valid email address');
  if (!isValidPhone(input.phone)) throw new Error('Enter a valid 10-digit mobile number');
  if (!isStrongPassword(input.password)) throw new Error('Password must be 8+ characters with letters and numbers');
  return {
    id: newId('U'),
    name: input.name.trim(),
    email: input.email.trim(),
    phone: input.phone,
    gender: input.gender,
    dob: input.dob,
    emailVerified: false,
    phoneVerified: false,
    provider: 'email',
  };
}

export async function sendPasswordReset(email: string) {
  await wait();
  if (!isValidEmail(email)) throw new Error('Enter a valid email address');
  return true;
}
