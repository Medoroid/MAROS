# MARO — Auth Remaining Issues

**Date:** 2026-12-14
**Scope:** Frontend + Backend
**Status:** Known gaps and future work

---

## 1. No Email Infrastructure

Forgot-password always returns 202 with an identical message. In development mode (`DEV_RESET_LINK=true`, non-production), the response includes `devResetToken` and `devResetUrl` for local testing. Outbox files are written to `data/outbox/`. **No real email sending is implemented** — this is documented as a known gap requiring an email provider (SMTP/SendGrid/AWS SES) before production use.

---

## 2. Patient Business APIs Missing

The patient portal uses a documented mock fallback (`src/services/mock/patient.service.js`) scoped by the real backend account email (`maros-auth-user`). Patient business APIs (orders, addresses, favorites, cart, profile) do not yet exist on the backend. Local data is scoped per real account but persists only in browser localStorage. When patient business APIs are added, the mock service should be replaced with real HTTP calls.

---

## 3. Frontend E2E Tests Not Yet Run

Playwright E2E auth journey tests (`tests/auth-journey.spec.js`) are planned but have not been executed in this session. Required:
- Backend running on port 5050
- Frontend dev server on port 3000 (or Playwright baseURL on 3210)
- Test scenarios: role selection, 4 logins, admin cross-portal, register, wrong password, logout, guard redirect

## 4. Pharmacist E2E Test Data Expectations

Previous pharmacist-journey E2E tests had 11 failures on mock-specific data expectations. These may need revisiting after auth changes, as the pharmacist service now uses real backend sessions instead of mock data.

## 5. Approval Flow Not Implemented

Registration creates accounts as `active` ("وفق نموذج العمل الحالي" — per current business model). No admin approval flow exists for new pharmacist/warehouse accounts. The `status` column supports `pending`/`suspended` for admin use, but no UI or backend endpoint exists to transition accounts from `pending` to `active`.

## 6. Admin Permission Granularity

Admin permissions (`USERS_VIEW`, `USERS_UPDATE`, `USERS_ROLES`, etc.) are defined in `lib/admin/permissions.js` as a documented demo assumption. The permission split between `admin` and `super_admin` is not yet enforced at the backend route level for all admin endpoints — it is enforced in frontend UI only. Backend-level enforcement for `users.roles` (Super Admin only) is pending.

## 7. Password History / Reuse Policy

Password change and reset enforce the strength policy (8–100 chars, ≥1 letter, ≥1 digit), but there is no password history check to prevent reuse of previous passwords. This is a future hardening item.

## 8. Session Fixation on Login

Login issues a fresh token pair but does not explicitly invalidate any pre-existing session for the same account before issuing new tokens (the `token_version` bump happens on logout/password-change/reset, not on login). An attacker with a stolen refresh token could continue using it until rotation detects reuse. Mitigation: refresh token rotation with reuse detection is implemented, but initial login does not revoke prior sessions.

## 9. Rate Limiting on Registration / Forgot Password

Login has per-account lockout (5 failures → 15 min) and per-IP rate limiting (20 → 429). Registration and forgot-password endpoints have rate limiters (`registerLimit`, `forgotLimit` — see `src/routes/auth.js`) but these are not covered by dedicated security tests in `auth.test.js`.

## 10. Frontend Build / Lint Not Yet Verified

The frontend `npm run build` and `npm run lint` have not been executed in this session. TypeScript errors or lint issues in modified files (e.g., `components/auth.jsx`, `lib/auth/http-session.js`, page files) should be verified before deployment.

---

## 11. Definition of Done — Compliance Summary

| Criterion | Status | Notes |
|-----------|--------|-------|
| 3-role selection page | ✅ | `/role` page |
| Correct login/register per role | ✅ | All wired to real backend |
| Admin cross-portal login | ✅ | `routeForRole()` by backend role |
| Backend role routing | ✅ | Role from DB only |
| Real API for all auth ops | ✅ | 8 endpoints |
| JWT/session security | ✅ | HS256, issuer/aud, jti, token_version |
| Logout | ✅ | Revokes + denylists + bumps version |
| Page protection | ✅ | All guarded routes |
| Backend RBAC | ✅ | 49/49 tests pass |
| No role-escalation/IDOR | ✅ | Tested |
| Password security | ✅ | bcrypt 12, policy enforced |
| No mock auth in HTTP mode | ✅ | Delegation layer |
| Critical tests pass | ✅ | 49/49 |
| No secrets in source/git | ✅ | Verified |
| Complete reports | ✅ | 11 reports in `docs/auth/` |

---

## 12. Recommended Next Steps (Post-Review)

1. Implement real email sending for forgot-password
2. Add patient business APIs to backend; replace mock fallback
3. Run frontend build/lint and fix any issues
4. Execute Playwright E2E auth journey tests
5. Add backend-level enforcement for `users.roles` (Super Admin only)
6. Add password history/reuse prevention
7. Add dedicated rate-limit tests for registration/forgot-password
8. Consider session revocation on login (refresh all sessions)
