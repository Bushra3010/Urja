# URJA Admin Panel (Phase 4)

Web-first operations console for URJA staff. Same stack as the other apps (Expo SDK 58, Expo Router,
TypeScript), so it also runs on tablets and phones: sidebar on screens 900px and wider, bottom bar + "More" menu on phones.

```bash
npm install
npm run web        # http://localhost:8083
```

Demo sign-in: `admin@urja.health` / `Urja@123`, then code `123456`.

> **Scope needs your review.** The project brief names "Phase 4: Admin Panel" without a feature list. The scope
> below was derived from what the customer app and Doctor Panel need someone to run. Platform-wide settings
> (admin users and roles, the platform fee) are left for Super Admin (Phase 5).

## What an admin can do

| Section | |
|---|---|
| Dashboard | Today's bookings and orders, 30-day sales, a "needs attention" list linking to every queue |
| Appointments | All doctors, clinics and online; search and filter; reschedule (same slot and duplicate rules as the apps) or cancel with a reason and automatic refund; a list of bookings stranded by a doctor's timing change, leave or suspension |
| Orders | New → confirmed → dispatched (courier + AWB) → out for delivery → delivered; cancel before dispatch; approve or reject returns; plain-packaging warning for sexual-wellness items |
| Doctors | Add a doctor (creates an invited Doctor Panel account), check council registration, edit profile and fees, suspend / re-activate, approve or reject profile changes sent from the Doctor Panel |
| Customers | Search, bookings and orders per customer, block / unblock with a reason. **No medical records**: prescriptions, reports and consult notes stay between patient and doctor |
| Products | Catalogue editor, price/MRP, stock with quick restock, list / hide, low-stock view |
| Payments | Online transactions, refund queue, weekly doctor payouts (create, then mark paid with UTR) |
| Support | Tickets from customers and doctors, quick replies, open / waiting / resolved |
| Reviews | Auto-flagged reviews (1-star, phone numbers, abuse), hide / restore |
| Marketing | Coupons, home-screen banners, push notifications to all customers, one city, or doctors |
| Content | Awareness articles and daily health tips |
| Clinics | Add / edit / close clinics, add cities |
| Account | Activity log of every admin action, sign out |

## Rules shared with the other apps (`../shared`)

- `scheduling.ts`: slot generation, duplicate booking, leave and stranded bookings.
- `payouts.ts`: what a doctor is owed. Completed visits paid **online through URJA**, minus `PLATFORM_FEE`. Fees paid at the clinic desk are kept by the doctor. The Doctor Panel's earnings use the same function.
- `orders.ts`: order steps, when an order can still be cancelled, refund amounts.
- Stock comes off the shelf when an order is **confirmed**, and goes back when a confirmed order is cancelled or a return is approved.
- Schedule changes and suspensions never cancel bookings automatically. They are listed under Appointments → Needs attention.

Tests: `npx tsx ../shared/check-scheduling.ts` and `npx tsx ../shared/check-orders-payouts.ts`.

## What is mocked

- Sign-in (`src/services/auth.ts`), SMS, push notifications, the payment gateway (refunds and payouts only change status) and the courier.
- All data is generated around today's date (`src/services/seed.ts`) and saved on the device (`src/store/AdminStore.tsx`). Account → Reset demo data regenerates it.
- The three apps do not share data yet. A booking made in the customer app does not appear here, and a doctor added here can't sign in to the Doctor Panel, until a backend connects them.
- `PLATFORM_FEE = 10%` is a placeholder.
