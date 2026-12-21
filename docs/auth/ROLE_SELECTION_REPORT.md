# MARO — Role Selection Report

**Date:** 2026-12-14
**Scope:** Frontend (`D:\مشروع التخرج\maros`)
**Status:** Implemented

---

## 1. Overview

The role selection page (`/role`) is the public entry point for users to choose which MARO portal to access. It presents exactly three roles — Patient, Pharmacist, and Warehouse — with Arabic RTL layout, responsive grid, and full accessibility.

**Super Admin is intentionally NOT listed.** It is not a public role. Administrators start at `/admin/login` and the backend routes them by their real account role.

---

## 2. Page Structure (`app/role/page.jsx`)

### Header
- MARO logo linking to home (`/`)
- "الرئيسية" (Home) back link with ArrowLeft icon
- Sticky border-bottom header

### Hero Section
- Heading: "اختر دورك للبدء" (Choose your role to start)
- Subtitle explaining each role has a dedicated portal
- Note: role is determined by the server after login and cannot be changed from the interface

### Role Cards (3 columns desktop, 1 column mobile)

| Card | Role | Color | Icon | Login Path | Register Path |
|------|------|-------|------|------------|---------------|
| 1 | المريض (Patient) | Blue | Users | `/auth/patient/login` | `/auth/patient/register` |
| 2 | الصيدلي (Pharmacist) | Green | Building2 | `/pharmacist/login` | `/pharmacist/register` |
| 3 | المخزن (Warehouse) | Purple | Warehouse | `/warehouse/login` | `/warehouse/register` |

Each card includes:
- Colored top border gradient
- Icon in colored circle
- Title (Arabic, bold)
- Subtitle (Arabic, muted)
- Description (Arabic, feature-focused)
- 2 feature bullets with icons
- Primary CTA button ("دخول بوابة X")
- Outline CTA button ("إنشاء حساب X")

### Footer
- Disclaimer: all accounts password-protected, sessions short-lived, management portal not in public registration
- Copyright: MARO © 2026

---

## 3. Landing Page Changes (`components/landing/RoleSelection.jsx`)

- Admin link (`/admin/login`) removed from public role selection
- Replaced with "عرض كل الأدوار والبوابات" → `/role`
- Added note: "إدارة المنصة لا تظهر ضمن خيارات التسجيل العام — تُفتح من بوابة الإدارة مباشرة" (Platform management does not appear in public registration options — opened from the administration portal directly)

---

## 4. Security Properties

| Property | Implementation |
|----------|---------------|
| No Super Admin in public selection | `/role` page lists only 3 roles; admin link removed from landing |
| Role from backend only | Login screens route via `routeForRole(session.role)` from `/auth/me` response |
| No client-sent role influence | Registration uses `portal` enum; role derived server-side |
| RTL + responsive | Arabic layout, `dir="rtl"`, `html[lang="ar"]`, grid breaks at md breakpoint |
