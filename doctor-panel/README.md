# URJA — Doctor Panel

Phase 3 prototype: the app URJA doctors use to run their day. One Expo codebase for
**Android, iOS, tablet and web** — a sidebar layout on screens ≥ 900 px wide, bottom tabs on phones.
Built with **Expo SDK 58 / React Native 0.88 / Expo Router / TypeScript**, same stack and brand as the customer app.

The original requirements only list "Doctor Panel Development" as Phase 3, so the scope below was derived from
what the customer app needs from a doctor. Review it before Phase 3 development starts.

## Run it

> Expo SDK 58 requires **Node.js ≥ 22.13**.

```bash
npm install
npm run web       # http://localhost:8082
npm run ios
npm run android
```

Demo login: mobile **9800000001**, OTP **123456** (Dr. Anjali Deshpande), or `anjali@urja.health` / `Urja@123`.
Numbers 9800000001–06 sign in as the six catalog doctors. Each doctor gets ~6 weeks of generated
appointments, patients, prescriptions and payouts around today's date.

Checks: `npm run typecheck` · `npm run lint` · `npx tsx ../shared/check-scheduling.ts` · `npx expo-doctor`

## What's in it

| Area | Screens |
|---|---|
| Sign-in | Mobile OTP, email + password, forgot password. No self-registration — Admin creates doctor accounts. |
| Dashboard | Today's count, completed, waiting, 30-day earnings, next patient with one-tap action, week view, recently shared reports, "accepting online consults now" toggle, alerts for bookings outside current timings |
| Schedule | By day (with per-day counts), upcoming, past, cancelled; filter by online / each clinic |
| Appointment | Patient summary + allergies, mark arrived, start consult, write prescription, complete, mark fee collected, reschedule, no-show, cancel with reason (auto refund), previous visits |
| Online consult | Video / audio / chat-only room, quick replies, shared reports and allergies side panel |
| Prescription | Ayurvedic Rx: complaints, vitals, vikriti, diagnosis, medicines (dose, 1-0-1 frequency, timing, anupana, duration), diet / lifestyle / yoga, follow-up, private notes, templates, allergy check, store products patients can order |
| Patients | Searchable list, confidential record (masked phone, allergies, conditions, prakriti, reports, prescriptions, visit history), book follow-up |
| Availability | Clinic visiting days + morning/evening sessions, online hours, slot length, leave / blocked dates, "next 7 days as patients see it" |
| More | Earnings & payouts, reviews with replies, notifications, templates, profile (fee / qualification changes need Admin approval), language EN/MR/HI, privacy & data-access log, support, log out / wipe device |

## Rules shared with the customer app (`../shared`)

`shared/` holds the domain types, slot generation, duplicate-booking rules and seed catalog. Both apps
import it as `@urja/shared/*`, so the doctor's availability and the customer's bookable slots can't drift apart.

- **Duplicate bookings**: same rules as customer booking (slot taken / same patient same doctor same day),
  enforced for doctor reschedules and follow-ups too. Completed and no-show visits still hold their slot.
- **Schedule changes and leave never cancel bookings.** Bookings they strand are listed on the dashboard,
  the Availability tab and the appointment itself until the doctor reschedules or cancels each one.
- **Confidentiality**: doctors only see their own patients; every record/report open is written to an
  access log; phone numbers are masked; private notes never reach the patient.

## Mocked (production work)

| Area | Prototype | Production |
|---|---|---|
| Auth | Fixed OTP / password | SMS OTP + hashed passwords, short-lived tokens in `expo-secure-store`, 2FA on web |
| Data | AsyncStorage, generated per doctor | Backend API scoped to the doctor; server-side access log |
| Consult | Simulated call UI | Encrypted video SDK, chat persisted server-side |
| Notifications | In-app list | Push + SMS/WhatsApp to doctor and patient |
| Payouts | Generated, 10 % platform fee placeholder | Payment gateway settlements; fee configured in Admin Panel |
| Customer ↔ doctor | Separate demo data | One backend — a booking in the customer app appears here |
