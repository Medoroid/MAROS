# MAROS — Patient Orders API Integration Guide (Report 23)

**Date:** 2026-12-05
**Purpose:** Replace the mock patient-orders provider with a real Backend without changing pages.
**Status:** Skeleton only. No endpoint is implemented, deployed or called by default.

---

## 1. Abstraction already in place

UI imports only:

```js
import { getPatientOrdersService } from "@/lib/pharmacist/patient-orders/services/patient-orders-service";
```

`NEXT_PUBLIC_DATA_MODE` selects the implementation:

| Value | Implementation |
|---|---|
| `mock` (default) | `MockPatientOrdersService` |
| `http` | `HttpPatientOrdersService` |

The HTTP adapter reads `NEXT_PUBLIC_PHARMACIST_API_URL` and **throws before any network call if it is missing**. No fake endpoints were created.

The mock adapter owns `localStorage` through `patient-orders-repository.js`; screens never import the repository or the seed.

---

## 2. Service contract

```js
getPatientOrders(filters): Promise<PatientOrder[]>
getPatientOrderById(id): Promise<PatientOrder | null>
getPatientOrderSummary(): Promise<PatientOrderSummary>
getPrescriptionAttachment(orderId): Promise<Attachment | null>
reviewPrescription(orderId, decision, reason?): Promise<PatientOrder>
acceptPatientOrder(orderId): Promise<PatientOrder>
rejectPatientOrder(orderId, reason): Promise<PatientOrder>
updatePatientOrderStatus(orderId, status): Promise<PatientOrder>
getPatientOrderHistory(orderId): Promise<TimelineEvent[]>
getPatientOrderNotifications(): Promise<PatientOrderNotification[]>
markPatientNotificationAsRead(id): Promise<void>
markAllPatientNotificationsAsRead(): Promise<void>
resetPatientOrdersDemo(): Promise<void>   // demo only
```

Every method is async. The real adapter must preserve the enriched shape: `patient`, `items[]` (with `medicine`, `unitPrice`, `lineTotal`), `attachment` and `events[]` must be present so screens never look up catalog data.

---

## 3. Data contract

### PatientOrder

```ts
{
  id: string;                 // "MR-5001"
  orderNumber: string;
  patientId: string;
  pharmacyId: string;
  lines: { offerId: string; qty: number }[];
  prices: Record<string, number>;   // immutable snapshot at creation
  subtotal: number;
  fee: number;
  discount: number;
  total: number;                    // subtotal + fee - discount
  address: {
    label, street, building?, floor?, apt?, notes?, phone?
  };
  payment: "cash" | "card_on_delivery";
  status: "awaiting_rx" | "received" | "preparing" | "out" | "delivered";
  pharmacyDecision: "pending" | "accepted" | "rejected";
  decisionReason: string;
  requiresPrescription: boolean;
  rxUploaded: boolean;
  attachmentId: string | null;
  prescriptionReview: "not_required" | "pending" | "approved" | "rejected";
  prescriptionRejectReason: string;
  note: string;
  createdAt: string;          // ISO
  updatedAt: string;          // ISO
  events: TimelineEvent[];
  // enriched read-only fields
  patient: { id, name, phone };
  items: { offerId, medicineId, qty, unitPrice, lineTotal, medicine }[];
  attachment: { id, fileName, mimeType, sizeLabel, url, label } | null;
}
```

### TimelineEvent

```ts
{
  id: string;
  at: string;
  fromStatus: PatientStatus | null;
  toStatus: PatientStatus | null;
  fromReview?: ReviewStatus | null;
  toReview?: ReviewStatus | null;
  kind?: "status" | "prescription" | "upload";
  actor: string;
  note: string;
}
```

Status and review events must stay separate. A prescription approval is **not** a status transition.

### Summary

```ts
{
  total, newOrders, awaitingRx, accepted, received,
  preparing, out, delivered, outOrDelivered, rejected,
  latest: PatientOrder[]
}
```

### Notification

```ts
{
  id, category: "patient_order", type, title, body,
  orderId, createdAt, read: boolean
}
```

---

## 4. Suggested HTTP operations

| # | Method | Path | Request | Success | Notes |
|---|---|---|---|---|---|
| 1 | GET | `/pharmacist/patient-orders` | query: `q,status,decision,rx,review,dateFrom,dateTo,sort,quick` | `200` `PatientOrder[]` | Server-side filtering/sorting |
| 2 | GET | `/pharmacist/patient-orders/summary` | — | `200` summary | Register **before** `/:id` |
| 3 | GET | `/pharmacist/patient-orders/:id` | — | `200` order / `404` | `id` accepts id or order number today |
| 4 | GET | `/pharmacist/patient-orders/:id/prescription` | — | `200` attachment / `404` | Signed/expiring URL in real Backend |
| 5 | POST | `/pharmacist/patient-orders/:id/prescription/review` | `{decision:"approved"\|"rejected", reason?}` | `200` order / `409` | Reason mandatory for rejected |
| 6 | POST | `/pharmacist/patient-orders/:id/accept` | — | `200` order / `409` | Idempotent under retry |
| 7 | POST | `/pharmacist/patient-orders/:id/reject` | `{reason}` | `200` order / `409` | Reason mandatory |
| 8 | PATCH | `/pharmacist/patient-orders/:id/status` | `{status}` | `200` order / `409` | Only allowed transitions |
| 9 | GET | `/pharmacist/patient-orders/:id/history` | — | `200` events | Newest or oldest per product decision |
| 10 | GET | `/pharmacist/patient-orders/notifications` | — | `200` notifications | Scoped to session pharmacy |
| 11 | PATCH | `/pharmacist/patient-orders/notifications/:id/read` | — | `204` / `404` | Idempotent |
| 12 | PATCH | `/pharmacist/patient-orders/notifications/read-all` | — | `204` | Scoped to session pharmacy |

