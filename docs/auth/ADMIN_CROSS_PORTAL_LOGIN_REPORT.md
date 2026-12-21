# MARO — Admin Cross-Portal Login Report

**Date:** 2026-12-14
**Scope:** Frontend + Backend
**Status:** Implemented and verified (49/49 backend tests pass)

---

## 1. Overview

Super Admin must be able to start login from any of the three portals (Patient, Pharmacist, Warehouse) and be redirected to the Admin Dashboard by the real backend role. The admin role is never exposed in public role selection or registration — it exists only as a seeded backend account.

---

## 2. Backend Design

### Admin Account (Seeded)

| Field | Value |
|-------|-------|
| Email | `admin@demo.maro` |
| Password | `demo1234` (bcrypt cost 12) |
| Role | `admin` |
| Status | `active` |
| Source | Backend seed (not public registration) |

Super Admin creation is only possible via secure backend seed/setup — never through public registration. The `portal` enum rejects `admin`, and the `role` field is stripped by strict schema validation.

### Login Route

`POST /api/auth/login` accepts any email/password combination. An admin signing in from any portal receives the same response as any other user — with `role: "admin"` in the user object. The frontend is responsible for routing based on this server-returned role.

---

## 3. Frontend Cross-Portal Login

### Unified Role Routing (`lib/auth/http-session.js`)

```js
export function routeForRole(role) {
  switch (role) {
    case "admin": return "/admin/dashboard";
    case "pharmacist": return "/pharmacist/dashboard";
    case "warehouse_manager": return "/warehouse/dashboard";
    case "patient": return "/patient/dashboard";
    default: return "/role";
  }
}
```

### Login Screen Behaviour

All four login screens use the same pattern:

```js
const session = await login(email, password);
router.replace(routeForRole(session.backendRole || session.role));
```

`session.backendRole` comes from `GET /auth/me` — the authoritative backend role.

### Portal-Specific Login Screens

| Portal | File | Admin Sign-In Result |
|--------|------|---------------------|
| Patient | `app/auth/patient/login/LoginForm.jsx` | `routeForRole("admin")` → `/admin/dashboard` |
| Pharmacist | `components/pharmacist/auth-screen.jsx` | `routeForRole("admin")` → `/admin/dashboard` |
| Warehouse | `components/dashboard/role-auth-screen.jsx` (scope=warehouse) | `routeForRole("admin")` → `/admin/dashboard` |
| Admin | `components/dashboard/role-auth-screen.jsx` (scope=admin) | `routeForRole("admin")` → `/admin/dashboard` |

### Wrong-Role Protection in Providers

Each portal provider verifies the session on mount and routes wrong-role users away:

- **PharmacistProvider**: if `session.role !== "pharmacist"` → `routeForRole(session.role)`
- **WarehouseProvider**: if `session.role !== "warehouse_manager"` → `routeForRole(session.role)`
- **AdminProvider**: if `session.role !== "admin"` → `routeForRole(session.role)`
- **PatientGuard**: if `session.role !== "patient"` → `routeForRole(session.role)`

---

## 4. Security Properties

| Property | Implementation |
|----------|---------------|
| Super Admin not in public registration | `portal` enum excludes `admin`; `/role` page lists only 3 roles |
| Super Admin login from any portal | All 4 login screens route by `routeForRole()` → admin → `/admin/dashboard` |
| Role from backend only | `session.backendRole` from `GET /auth/me`, never client-sent |
| Cross-portal isolation | Wrong-role users routed to their correct portal dashboard |
