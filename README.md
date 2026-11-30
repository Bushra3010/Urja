# URJA

Ayurvedic healthcare + e-commerce platform.

| Folder | What | Status |
|---|---|---|
| [`customer-app/`](customer-app/) | Customer mobile app (Android, iOS, web preview) — Expo / React Native | Phase 1 UI/UX prototype |
| [`doctor-panel/`](doctor-panel/) | Doctor app for phone, tablet and web — Expo / React Native | Phase 3 prototype |
| [`shared/`](shared/) | Domain types (the API contract), slot & duplicate-booking rules, seed catalog — used by both apps | — |

Admin and super-admin panels will be added as sibling folders in later phases.
Each app's README explains how to run it. Scheduling rules are tested with `npx tsx ../shared/check-scheduling.ts` from either app folder.
