# MAROS — Environment Requirements

**Date:** 2026-12-20
**Scope:** All environment variables for MAROS authentication system

---

## 1. Overview

This document defines all environment variables required for the MAROS authentication system across both repositories. Variables are categorized by sensitivity and deployment environment.

---

## 2. Backend Environment (`D:\DawaLink-Backend\.env`)

### 2.1 Required Variables

| Variable | Required | Sensitive | Description | Example | Production Value |
|----------|----------|-----------|-------------|---------|------------------|
| `PORT` | No | No | Backend server port | `5050` | `443` (with HTTPS termination) |
| `NODE_ENV` | Yes | No | Environment mode | `development` | `production` |
| `DB_PATH` | No | No | SQLite database file path | `./data/dawalink.sqlite` | `/var/data/dawalink.sqlite` |
| `JWT_SECRET` | **Yes** | **Yes** | JWT signing secret (32+ random chars) | `d0831379...` | **Strong random secret** |
| `JWT_ACCESS_EXPIRES_IN` | No | No | Access token TTL | `15m` | `15m` |
| `JWT_REFRESH_EXPIRES_IN_DAYS` | No | No | Refresh token TTL in days | `7` | `7` |
| `RESET_TOKEN_TTL_MINUTES` | No | No | Password reset token TTL | `15` | `15` |
| `DEV_RESET_LINK` | No | No | Dev-only reset link exposure | `true` | **Not set / false** |
| `PUBLIC_APP_URL` | Yes | No | Frontend base URL | `http://localhost:3000` | `https://your-domain.com` |
| `CORS_ORIGIN` | No | No | Allowed CORS origins (comma-separated) | `http://localhost:3000` | `https://your-domain.com` |
| `SEED_ADMIN_EMAIL` | No | Yes | Seed admin email | `admin@dawalink.local` | **Change before deployment** |
| `SEED_ADMIN_PASSWORD` | No | **Yes** | Seed admin password (12+ chars) | `ChangeMe123!` | **Strong random password** |
| `SEED_PHARMACIST_EMAIL` | No | No | Seed pharmacist email | `pharmacist@dawalink.local` | |
| `SEED_PHARMACIST_PASSWORD` | No | Yes | Seed pharmacist password | `ChangeMe123!` | **Change before deployment** |
| `SEED_WAREHOUSE_EMAIL` | No | No | Seed warehouse email | `warehouse@dawalink.local` | |
| `SEED_WAREHOUSE_PASSWORD` | No | Yes | Seed warehouse password | `ChangeMe123!` | **Change before deployment** |

### 2.2 Google OAuth Variables (Backend Only)

| Variable | Required | Sensitive | Description | Example |
|----------|----------|-----------|-------------|---------|
| `GOOGLE_CLIENT_ID` | Yes (for OAuth) | No | Google OAuth client ID | `...apps.googleusercontent.com` |
| `GOOGLE_CLIENT_SECRET` | **Yes (for OAuth)** | **Yes** | Google OAuth client secret (**backend only**) | `GOCSPX-...` |
| `GOOGLE_CALLBACK_URL` | **Yes (for OAuth)** | No | Base callback URL (no trailing slash) | `http://localhost:5050/api/auth/google` |

### 2.3 Optional Variables

| Variable | Required | Sensitive | Description | Example |
|----------|----------|-----------|-------------|---------|
| `AUTH_LOGIN_RATE_LIMIT` | No | No | Login rate limit (requests per 15 min) | `20` |
| `AUTH_REGISTER_RATE_LIMIT` | No | No | Registration rate limit | `20` |
| `AUTH_FORGOT_RATE_LIMIT` | No | No | Forgot password rate limit | `10` |
| `AUTH_RESET_RATE_LIMIT` | No | No | Reset password rate limit | `10` |
| `AUTH_REFRESH_RATE_LIMIT` | No | No | Refresh token rate limit | `60` |
| `AUTH_GOOGLE_LOGIN_RATE_LIMIT` | No | No | Google login rate limit | `20` |
| `AUTH_GOOGLE_CALLBACK_RATE_LIMIT` | No | No | Google callback rate limit | `20` |
| `AUTH_GOOGLE_LINK_RATE_LIMIT` | No | No | Google link rate limit | `10` |

---

## 3. Frontend Environment (`D:\مشروع التخرج\maros\.env.local`)

### 3.1 Public Variables (Safe for Client-Side)

| Variable | Required | Description | Example |
|----------|----------|-------------|---------|
| `NEXT_PUBLIC_API_BASE_URL` | Yes | Backend API base URL | `http://localhost:5050/api` |
| `NEXT_PUBLIC_API_TIMEOUT` | No | API request timeout (ms) | `30000` |
| `NEXT_PUBLIC_APP_NAME` | No | Application name | `MARO` |
| `NEXT_PUBLIC_APP_URL` | No | Frontend base URL | `http://localhost:3000` |
| `NEXT_PUBLIC_USE_MOCK_DATA` | No | Use mock data flag | `false` |
| `NEXT_PUBLIC_ENABLE_DEV_TOOLS` | No | Enable dev tools | `true` |
| `NEXT_PUBLIC_PHARMACIST_API_URL` | No | Pharmacist API URL | `http://localhost:5050/api` |
| `NEXT_PUBLIC_DATA_MODE` | Yes | `http` for real backend, `mock` for demo | `http` |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | Yes (for OAuth) | Google OAuth client ID (public) | `...apps.googleusercontent.com` |
| `NEXT_PUBLIC_GOOGLE_CALLBACK_URL` | Yes (for OAuth) | Frontend OAuth callback URL | `http://localhost:3000/auth/google/callback` |

