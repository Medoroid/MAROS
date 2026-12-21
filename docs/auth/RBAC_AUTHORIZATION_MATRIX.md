# MARO — RBAC Authorization Matrix

**Date:** 2026-12-14
**Scope:** Backend + Frontend
**Status:** Implemented and verified (49/49 backend tests pass)

---

## 1. Roles

| Role | Source | Portal | Dashboard |
|------|--------|--------|-----------|
| `patient` | Backend DB | Patient | `/patient/dashboard` |
| `pharmacist` | Backend DB | Pharmacist | `/pharmacist/dashboard` |
| `warehouse_manager` | Backend DB | Warehouse | `/warehouse/dashboard` |
| `admin` | Backend DB (seeded only) | Admin | `/admin/dashboard` |

Super Admin is not a separate registration role — `admin` accounts with full permissions are created via backend seed only.

---

## 2. Backend Route Authorization

| Route | Method | patient | pharmacist | warehouse_manager | admin |
|-------|--------|---------|------------|-------------------|-------|
| `/api/auth/register` | POST | ✅ (portal=patient) | ✅ (portal=pharmacist) | ✅ (portal=warehouse) | ❌ (rejected) |
| `/api/auth/login` | POST | ✅ | ✅ | ✅ | ✅ |
| `/api/auth/me` | GET | ✅ (own) | ✅ (own) | ✅ (own) | ✅ (own) |
| `/api/auth/refresh` | POST | ✅ (own) | ✅ (own) | ✅ (own) | ✅ (own) |
| `/api/auth/logout` | POST | ✅ (own) | ✅ (own) | ✅ (own) | ✅ (own) |
| `/api/auth/forgot-password` | POST | ✅ | ✅ | ✅ | ✅ |
| `/api/auth/reset-password` | POST | ✅ (token) | ✅ (token) | ✅ (token) | ✅ (token) |
| `/api/auth/change-password` | POST | ✅ (own) | ✅ (own) | ✅ (own) | ✅ (own) |
| `/api/admin/users` | POST/PATCH | ❌ | ❌ | ❌ | ✅ |
| `/api/pharmacy/*` | varies | ❌ | ✅ (assigned only) | ❌ | ✅ |
| `/api/warehouse/*` | varies | ❌ | ❌ | ✅ (assigned only) | ✅ |
| `/api/patient/*` | varies | ✅ (own) | ❌ | ❌ | ❌ |

---

## 3. IDOR Protection

| Test | Result |
|------|--------|
| Patient cannot read/modify another patient address | ✅ 403/404 |
| Pharmacist cannot manage another pharmacy (IDOR on pharmacyId) | ✅ 403 |
| Warehouse manager cannot access another warehouse (IDOR on warehouseId) | ✅ 403 |
| Warehouse role cannot reach pharmacy or patient APIs | ✅ 403 |
| Patient cannot reach admin APIs | ✅ 403 |
| User cannot change own role via profile update | ✅ role field ignored |

---

## 4. Role Escalation Prevention

| Attack Vector | Mitigation | Status |
|---------------|-----------|--------|
| Client sends `role: admin` in registration | Stripped by strict Zod schema (`strict()` mode) | ✅ |
| Client sends `portal: admin` | Rejected — `portal` enum is `patient` \| `pharmacist` \| `warehouse` | ✅ |
| Client modifies JWT role claim | Signature verification rejects tampered tokens | ✅ |
| Client sends `role` in login request | Login schema only accepts `email` + `password` | ✅ |
| Frontend stores role in localStorage | Role always re-validated via `GET /auth/me` | ✅ |

---

## 5. Frontend Page Protection

| Page/File | Guard | Role Required |
|-----------|-------|---------------|
| `/patient/dashboard` | PatientGuard | `patient` |
| `/patient/orders` | PatientGuard | `patient` |
| `/patient/cart` | PatientGuard | `patient` |
| `/patient/checkout` | PatientGuard | `patient` |
| `/patient/favorites` | PatientGuard | `patient` |
| `/patient/notifications` | PatientGuard | `patient` |
| `/patient/account` | PatientGuard | `patient` |
| `/patient/addresses` | PatientGuard | `patient` |
| `/pharmacist/dashboard` | PharmacistProvider | `pharmacist` |
| `/warehouse/dashboard` | WarehouseProvider | `warehouse_manager` |
| `/admin/dashboard` | AdminProvider | `admin` |

Wrong-role users are routed to their correct dashboard via `routeForRole()`.

---

## 6. Backend RBAC Enforcement

- `hasPermission()` used in admin routes for fine-grained permissions
- `USERS_VIEW`, `USERS_UPDATE`, `USERS_ROLES`, `PHARMACIES_VIEW`, `PHARMACIES_UPDATE`, `WAREHOUSES_VIEW`, `WAREHOUSES_UPDATE`, `CATALOG_VIEW`, `CATALOG_MANAGE`, `CATEGORIES_VIEW`, `CATEGORIES_MANAGE`, `ORDERS_VIEW`, `NOTIFICATIONS_VIEW`, `ACTIVITY_VIEW`, `SETTINGS_VIEW`, `SETTINGS_MANAGE`
- Self-deactivation guard on admin user PATCH
- Password redacted in activity log
