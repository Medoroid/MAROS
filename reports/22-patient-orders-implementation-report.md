# MAROS — Pharmacist Patient Orders Implementation Report (Report 22)

**Date:** 2026-12-05
**Scope:** Workflow A — patient orders arriving at the pharmacist (`patient → pharmacy`). The patient interface, patient order model, patient statuses and the pharmacy → warehouse purchase workflow are untouched.

---

## 1. What was delivered

| Area | Result |
|---|---|
| Dedicated list route | `/pharmacist/patient-orders` |
| Dedicated details route | `/pharmacist/patient-orders/[id]` |
| Search / filter / sort / pagination | Order number, patient name/phone, decision, execution status, Rx requirement, Rx review, date range, 4 sort modes, load-more |
| Summary metrics | Total, new, awaiting Rx, accepted, preparing, out for delivery, delivered, rejected |
| Order details | Patient/delivery data, line items with snapshotted prices, subtotal/fee/total, prescription panel, timeline, actions |
| Decision workflow | Accept, reject with mandatory reason |
| Prescription workflow | Demo preview, approve, reject with mandatory reason |
| Fulfillment workflow | Only the existing patient statuses: `received → preparing → out → delivered` |
| Notifications | Patient-order notifications separated from supply notifications, unread state, deep links |
| Dashboard | Dedicated “طلبات المرضى” panel with metrics, latest orders and unread hint |
| Navigation | Separate “طلبات المرضى” group, visually distinct from “توريد المخازن” |
| Persistence | Separate `localStorage` namespace `maros-pharmacist-patient-orders-v1` |
| Service abstraction | Mock provider active by default, HTTP skeleton for the future Backend |
| E2E suite | `tests/patient-orders.spec.js` (14 tests) |

---

## 2. Routes

| Route | File | Purpose |
|---|---|---|
| `/pharmacist/patient-orders` | `app/pharmacist/(dashboard)/patient-orders/page.jsx` | Incoming orders list, metrics, filters, pagination |
| `/pharmacist/patient-orders/[id]` | `app/pharmacist/(dashboard)/patient-orders/[id]/page.jsx` | Full order review and permitted actions |

Both pages export `instant = false` because the demo dataset is loaded by a client provider behind the pharmacist session guard. This matches the existing pharmacist pages and avoids Next.js 16 instant-navigation validation.

The routes stay inside the existing `(dashboard)` route group, so authentication, shell, mobile drawer and bottom bar are unchanged.

---

## 3. Main files

| Layer | Files |
|---|---|
| Routes | `app/pharmacist/(dashboard)/patient-orders/page.jsx`, `.../[id]/page.jsx` |
| Screens | `components/pharmacist/patient-orders-screen.jsx`, `patient-order-details-screen.jsx` |
| Shared UI | `components/pharmacist/patient-order-badges.jsx`, `ph-dialog.jsx` |
| Provider | `components/pharmacist/patient-orders-provider.jsx` (mounted in `app/pharmacist/layout.jsx`) |
| Domain rules | `lib/pharmacist/patient-orders/utils/patient-order-status.js` |
| Dataset validation | `lib/pharmacist/patient-orders/utils/patient-order-validation.js` |
| Demo dataset | `lib/pharmacist/patient-orders/mock-data/*` |
| Repository | `lib/pharmacist/patient-orders/repositories/patient-orders-repository.js` |
| Services | `services/patient-orders-service.js` (factory), `mock-patient-orders-service.js`, `http-patient-orders-service.js` |
| Integration points | `pharmacist-shell.jsx`, `dashboard-screen.jsx`, `notifications-screen.jsx` |
| Tests | `tests/patient-orders.spec.js` |

No page imports a mock dataset directly. Pages consume the provider → service abstraction only.

---

## 4. Preserved lifecycle

`status` keeps exactly the five patient-model values and meanings:

| Value | Arabic label | Meaning |
|---|---|---|
| `awaiting_rx` | في انتظار مراجعة الروشتة | Patient must upload a prescription |
| `received` | تم استلام الطلب | Order reached the pharmacy |
| `preparing` | الصيدلية بتجهز الطلب | Pharmacy is preparing items |
| `out` | الطلب خرج للتوصيل | Out for delivery — **no courier integration or new meaning** |
| `delivered` | تم تسليم الطلب | Delivered and closed |

Two adapter-only fields are added **outside** the patient model:

- `pharmacyDecision`: `pending | accepted | rejected`
- `prescriptionReview`: `not_required | pending | approved | rejected`

They are demo contract fields pending Backend confirmation; they do not alter `lib/store.jsx`.

### Allowed transitions

```
awaiting_rx ──(Rx approved)──→ received ──→ preparing ──→ out ──→ delivered
delivered: terminal
rejected order: no status changes
pending decision: no fulfillment changes
```

