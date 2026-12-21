# MAROS — Google OAuth Setup Guide

**Date:** 2026-12-20
**Scope:** Google OAuth authentication integration across all MAROS portals
**Status:** Complete — Backend routes implemented, frontend integrated, tests passing.

---

## 1. Overview

Google OAuth authentication uses the OAuth 2.0 Authorization Code Flow with PKCE (Proof Key for Code Exchange). The backend (`DawaLink`) handles the entire OAuth flow server-side — the frontend never handles authorization codes or client secrets.

## 2. Prerequisites

### 2.1 Google Cloud Console

Create a project in [Google Cloud Console](https://console.cloud.google.com/) and configure:

1. **OAuth Consent Screen:** Configure your app name, support email, and developer contact information
2. **OAuth 2.0 Client ID:** Create credentials → OAuth client ID → Web application
3. **Authorized Redirect URIs:** Add your callback URLs:
   - Development: `http://localhost:5050/api/auth/google/callback`
   - Production: `https://your-domain.com/api/auth/google/callback`
4. **Authorized JavaScript Origins:** Add your frontend origins:
   - Development: `http://localhost:3000`
   - Production: `https://your-domain.com`

### 2.2 Required Environment Variables

#### Backend (`D:\DawaLink-Backend\.env`)

| Variable | Source | Description |
|----------|--------|-------------|
| `GOOGLE_CLIENT_ID` | Google Cloud Console | OAuth client ID |
| `GOOGLE_CLIENT_SECRET` | Google Cloud Console | OAuth client secret (**backend only**) |
| `GOOGLE_CALLBACK_URL` | Your config | Base callback URL (e.g., `http://localhost:5050/api/auth/google`) |

#### Frontend (`D:\مشروع التخرج\maros\.env.local`)

| Variable | Source | Description |
|----------|--------|-------------|
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | Google Cloud Console | OAuth client ID (public) |
| `NEXT_PUBLIC_GOOGLE_CALLBACK_URL` | Your config | Frontend callback URL (e.g., `http://localhost:3000/auth/google/callback`) |

**⚠️ CRITICAL: `GOOGLE_CLIENT_SECRET` must NEVER be in frontend code, `.env.local`, or any client-side bundle.** It is backend-only.

---

## 3. Backend Setup

### 3.1 Install Dependencies

```bash
cd D:\DawaLink-Backend
npm install google-auth-library cookie-parser
```

### 3.2 Configure .env

```ini
# Google OAuth configuration
GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your-client-secret
GOOGLE_CALLBACK_URL=http://localhost:5050/api/auth/google
```

### 3.3 How the Backend OAuth Flow Works

```
1. GET /api/auth/google/login?portal=patient&redirect=/patient/dashboard
   → Generates CSRF state + PKCE code_challenge
   → Stores state + code_verifier in HTTP-only secure cookies
   → Redirects to Google authorization endpoint

2. User consents on Google
   → Google redirects to /api/auth/google/callback?code=xxx&state=yyy

3. GET /api/auth/google/callback?code=xxx&state=yyy
   → Validates state against cookie (CSRF protection)
   → Exchanges code for tokens using PKCE code_verifier
   → Verifies Google ID token (signature, issuer, audience, exp, email_verified)
   → Resolves/creates user in database (role from DB only)
   → Issues JWT access token + rotating refresh token
   → Redirects to frontend callback with tokens in URL fragment

4. POST /api/auth/google/link (account linking)
   → Requires email + password + Google ID token
   → Verifies account ownership via password
   → Links google_id to existing account
   → Issues fresh tokens
```

### 3.4 Security Controls

| Control | Implementation |
|---------|---------------|
| CSRF protection | OAuth state in HTTP-only secure cookie, validated on callback |
| PKCE | code_challenge (S256) + code_verifier |
| ID Token Verification | google-auth-library verifies signature, issuer, audience, expiration |
| Verified Email | `payload.email_verified` must be true |
| Account Linking | Password verification required; role never changed |
| No Admin via Google | Portal enum rejects admin; Google OAuth creates patient only |
| Rate Limiting | Per-IP on all OAuth endpoints |
| Cookie Security | HTTP-only, Secure (production), SameSite=Lax |

---

## 4. Frontend Setup

### 4.1 Configure .env.local

```ini
NEXT_PUBLIC_GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com
NEXT_PUBLIC_GOOGLE_CALLBACK_URL=http://localhost:3000/auth/google/callback
```

### 4.2 How the Frontend OAuth Flow Works

```
1. User clicks "Sign in with Google" button on any portal login screen
2. startGoogleLogin() redirects to backend /api/auth/google/login
3. Backend handles OAuth with Google
4. Backend redirects to /auth/google/callback with tokens in URL fragment
   (#access_token=xxx&refresh_token=yyy&role=zzz&portal=www)
5. Callback page parses fragment, stores session via http-session
6. verifySession() fetches /auth/me for authoritative user data
7. routeForRole() redirects to correct dashboard based on database role
```

### 4.3 Google Login Button Placement

| Portal | File | Button Location |
|--------|------|-----------------|
| Patient | `app/auth/patient/login/LoginForm.jsx` | Below traditional login form |
| Pharmacist | `components/pharmacist/auth-screen.jsx` | Below traditional login form |
| Warehouse | `components/dashboard/role-auth-screen.jsx` (scope=warehouse) | Below traditional login form |
| Admin | `components/dashboard/role-auth-screen.jsx` (scope=admin) | Below traditional login form |
| Legacy | `components/auth.jsx` | Below login form (login mode only) |

---

## 5. Account Linking

### When Linking Is Required

If a Google email matches an existing account that is not yet linked to Google:

1. Backend sets `oauth_pending_link` cookie (HTTP-only, 10 min)
2. Frontend redirects to `/auth/google/link?portal=xxx`
3. Link page shows email + password field
4. User enters existing account password → verified via traditional login
5. Frontend re-initiates Google OAuth
6. Backend callback detects pending link cookie, links accounts, issues tokens
7. User is redirected to their correct dashboard

### Linking Rules

- ✅ User must prove ownership of existing account (password verification)
- ✅ Role is NEVER changed by linking
- ✅ Google email must match existing account email
- ✅ Google ID token is verified server-side (never trusted from frontend)
- ✅ google_id cannot be linked to multiple accounts
- ❌ Admin accounts cannot be created or escalated via Google
- ❌ Pharmacist/warehouse accounts cannot be created via Google (must use registration)

---

## 6. Testing

### Backend Tests

Run Google OAuth tests:

```bash
cd D:\DawaLink-Backend
npm test -- tests/google-oauth.test.js
```

Expected: 17 tests pass (routes, CSRF, PKCE, CSRF rejection, unverified email, link security, role integrity, JWT contract, refresh rotation, logout, rate limiting, DB migration).

### Manual Testing

1. Start backend on port 5050
2. Start frontend on port 3000
3. Navigate to any login page (e.g., `/auth/patient/login`)
4. Click "تسجيل الدخول عبر Google" (Sign in with Google)
5. Verify redirect to Google consent screen
6. After consent, verify redirect back to frontend callback
7. Verify session is established and dashboard loads
8. Test account linking: register with email, then try Google login with same email

---

## 7. Production Checklist

- [ ] GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET from Google Cloud Console
- [ ] Production callback URL registered in Google Cloud Console
- [ ] `NODE_ENV=production` set on backend
- [ ] `GOOGLE_CALLBACK_URL` uses `https://` in production
- [ ] Frontend `NEXT_PUBLIC_GOOGLE_CLIENT_ID` set (public only)
- [ ] **No** `GOOGLE_CLIENT_SECRET` in frontend code or env files
- [ ] HTTPS enforced in production
- [ ] CORS configured for production domain
- [ ] Database migrations applied (`google_id` column)

---

## 8. Troubleshooting

| Issue | Cause | Solution |
|-------|-------|----------|
| Redirect to Google fails | GOOGLE_CLIENT_ID/SECRET not set | Check backend .env |
| Invalid state error | Cookie expired or tampered | Clear cookies, retry |
| Invalid ID token | Clock skew or wrong audience | Verify GOOGLE_CLIENT_ID matches |
| Unverified email | Google account not verified | User must verify email with Google |
| Account linking required | Email exists but not linked | User enters password on link page |
| Admin escalation attempt | Portal=admin rejected | Use backend seed for admin accounts |
| 429 rate limited | Too many requests | Wait 15 minutes or use different IP |