### 3.2 ⚠️ FORBIDDEN in Frontend

The following variables must **NEVER** be in `.env.local` or any frontend code:

| Variable | Reason |
|----------|--------|
| `GOOGLE_CLIENT_SECRET` | OAuth client secret — backend only |
| `JWT_SECRET` | JWT signing secret — backend only |
| `SEED_ADMIN_PASSWORD` | Admin credentials — backend only |
| Any database credentials | Backend only |

---

## 4. Production Checklist

### 4.1 Backend Production (.env)

```ini
PORT=443
NODE_ENV=production
DB_PATH=/var/data/dawalink.sqlite
JWT_SECRET=<generate-strong-32-char-secret>
JWT_ACCESS_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN_DAYS=7
RESET_TOKEN_TTL_MINUTES=15
DEV_RESET_LINK=  # NOT SET in production
PUBLIC_APP_URL=https://your-domain.com
CORS_ORIGIN=https://your-domain.com
SEED_ADMIN_EMAIL=admin@your-domain.com
SEED_ADMIN_PASSWORD=<strong-12-plus-char-password>
GOOGLE_CLIENT_ID=your-prod-client-id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your-prod-client-secret
GOOGLE_CALLBACK_URL=https://your-domain.com/api/auth/google
```

### 4.2 Frontend Production Environment

```ini
NEXT_PUBLIC_API_BASE_URL=https://api.your-domain.com/api
NEXT_PUBLIC_DATA_MODE=http
NEXT_PUBLIC_GOOGLE_CLIENT_ID=your-prod-client-id.apps.googleusercontent.com
NEXT_PUBLIC_GOOGLE_CALLBACK_URL=https://your-domain.com/auth/google/callback
```

### 4.3 Google Cloud Console Configuration

1. Create OAuth 2.0 Client ID (Web application)
2. Add Authorized Redirect URIs:
   - `https://your-domain.com/api/auth/google/callback`
3. Add Authorized JavaScript Origins:
   - `https://your-domain.com`
4. Configure OAuth Consent Screen

### 4.4 HTTPS Requirements

- Backend must be served over HTTPS in production
- Frontend must be served over HTTPS in production
- All OAuth redirect URIs must use HTTPS in production
- Cookies must use `Secure` flag in production (`NODE_ENV=production`)

---

## 5. Variable Sensitivity Classification

### 🔴 High Sensitivity (Backend Only, Never in Frontend)

- `JWT_SECRET`
- `GOOGLE_CLIENT_SECRET`
- `SEED_ADMIN_PASSWORD`
- `SEED_PHARMACIST_PASSWORD`
- `SEED_WAREHOUSE_PASSWORD`

### 🟡 Medium Sensitivity (Backend Only)

- `SEED_ADMIN_EMAIL`
- `SEED_PHARMACIST_EMAIL`
- `SEED_WAREHOUSE_EMAIL`

### 🟢 Low Sensitivity (Safe for Frontend with NEXT_PUBLIC_ prefix)

- `NEXT_PUBLIC_GOOGLE_CLIENT_ID`
- `NEXT_PUBLIC_GOOGLE_CALLBACK_URL`
- All other `NEXT_PUBLIC_*` variables

---

## 6. Local Development Setup

### 6.1 Backend

1. Copy `.env` template or use existing `.env`
2. Ensure `JWT_SECRET` is set (32+ random characters)
3. Ensure `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` are set
4. Run `npm install` then `npm start`

### 6.2 Frontend

1. Copy `.env.local` template or use existing `.env.local`
2. Ensure `NEXT_PUBLIC_DATA_MODE=http`
3. Ensure `NEXT_PUBLIC_API_BASE_URL=http://localhost:5050/api`
4. For Google OAuth, set `NEXT_PUBLIC_GOOGLE_CLIENT_ID`
5. Run `npm install` then `npm run dev`

### 6.3 Google OAuth Local Testing

1. In Google Cloud Console, add `http://localhost:5050/api/auth/google/callback` to Authorized Redirect URIs
2. Set `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_CALLBACK_URL` in backend `.env`
3. Set `NEXT_PUBLIC_GOOGLE_CLIENT_ID` in frontend `.env.local`
4. Start both servers and test Google login on any portal login page

---

## 7. Migration from Previous Version

If upgrading from a version without Google OAuth:

1. **Backend:**
   - Add `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_CALLBACK_URL` to `.env`
   - Run `npm install google-auth-library cookie-parser`
   - Database migration (`google_id` column) is applied automatically on startup
   - Existing users and sessions are preserved

2. **Frontend:**
   - Add `NEXT_PUBLIC_GOOGLE_CLIENT_ID` and `NEXT_PUBLIC_GOOGLE_CALLBACK_URL` to `.env.local`
   - Remove `GOOGLE_CLIENT_SECRET` from `.env.local` if present (security fix)
   - Existing authentication flows continue to work unchanged

---

## 8. Security Notes

1. **Never commit `.env` or `.env.local` to version control.**
2. **Rotate `JWT_SECRET` periodically** — invalidates all existing sessions.
3. **Change seed passwords before production deployment.**
4. **`DEV_RESET_LINK` must not be `true` in production.**
5. **Google OAuth callback URLs must exactly match Google Cloud Console registration.**
6. **Frontend must never contain `GOOGLE_CLIENT_SECRET`.**