`canAccept`, `canReject`, `canReviewPrescription`, `allowedNextStatuses`, `isStatusTransitionAllowed` and `blockedReason` are the single source of truth. The UI renders reasons instead of disabled or dead buttons.

### Rejection

- Order rejection requires a non-empty reason and is final in the demo.
- Prescription rejection requires a non-empty reason.
- A rejected order cannot be accepted or moved forward.

---

## 5. Prescription workflow (demo)

1. An order needs a prescription when at least one medicine has `rx === true`.
2. `rxUploaded` is true only when the patient supplied the demo attachment.
3. Pharmacist can preview the local SVG attachment (`/images/demo-prescription.svg`).
4. Pharmacist can approve or reject the review.
5. Approval or rejection creates a timeline event with the review transition, not a status transition.
6. If an accepted order is still `awaiting_rx` when the review is approved, the mock moves it to `received` and records that automatic step.

**No medical validation is performed.** The attachment is fictional and the screen says so.

### Acceptance rule needing Backend confirmation

The prompt does not define whether a prescription-required order may be accepted before the prescription is approved. This implementation uses the stricter reading:

> A prescription-required order cannot be accepted until `prescriptionReview === "approved"`.

This is intentionally visible in the UI and in the status helper. The Backend must confirm or relax it; if it is relaxed, only `canAccept` and the copy need to change.

---

## 6. Demo dataset

| Item | Count |
|---|---|
| Patient orders | 20 (`MR-5001` … `MR-5020`) |
| Fictional patients | 15 |
| Prescription attachments | 2 demo SVGs |
| Seeded patient notifications | 5 |
| Order statuses | `awaiting_rx: 5`, `received: 7`, `preparing: 3`, `out: 2`, `delivered: 3` (one `received` order is rejected) |

### Summary values

| Metric | Value |
|---|---|
| Total | 20 |
| New / pending decision | 8 |
| Awaiting prescription review (non-rejected) | 2 |
| Accepted | 10 |
| Preparing | 3 |
| Out for delivery | 2 |
| Delivered | 3 |
| Rejected | 2 |

The dataset deliberately covers:

- accepted/rejected/pending decisions,
- prescriptions not required, not uploaded, pending, approved, rejected,
- all five statuses,
- a 3-item order, a minimal optional-address order, and rejected orders,
- snapshotted prices and fee per order.

### Data integrity

`validatePatientOrderDataset` checks:

- unique order ids and valid patient/pharmacy/medicine/offer references,
- all lines belong to order's pharmacy,
- valid status/decision/review values,
- every line has a positive price snapshot,
- `subtotal` and `total = subtotal + fee`,
- attachments exist when required,
- no approved review without an attachment,
- no rejected order or Rx-blocked order in `preparing/out/delivered`,
- every order has a timeline.

Errors surface in development only; production UI never crashes because of a bad seed.

---

## 7. UI / UX

- Arabic-first RTL, existing MAROS tokens and Cairo/Outfit typography.
- Dense pharmacy-console tables and flat panels; no gradients, giant cards or decorative illustrations.
- New orders have a restrained warning tint, dot and “جديد” label.
- Decision, execution status, Rx requirement and Rx review are four separate visual concepts.
- Search and filters sit in one panel; quick chips are shortcuts over the same fields.
- Load-more pagination keeps 8 rows per page.
- Details page uses a main column + action sidebar on `xl`, stacking on mobile.
- Timeline shows actor, timestamp, note and status/review before → after.
- Confirmation dialogs trap focus, close on Escape/backdrop and restore focus to the trigger.
- All destructive actions use explicit Arabic confirm labels; no dead buttons.
- Demo-only messaging appears on list, details, prescription preview and notifications.

---

## 8. Separation from warehouse purchasing

- New nav group “طلبات المرضى” with its own icon and unread dot, separate from “توريد المخازن”.
- Separate service factory and separate storage key.
- Patient notifications carry `category: "patient_order"`; supply notifications keep the old shape and links.
- No warehouse order, cart, offer, status or purchase test was modified.
- The only shared layer is the existing UI kit and formatting helpers.

---

## 9. Known limitations

- Client-side demo only; no real authentication, authorization or server persistence.
- No real-time refresh between patient and pharmacist apps.
- No push/SMS/email; notifications are derived from local actions.
- No payment, courier, delivery tracking or map integration.
- Prescription review is a visual simulation; no OCR, no medical validation, no file upload.
- The demo attachment is one local SVG reused for two seeded records.
- The stricter acceptance rule above is an assumption, not an approved business rule.
- Responsive verification is limited to the automated no-overflow sweep; deep keyboard-only testing of every dialog is not automated.