The demo reset has no endpoint and must remain demo-only.

### Query semantics

- `q`: case-insensitive match on order number, patient name or phone.
- `rx`: `"true" | "false"`.
- `quick`: `new | awaiting_rx | accepted | preparing | out | completed | rejected`; these are filters over existing fields, not new statuses.
- `sort`: `date_desc` (default) `| date_asc | total_desc | total_asc`.
- `dateFrom/dateTo`: inclusive calendar dates; server should use the pharmacy timezone, not UTC-only.

---

## 5. Business rules the Backend must enforce

1. **Status vocabulary is fixed** to `awaiting_rx | received | preparing | out | delivered`.
2. Allowed transitions: `awaiting_rx → received → preparing → out → delivered`; `delivered` is terminal.
3. Accepted decision is required before any fulfillment transition.
4. Rejected orders cannot be accepted or moved.
5. Rejection requires a non-empty reason; prescription rejection too.
6. **Assumption to confirm:** acceptance requires an approved prescription when `requiresPrescription`.
7. `awaiting_rx` cannot move while the review is not approved.
8. Prices are immutable snapshots; never recompute line totals from current offers.
9. `total = subtotal + fee - discount`.
10. Only orders for the authenticated pharmacy are visible; reject cross-tenant ids with `404` (not `403`, to avoid enumeration).
11. Mutating operations must be idempotent or guarded against double submit. Use an idempotency key or conditional update on `updatedAt`/version.
12. Every mutation appends exactly one audit event and one notification in the same transaction.
13. Prescription files must be private, short-lived signed URLs; never expose a public bucket path.
14. Do not accept client-supplied prices, patient identity or pharmacy identity.

---

## 6. Response and error contract

Suggested error body:

```json
{
  "error": {
    "code": "INVALID_TRANSITION",
    "message": "انتقال الحالة غير مسموح به.",
    "details": { "from": "delivered", "to": "preparing" }
  }
}
```

| HTTP | Code | When |
|---|---|---|
| 400 | `VALIDATION_ERROR` | Missing reason, bad status, bad date |
| 401 | `UNAUTHENTICATED` | No session |
| 403 | `FORBIDDEN` | Session lacks patient-order permission |
| 404 | `ORDER_NOT_FOUND` | Unknown id or other pharmacy |
| 409 | `INVALID_TRANSITION` / `ALREADY_DECIDED` | Stale or illegal action |
| 422 | `PRESCRIPTION_REQUIRED` | Accept before approval (if the rule is confirmed) |
| 500 | `INTERNAL` | Unexpected |

The UI currently shows `Error.message` from the service, so a localized `message` is required.

---

## 7. Migration steps

1. Implement the endpoints and freeze the JSON shape above.
2. Set `NEXT_PUBLIC_PHARMACIST_API_URL`.
3. Set `NEXT_PUBLIC_DATA_MODE=http`.
4. Keep the mock files for local demos; do not delete the demo dataset.
5. Add adapter tests against a contract fixture; screens should not change.
6. Replace the demo-only reset action with a guarded dev tool or remove it from the admin UI.
7. Wire real notification delivery separately (out of scope).

### Known adapter gaps to close

- `HttpPatientOrdersService.getPatientOrders` sends an empty `?` when no filters exist; harmless, but trim it.
- HTTP errors currently collapse to `طلب API فشل (status)`; parse the error body for localized messages.
- The HTTP adapter does not validate enriched fields; add a schema check at the boundary.
- Real file upload is not implemented; only attachment fetch/review.

---

## 8. Questions for Backend / Product

1. Is acceptance allowed before prescription approval? (current demo: no)
2. Who may reject a prescription — any pharmacist, or only a licensed reviewer?
3. Is the rejection reason visible to the patient? For how long?
4. Are status changes event-sourced/audited with actor identity and device?
5. What is the timezone used for “today” filters?
6. Should delivered/rejected orders be immutable forever, or reopenable by support?
7. Is `out` updated by a courier webhook, the pharmacist, or both?
8. What is the retention policy for prescription images and audit logs?
9. Do notifications require read receipts per pharmacist or per pharmacy?
10. What is the idempotency key for accept/reject under retries?
