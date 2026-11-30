/**
 * Mock Admin authentication: email + password, then a one-time code to the admin's phone (2FA).
 *
 * Admin accounts are created by Super Admin (Phase 5). Production: server-side password hashing,
 * OTP via SMS provider, short-lived session tokens (httpOnly cookie on web, expo-secure-store on
 * devices) and automatic sign-out after inactivity.
 */
export const DEMO_EMAIL = 'admin@urja.health';
export const DEMO_PASSWORD = 'Urja@123';
export const DEMO_OTP = '123456';

export type AdminUser = { name: string; email: string; phoneMasked: string; role: 'admin' };

const accounts: (AdminUser & { password: string })[] = [
  { name: 'Operations Admin', email: DEMO_EMAIL, phoneMasked: '+91 ••••• ••210', role: 'admin', password: DEMO_PASSWORD },
];

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export const isValidEmail = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e.trim());

export async function checkPassword(email: string, password: string) {
  await wait(500);
  const acc = accounts.find((a) => a.email === email.trim().toLowerCase());
  if (!acc || acc.password !== password) return { ok: false as const, error: 'Email or password is incorrect.' };
  return { ok: true as const, phoneMasked: acc.phoneMasked };
}

export async function verifyCode(email: string, code: string) {
  await wait(400);
  const acc = accounts.find((a) => a.email === email.trim().toLowerCase());
  if (!acc) return { ok: false as const, error: 'Account not found.' };
  if (code !== DEMO_OTP) return { ok: false as const, error: 'Incorrect code. Please try again.' };
  const { password: _pw, ...user } = acc;
  return { ok: true as const, user };
}
