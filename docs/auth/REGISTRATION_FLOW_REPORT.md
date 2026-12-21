# MARO — Registration Flow Report

**Date:** 2026-12-14
**Scope:** Frontend + Backend
**Status:** Implemented and verified (49/49 backend tests pass)

---

## 1. Overview

Registration is a real API flow (`POST /api/auth/register`) for the three public portals only. The role is **always derived server-side** from the `portal` field — never from the client. Super Admin registration is not available publicly; it is created only via secure backend seed/setup.

---

## 2. Backend Contract (`POST /api/auth/register`)

### Request Schema

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `fullName` | string (2–150) | Yes | User full name |
| `email` | string (email) | Yes | Unique email address |
| `password` | string (8–100) | Yes | Policy: ≥8 chars, ≤100 chars, ≥1 letter, ≥1 digit |
| `portal` | enum: `patient` \| `pharmacist` \| `warehouse` | Yes | Determines server-side role |
| `phone` | string | No | Optional phone number |
| `pharmacyName` | string (2–150) | Yes if portal=pharmacist | Pharmacy name |
| `warehouseName` | string (2–150) | Yes if portal=warehouse | Warehouse name |
| `city` | string (2–100) | Yes if portal=pharmacist/warehouse | City |
| `address` | string (3–500) | Yes if portal=pharmacist/warehouse | Address |

### Server-Side Role Mapping

| `portal` value | Backend `role` | Additional rows created |
|----------------|----------------|-------------------------|
| `patient` | `patient` | None |
| `pharmacist` | `pharmacist` | `pharmacies` + `pharmacy_staff` |
| `warehouse` | `warehouse_manager` | `warehouses` + `warehouse_staff` |

### Rejection Rules

- `portal: 'admin'` → rejected (not in Zod enum)
- Client-sent `role` field → rejected by strict schema (`strict()` mode)
- Unknown `portal` value → 400 `VALIDATION_ERROR`
- Duplicate email → 409 `CONFLICT` ("Email already exists")
- Weak password → 400 `VALIDATION_ERROR`
- Missing required fields for pharmacist/warehouse → 400 `VALIDATION_ERROR`

### Response (201)

```json
{
  "user": { "id": 1, "full_name": "...", "email": "...", "role": "pharmacist", "token_version": 1 },
  "token": "JWT access token (HS256, 15 min TTL)",
  "refreshToken": "Rotating refresh token (SHA-256 hashed, 7 days)"
}
```

Account is created `active` (no approval flow exists in current business model).

---

## 3. Frontend Registration Screens

### 3.1 Patient Register (`app/auth/patient/register/RegisterForm.jsx`)

- Fields: name, email, phone, password, confirm password
- Portal: `patient` (hardcoded, not user-selectable)
- Password strength indicator (client-side hint)
- Backend policy validation: 8+ chars, letter + digit
- Routes to `/patient/dashboard` on success

### 3.2 Pharmacist Register (`app/pharmacist/register/page.jsx` + `components/pharmacist/register-screen.jsx`)

- Fields: full name, email, phone, password, confirm password, pharmacy name, city, address
- Portal: `pharmacist`
- Backend creates pharmacy + staff link
- Routes to `/pharmacist/dashboard` on success

### 3.3 Warehouse Register (`app/warehouse/register/page.jsx` + `components/dashboard/warehouse-register-screen.jsx`)

- Fields: full name, email, phone, password, confirm password, warehouse name, city, address
- Portal: `warehouse`
- Backend creates warehouse + staff link
- Routes to `/warehouse/dashboard` (role: `warehouse_manager`) on success

---

## 4. Security Properties

| Property | Implementation |
|----------|---------------|
| No Super Admin registration | `portal` enum excludes `admin`; `role` field stripped by strict schema |
| Role from backend only | `ROLE_BY_PORTAL` mapping on server; client cannot influence |
| Password policy enforced | Backend `assertPasswordPolicy()` on register, reset, change |
| Duplicate email protection | 409 `CONFLICT` with generic message |
| No role escalation | Client cannot send `role` or `portal: admin` |
