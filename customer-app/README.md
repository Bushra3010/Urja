# URJA — Customer App

Ayurvedic healthcare + e-commerce app for Android, iOS (and web preview).
Built with **Expo SDK 58 / React Native 0.88 / Expo Router / TypeScript**.

This is the **Phase 1 deliverable**: every screen and user flow from the requirements, clickable end to end,
running on a mock data/service layer. Phase 2 swaps the mocks for the real backend without touching screens.

## Run it

> Expo SDK 58 requires **Node.js ≥ 22.13** (install the current LTS).

```bash
npm install
npm run web       # browser preview
npm run ios       # iOS simulator (needs Xcode)
npm run android   # Android emulator
```

Demo login: any valid 10-digit mobile number, OTP **123456**. Or use “Browse as guest”.
In dev builds, the payment sheet has a **[Dev] Simulate a failed payment** link and orders have
**[Dev] Advance delivery status** to exercise retry and tracking flows.

Checks: `npm run typecheck` · `npm run lint` · `npx tsx ../shared/check-scheduling.ts` · `npx expo-doctor`

## Structure

```
src/
  app/                 Expo Router screens (file = route)
    (tabs)/            Bottom nav: Home · Doctors · Appointment · Shop · Profile
    welcome, login, otp, register, forgot-password
    doctor/[id]        Doctor profile, clinics, visiting days, timings, Google Maps
    book/[doctorId]    Booking: mode → city → clinic → date → slot → patient → payment
    appointment/[id]   Confirmation, cancel, reschedule, join consult, follow-up
    consult/[id]       Online consultation room (chat / audio / video UI, report sharing)
    product/[id], cart, checkout, order/[id], orders, wishlist, receipt
    records, payment-history, family, addresses, edit-profile, notifications,
    offers, wellness, health, article/[id], support, privacy, language, search
  components/          UI kit (ui.tsx), domain cards, booking/payment widgets, forms
  services/            scheduling (slots + duplicate rules), payments, auth   ← swap for real APIs
  store/AppStore.tsx   App state + actions, persisted to AsyncStorage            ← swap for API calls
  data/catalog.ts      Seed doctors, cities, clinics, products, offers, content   ← comes from Admin Panel later
  i18n/                English / Marathi / Hindi strings (missing keys fall back to English)
  theme/               Design tokens (colors, type, spacing, radius, shadow)
  types/               Domain models = the API contract for the backend
```

`src/types`, `src/services/scheduling.ts`, `src/utils/format.ts` and `src/data/catalog.ts` re-export from
[`../shared`](../shared), which the Doctor Panel uses too.

## Requirement coverage notes

- **Duplicate bookings** are blocked twice on the client: a slot already taken by anyone is unavailable,
  and the same patient can't book the same doctor twice on one day. Checks re-run right before payment and
  again at commit; a ref lock stops double-taps. **The backend must enforce the same rules atomically**
  (unique index on `(doctor_id, date, time) WHERE status='confirmed'`, slot hold during payment).
- **New doctors / cities / clinics** are pure data (`Doctor.schedules[]`, `clinics[]`) — no screen changes.
- **Guest browsing**: everything is browsable; booking, checkout and records route to login and return.

## What is mocked (Phase 2 work)

| Area | Prototype | Production |
|---|---|---|
| Auth | `services/auth.ts`, fixed OTP | SMS OTP provider, email verification, Google Sign-In, tokens in `expo-secure-store` |
| Payments | `simulatedGateway` | Razorpay / Cashfree / PhonePe PG; server-side order creation + signature verification |
| Video/audio | Static call UI | Video SDK (Agora / 100ms / Twilio / Daily) |
| Chat & files | Local state | E2E-encrypted chat; `expo-document-picker` → private encrypted storage |
| Notifications | In-app list | `expo-notifications` push + WhatsApp Business API + SMS |
| Data | AsyncStorage | Backend API; patient data encrypted at rest |
| Content translation | UI strings only | Per-language doctor/product content from CMS |
