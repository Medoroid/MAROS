# MAROS — Patient Orders Testing Report (Report 24)

**Date:** 2026-12-05
**Scope:** Workflow A pharmacist patient-orders screens, service, persistence and E2E suite.

---

## 1. Environment

| Item | Value |
|---|---|
| Framework | Next.js 16.4.6 (App Router, Turbopack) |
| Runtime | React 19.3.0, React Compiler enabled |
| Test runner | Playwright 1.65 |
| Server | `npm run start -- -p 3210` |
| Browser | Chromium, `ar-EG`, RTL |
| Storage reset | `maros-pharmacist-v1` and `maros-pharmacist-patient-orders-v1` |
| Viewports | 390 × 844, 768 × 1024, 1440 × 900 |

The suite is `tests/patient-orders.spec.js` and resets both demo namespaces before every test.

---

## 2. Automated test inventory (14 tests)

| # | Test | Covers |
|---|---|---|
| 1 | Summary metrics reflect the seeded dataset | totals, new, awaiting Rx, accepted, preparing, out, delivered, rejected, page size |
| 2 | Search by order number and patient name, real empty state | search, no-results, clear filters |
| 3 | Quick and advanced filters narrow the dataset | quick chips, decision/status/Rx/review filters, no invented statuses |
| 4 | Sorting and load-more pagination are deterministic | date asc/desc, total sort, 8 → 16 → 20 |
| 5 | Details page shows patient, items, snapshots and timeline | patient data, 3 items, `unitPrice × qty = lineTotal`, subtotal + fee = total, reload |
| 6 | Prescription preview and demo review unblock acceptance | preview dialog, image, approve, accept, automatic `awaiting_rx → received`, reload |
| 7 | Accept unlocks the fulfillment chain and persists | accept, reject duplicate, `received → preparing → out → delivered`, terminal state, reload |
| 8 | Rejecting requires a reason and blocks transitions | disabled confirm, reason, rejected badge, reason display, no next status, reload |
| 9 | Blocked orders expose honest reasons | no Rx upload, rejected Rx, delivered terminal, rejected order |
| 10 | Patient notifications are separated and linked | category filter, deep link to details, mark one read |
| 11 | Prescription rejection requires a reason | disabled confirm, reason, rejected review, acceptance blocked, reload |
| 12 | A single accept creates exactly one decision/notification | duplicate guard, localStorage count, reload |
| 13 | Unknown order id renders a recoverable state | `MR-9999`, empty state, back link |
| 14 | No page-level horizontal overflow at 390/768/1440 | list + details at three viewports |

This maps to the requested 19 behaviours: summary, search, filters, details, items, price snapshots, preview, review, accept, reject reason, invalid transitions, timeline, notifications, persistence, duplicate prevention, invalid id and the three responsive widths.

---

## 3. Static verification performed

| Check | Result |
|---|---|
| `npx eslint` on all new screens, badges, dialog, services, rules, routes and test file | **Pass** — 0 errors, 0 warnings |
| Dataset integrity rules (code review) | 20 orders, all lines reference `p1-*` offers, totals equal `subtotal + fee`, rejected orders never in preparation states |
| Route files present | `/pharmacist/patient-orders`, `/pharmacist/patient-orders/[id]` |
| Route config | Both export `instant = false` |
| Storage isolation | Separate key; no writes to `maros-state-v1` or `maros-pharmacist-v1` |
| Service boundary | Pages import the provider/service only; no page imports mock data |
| Nav separation | “طلبات المرضى” group distinct from “توريد المخازن” |
| Notification routing | Patient notes link to `/pharmacist/patient-orders/:id`; supply notes keep `/pharmacist/orders/:id` |
| Dialog accessibility | `role="dialog"`, `aria-modal`, labelled title, focus trap, Escape, backdrop, focus restore |

---

## 4. Build and execution status

**Not executed in this environment.** The DSH file sandbox denies child-process writes under the workspace, including `.next`:

```
Error: EPERM: operation not permitted, open '.next/trace'
Error: An IO error occurred while attempting to create and acquire the lockfile
```

The same denial affects a plain `node -e "fs.writeFileSync(...)"` in the workspace, so it is an environment restriction, not a Next.js or application error. `npx eslint` executes read-only and passed.

To verify on a normal machine:

```bash
npm run lint
npm run build
npm run test:e2e -- tests/patient-orders.spec.js
```

The Playwright config starts its own production server on port 3210. If a server is already running, stop it first; otherwise the `webServer` reuse setting may serve a stale build.

### Expected demo counts at first load

| Metric | Expected |
|---|---|
| Total | 20 |
| New | 8 |
| Awaiting Rx | 2 |
| Accepted | 10 |
| Preparing | 3 |
| Out | 2 |
| Delivered | 3 |
| Rejected | 2 |

If these differ, check that `maros-pharmacist-patient-orders-v1` was cleared and that the latest build is running.

---

## 5. Test design notes and known risks

- Reset removes both demo namespaces **before** reload; otherwise a previous accept/reject persists.
- Assertions on numbers use `data-value` attributes because visible text uses Arabic-Indic digits.
- Summary badges are asserted with `.first()` because the same badge also appears in the action sidebar.
- Toast assertions that could also match timeline notes use `{ exact: true }`.
- The responsive test asserts **page-level** horizontal overflow, not internal table scrolling. Tables intentionally scroll inside their panel at 390 px.
- The notification deep-link test scopes to the accepted note rather than relying on sort order, so it is independent of the machine clock.
- Test 7 expects exactly 5 timeline events for `MR-5001` after accept + three transitions; if seed events change, update the expectation.
- No visual regression snapshots are included; MAROS intentionally avoids brittle pixel assertions.

---

## 6. Recommended next verification (not done here)

1. Run the full suite, not only the new file, to confirm no shared UI regression.
2. Re-run at 390/768/1440 in a real mobile browser (Chromium emulation only here).
3. Add a contract test for `HttpPatientOrdersService` once endpoints exist.
4. Add an accessibility scan (axe) for the details page and dialogs.
5. Manually verify keyboard-only accept/reject and screen-reader announcement of toasts.
6. Verify the stricter acceptance rule with Product/Backend before production.
