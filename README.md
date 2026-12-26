This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://github.com/vercel/next.js/tree/canary/packages/create-next-app).

## الحالة الحالية

**آخر تحديث:** 2026-12-26

| البوابة | الصفحات | الحالة |
|---------|---------|--------|
| المريض | 22 | ✅ يعمل (HTTP + SQLite) |
| المريض القديم | 13 | ✅ يعمل |
| الصيدلي | 24 | ✅ يعمل |
| المخزن | 21 | ✅ يعمل |
| الإدارة | 15 | ✅ يعمل |
| Auth / مشترك | 9 | ✅ يعمل |
| **الإجمالي** | **104** | ✅ |

**الاختبارات:**
- Backend: 85/85 ✅ (`npm test`)
- Frontend: lint ✅ · build ✅ (104 صفحة)
- E2E: 21 نجح · 45 فشل · 14 متخطى (80 اختباراً)

**الباك إند:** `D:\DawaLink-Backend` (مُحدّث — CORS, `/api/pharmacist/patient-orders/*`, `/api/warehouses/search`)

**المعروف والمؤجل (لا يمنع التسليم):**
- ميزات Phase 3 (schema changes, SMTP, SSE, multipart upload)
- ميزات Phase 7 (CSP, middleware, rate limit)
- وحدات مخزن/صيدلي موسعة (دفعات، فروع، موظفون)

**التشغيل:**
- Frontend: `npm run dev` (3210) أو `npm run build && npx next start -p 3212`
- Backend: `npm run dev` (5050)
- معاً: `NEXT_PUBLIC_DATA_MODE=http NEXT_PUBLIC_API_BASE_URL=http://127.0.0.1:5050/api`

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.js`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Pharmacist demo interface

The pharmacy → warehouse workflow is available at `/pharmacist` and is completely separate from the patient interface.

- Demo login: `demo@pharmacy.example` / `demo1234` (one-click fill on `/pharmacist/login`).
- All data is fictional and stored locally under `maros-pharmacist-v1`; nothing is sent to a backend.
- Data provider is selected with `NEXT_PUBLIC_DATA_MODE=mock` (default). See `reports/20-pharmacist-api-integration-guide.md` for switching to a real API.
- Details: `reports/19-pharmacist-implementation-report.md`, `reports/21-pharmacist-testing-report.md`.

## Warehouse and Admin demo portals (2026-12-11)

Two independent demo portals were added on top of the existing pharmacist purchase-order model:

- **Warehouse portal:** `/warehouse/login` — `warehouse@demo.maro` / `demo1234` (warehouse `w1` only).
  Manage stock, medicines, offers, and decide on pharmacy purchase orders. Accepting an order
  reserves stock; completing it consumes stock and notifies the pharmacist.
- **Admin portal:** `/admin/login` — `admin@demo.maro` / `demo1234` for the limited admin role,
  and `superadmin@demo.maro` / `demo1234` for the demo-only Super Admin role.
  Monitor users, pharmacies, warehouses, catalogue, and both order models read-only.
  Only Super Admin can save platform settings and export the activity log as CSV.

All data is fictional and stored in browser `localStorage`. There is no backend, database,
API route, payment, GPS, email, SMS, or WhatsApp integration. No production authentication or
authorization is claimed.

- Demo guide: `docs/DEMO-GUIDE.md`
- Warehouse: `docs/WAREHOUSE-PORTAL.md`
- Admin: `docs/ADMIN-PORTAL.md`
- Super Admin: `docs/SUPER-ADMIN-DASHBOARD.md`
- Permissions: `docs/ADMIN-PERMISSIONS.md`, `docs/ADMIN-ROLE-ASSUMPTIONS.md`
- Integration: `docs/ORDER-INTEGRATION.md`
- Storage: `docs/DATA-STORAGE.md`
- Testing: `docs/TESTING.md`
- Responsive/accessibility: `docs/RESPONSIVE-ACCESSIBILITY.md`
- Limitations: `docs/LIMITATIONS-AND-NEXT-STEPS.md`
- Arabic final report: `reports/25-final-delivery-report-ar.md`

```bash
npm run lint
npm run build
npm run test:e2e
```

