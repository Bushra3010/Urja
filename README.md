# URJA

Ayurvedic healthcare + e-commerce platform.

| Folder | What | Status |
|---|---|---|
| [`customer-app/`](customer-app/) | Customer mobile app (Android, iOS, web preview) — Expo / React Native | Phase 1 UI/UX prototype |
| [`doctor-panel/`](doctor-panel/) | Doctor app for phone, tablet and web — Expo / React Native | Phase 3 prototype |
| [`admin-panel/`](admin-panel/) | Operations console for URJA staff, web-first, also tablet and phone — Expo / React Native | Phase 4 prototype |
| [`shared/`](shared/) | Domain types (the API contract), booking, order and payout rules, seed catalog — used by all apps | — |

The Super Admin panel will be added as a sibling folder in Phase 5.
Each app's README explains how to run it. Shared rules are tested from any app folder with `npx tsx ../shared/check-scheduling.ts` and `npx tsx ../shared/check-orders-payouts.ts`.
