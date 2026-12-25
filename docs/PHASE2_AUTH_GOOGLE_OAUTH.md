# Phase 2: إصلاح المصادقة و Google OAuth — تقرير التنفيذ

**التاريخ:** 24 ديسمبر 2026  
**الفرونت إند:** `D:\مشروع التخرج\maros` (Next.js 16.4.6, App Router, RTL)  
**الباك إند:** `D:\DawaLink-Backend` (Express + SQLite, `1.1.0`)  
**الهدف:** جعل تسجيل الدخول، التسجيل، تجديد التوكن، نسيان كلمة المرور، Google OAuth، وربط الحساب يعملون من النهاية للنهاية، مع إزالة اعتماد مسارات الإنتاج على `mockAuthService` وتأمين مسارات المريض.

---

## ✅ ملخص المهام — 6 / 6 مكتملة

| # | المهمة | الحالة | أبرز الملفات |
|---|--------|--------|--------------|
| 2.1 | توحيد URL الخدمات و`googleOAuthBase()` | ✅ مكتمل | `src/lib/auth/url.ts`، `lib/auth/http-session.js`، `app/auth/google/login/route.js` |
| 2.2 | `handleGoogleCallback()` async + نتيجة موحدة + Logger | ✅ مكتمل | `lib/auth/http-session.js`، `src/lib/logger.ts`، `app/auth/google/callback/page.jsx`، `app/auth/google/error/page.jsx` |
| 2.3 | ربط الحساب (4 قواعد + endpoints + صفحة الربط) | ✅ مكتمل | `src/lib/auth/link-account.ts`، `app/auth/google/link/page.jsx`، `DawaLink-Backend/src/routes/auth-google.js` |
| 2.4 | `getAuthService()` selector وإزالة `mockAuthService` المباشر | ✅ مكتمل | `src/lib/auth/index.ts`، `src/lib/auth/data-mode.ts`، صفحات `app/auth/patient/*` و`app/patient/*` |
| 2.5 | إخفاء عناصر الديمو في الإنتاج عبر `NEXT_PUBLIC_ENABLE_DEMO` | ✅ مكتمل | `src/lib/auth/demo-mode.ts`، `src/components/auth/DemoButtons.tsx`، `.env.example` |
| 2.6 | حماية `/patient/*` عبر `proxy.ts` + رموز أخطاء موحدة + اختبار Playwright | ✅ مكتمل | `proxy.ts`، `src/lib/auth/session-cookie.ts`، `src/lib/auth/errors.ts`، `tests/auth-protection.spec.js` |

**إصلاحات الباك إند المصاحبة:** `googleError`، تطبيع `GOOGLE_CALLBACK_URL`، `GET /api/auth/google/pending-link`، `POST /api/auth/google/link-pending`، `version` في `/health` و`/`، توثيق `.env.example`، واختبارات جديدة.

---

## 📝 تفاصيل المهام

### 2.1 — توحيد URL الخدمات و `googleOAuthBase()`

**الملف:** `src/lib/auth/url.ts`

- `normalizeBaseUrl(url)` يزيل الشرطات المائلة في النهاية (`https://app.com/` → `https://app.com`).
- `getAppBaseUrl()`:
  - الأولوية: `NEXT_PUBLIC_APP_URL` (مع التحقق أنه `http`/`https` فقط).
  - Fallback إلى `http://localhost:3000` **في وضع التطوير فقط** (`NODE_ENV === "development"`).
  - Fail-fast في الإنتاج عند غياب القيمة أو كونها غير صالحة.
- `getBackendApiBaseUrl()` يتحقق من `NEXT_PUBLIC_API_BASE_URL` ويفشل سريعًا في الإنتاج إن لم يُضبط.
- `getGoogleOAuthLandingUrl()` = `${getAppBaseUrl()}/auth/google/callback` (صفحة الهبوط في الفرونت بعد رد الباك إند).

**الملف:** `lib/auth/http-session.js`

- `googleOAuthBase()` أصبحت تعريفًا وحيدًا: `${getAppBaseUrl()}/auth/google` (بدل `${apiBase()}/google`).
- `startGoogleLogin()` يوجّه إلى `${googleOAuthBase()}/login` عبر `location.assign` (بدون أي `window.location`).

**الملف:** `app/auth/google/login/route.js` (Route Handler جديد)

- مدخل OAuth من نفس أصل الفرونت: `307 Redirect` إلى `${getBackendApiBaseUrl()}/auth/google/login` مع تمرير `portal` و`redirect` فقط.
- الباك إند هو من ينشئ `state` + PKCE ثم يوجّه إلى Google.

**التحقق:**

- `googleOAuthBase` في الكود: تعريف واحد + استخدام واحد فقط (2 نتائج).
- `window\.location` داخل `src/lib/auth` و`lib/auth`: **0 نتائج**.
- اختبارات `tests/unit/url.test.ts` (10 اختبارات): إزالة `/`، الأولوية، fallback التطوير، رفض الفراغ/الرابط غير الصالح في الإنتاج، اشتقاق `googleOAuthBase` من `getAppBaseUrl` فقط، وتطبيع `NEXT_PUBLIC_API_BASE_URL`.

---

### 2.2 — `handleGoogleCallback()` async مع نتيجة موحدة و Logger

**الملف:** `lib/auth/http-session.js`

```js
export async function handleGoogleCallback()
// القيمة المرجعة:
//   { ok: true, session } | { ok: false, error: AuthErrorCode }
```

- الدالة `async` ومغلّفة بالكامل بـ `try/catch` (بما فيها الأخطاء غير المتوقعة → `UNKNOWN`).
- ترتيب التنفيذ:
  1. قراءة `error` من `search`/`hash` وتحويله عبر `oauthErrorParamToCode` (مثل `token_exchange_failed` → `OAUTH_ERROR`، `invalid_state` → `OAUTH_STATE_MISMATCH`).
  2. التحقق من وجود `access_token` و`refresh_token` (وإلا `OAUTH_MISSING_TOKENS`).
  3. **`await fetch('/auth/me')` أولًا** — إذا فشل الطلب أو كانت الاستجابة غير صالحة → `PROFILE_FETCH_FAILED` **دون** حفظ أي توكن.
  4. بعد نجاح `/auth/me`: تنظيف الـ hash عبر `history.replaceState`، ثم `storeSession({ token, refreshToken, user })` (يشمل حفظ `maros-session` كوكي)، ثم إطلاق `maros-google-success` بالتفاصيل `{ session, user, role, portal }`.
  5. عند الفشل: تنظيف الرابط، تسجيل `code` فقط، وإطلاق `maros-google-error` بالتفاصيل `{ error: code }`.

**الملف:** `src/lib/logger.ts`

- Logger موحد (`debug/info/warn/error`) بسطر منظم لكل حدث مع `code` مستقر.
- يحجب المفاتيح الحساسة (`token/secret/password/authorization/cookie/credential`) ويقصّ النصوص الطويلة، ولا يسجل stack traces.
- `handleGoogleCallback` يسجل `code` فقط (وربما `role` عند النجاح) — **لا توكنات ولا رسائل أخطاء خام**.

**صفحات Google:**

- `app/auth/google/callback/page.jsx`: تنتظر النتيجة الموحدة وتعرض حالة المعالجة/النجاح/الفشل ثم توجّه عبر `routeForRole(result.session.role)`.
- `app/auth/google/error/page.jsx`: تقرأ `?error=` في `Suspense` وتحوّله عبر `oauthErrorParamToCode` إلى رسالة عربية موحدة، مع زر إعادة المحاولة عبر `getGoogleOAuthLandingUrl()`.
- كل أزرار الدخول بجوجل تستخدم `getGoogleOAuthLandingUrl()` / `startGoogleLogin()`.

**اختبارات `tests/unit/google-callback.test.js` (10 اختبارات):**

- نجاح مع التحقق من أن `/auth/me` يُطلب **قبل** حفظ التوكن وإطلاق الحدث.
- فشل تبادل الكود (`#error=token_exchange_failed`).
- عدم تطابق `state` (`OAUTH_STATE_MISMATCH`).
- فشل `/auth/me` بسبب HTTP خطأ أو خطأ شبكة → `PROFILE_FETCH_FAILED` وعدم تخزين توكن.
- غياب التوكنات → `OAUTH_MISSING_TOKENS`.
- مساعدات الربط المعلّق: قراءة الحالة، 404، إتمام الربط مع كلمة المرور، و`ACCOUNT_LINK_CONFLICT`.

---

### 2.3 — تدفق ربط الحساب (Account Linking)

#### قواعد القرار — `src/lib/auth/link-account.ts`

| # | الحالة | النتيجة |
|---|--------|---------|
| 1 | `emailVerified !== true` | رفض بـ `EMAIL_NOT_VERIFIED` |
| 2 | البريد موجود ومرتبط بنفس `googleId` | تسجيل دخول (idempotent) |
| 3 | البريد موجود وغير مرتبط | `requiresConfirmation: true` ثم ربط بعد التأكيد مع الحفاظ على الدور (أو `ACCOUNT_LINK_CONFLICT` إن كان مرتبطًا بـ Google آخر) |
| 4 | البريد غير موجود | إنشاء حساب مريض جديد (idempotent عند التكرار — لا حسابات مكررة) |

- تطبيع حالة الأحرف في البريد عند المطابقة.
- الاختبارات: `tests/unit/link-account.test.ts` (11 اختبارًا تغطي القواعد الأربع + التكرار + التعارض + الأحرف الكبيرة).

#### الباك إند — `DawaLink-Backend/src/routes/auth-google.js`

- **`GET /api/auth/google/pending-link`**
  - يقرأ كوكي `oauth_pending_link` (httpOnly، عمره 10 دقائق) الذي وضعه callback عند وجود بريد موجود غير مرتبط.
  - يعيد `{ email, portal, role }` فقط.
  - يعيد `404` عند غياب الكوكي/فسادها/حذف المستخدم (وينظف الكوكي).
- **`POST /api/auth/google/link-pending`**
  - Schema صارم: `{ email?, password }` (`.strict()`).
  - يقرأ الهوية من الكوكي وليس من المتصفح؛ `email` إن أُرسل يجب أن يطابق الكوكي (وإلا `403`).
  - يتحقق من الحساب النشط، ثم `verifyPassword` (وإلا `401`).
  - فحوصات التعارض: Google ID مرتبط بمستخدم آخر أو الحساب مرتبط بـ Google آخر → `409 ACCOUNT_LINK_CONFLICT`.
  - الربط idempotent (لا يغيّر الدور)، يصدر `token + refreshToken + refreshExpiresAt` عبر `require('./auth')._issueRefreshToken`، يمسح الكوكي، ويعيد بيانات المستخدم العامة فقط.
- **`POST /api/auth/google/link`** (التدفق القديم) بقي متوافقًا ويستخدم نفس أكواد التعارض و`publicUser`.
- أُزيل الربط التلقائي الصامت من callback؛ أي بريد موجود غير مرتبط يتوجه إلى `/auth/google/link` لإدخال كلمة المرور.

#### الفرونت إند — `app/auth/google/link/page.jsx`

- تقرأ الحالة المعلّقة من الباك إند عبر `getPendingGoogleLink()` (`credentials: "include"`).
- تعرض البريد والدور/البوابة ثم نموذج كلمة مرور الحساب الحالي.
- عند الإرسال: `completeGooglePendingLink({ email, password })` → الباك إند يربط ويصدر التوكنات → `finalizeLogin` يجلب `/auth/me` قبل الحفظ → توجيه حسب الدور.
- حالات واضحة: `checking / ready / linking / success / missing / unsupported / error` مع رسائل عربية عبر `friendlyAuthError`.

**اختبارات الباك إند (`tests/google-oauth.test.js`):** 28 اختبارًا، منها 8 اختبارات جديدة للربط:
`pending-link` (نجاح / 404 / كوكي تالفة)، `link-pending` (تحقق كلمة المرور والربط / idempotency / تعارض Google ID / بريد غير مطابق / غياب الكوكي).

---

### 2.4 — `getAuthService()` Selector وإزالة `mockAuthService` المباشر

**الملفات:** `src/lib/auth/index.ts`، `src/lib/auth/data-mode.ts`

- `getDataMode()` يقرأ `NEXT_PUBLIC_DATA_MODE` ويقبل `"http"` أو `"mock"` فقط، وإلا يرمي `AuthCodeError(INVALID_DATA_MODE, "Invalid NEXT_PUBLIC_DATA_MODE: <mode>")`.
- `getAuthService()`:
  - `http` → `httpSessionService` (adapter فوق `lib/auth/http-session.js`: `login`, `register`, `logout`, `getCurrentUser`, `resetPassword`, `updatePassword`).
  - `mock` → `mockAuthService` (الوضع التجريبي).
  - أي قيمة أخرى/غير مضبوطة → throw `Invalid NEXT_PUBLIC_DATA_MODE: ${mode}`.
- `http-session.js` يوفّر العقد الكامل: `login`, `logout`, `refreshSession`, `verifySession/getSession`, `handleGoogleCallback`، إضافة إلى دخول Google وربط الحساب.
- `NEXT_PUBLIC_DATA_MODE` يُقرأ في الكود فقط داخل `src/lib/auth/data-mode.ts` و`src/lib/auth/index.ts`.

**تحديث الاستدعاءات:** استُبدلت كل استيرادات `mockAuthService` المباشرة بـ `getAuthService()` في:
`app/auth/patient/{login,register,forgot-password}`، `components/patient/{PatientGuard,PatientShell}.jsx`، `app/patient/{profile,settings}`.

**التحقق:**

- `mockAuthService` في `app/` و`components/`: **0 نتائج**.
- استيرادات `lib/auth/auth-service` المباشرة في `app/` و`components/`: **0 نتائج**.
- `process.env.NEXT_PUBLIC_DATA_MODE` خارج `src/lib/auth/`: **0 نتائج**.
- `tests/unit/data-mode.test.ts` (7 اختبارات): قبول `http`/`mock`، رفض القيم غير المعروفة/غير المضبوطة بالرسالة الدقيقة، وإرجاع الخدمة الصحيحة لكل وضع.

---

### 2.5 — إخفاء عناصر الديمو في الإنتاج (`NEXT_PUBLIC_ENABLE_DEMO`)

**الملفات:** `src/lib/auth/demo-mode.ts`، `src/components/auth/DemoButtons.tsx`

- `isDemoEnabled()`:
  - `"true"` → ظاهر.
  - `"false"` → مخفي.
  - غير مضبوط → مخفي في الإنتاج (`NODE_ENV === "production"`) وظاهر في التطوير فقط.
- `DemoButtons` هو المكوّن **الوحيد** لأزرار تعبئة بيانات الديمو، ويعيد `null` فورًا عندما يكون الديمو معطّلًا. يدعم ثلاثة أنماط: بطاقة، قائمة حسابات، وزر نصي inline.

**كل مواضع الديمو أصبحت مشروطة بـ `isDemoEnabled()`:**

- `app/auth/patient/login/LoginForm.jsx` و`register/RegisterForm.jsx` و`forgot-password/ForgotPasswordForm.jsx` (بيانات الدخول التجريبية وplaceholders).
- `components/dashboard/role-auth-screen.jsx` و`components/pharmacist/auth-screen.jsx`.
- `components/maros.jsx` (`DemoBadge`) و`components/patient/PatientShell.jsx` و`components/pharmacist/pharmacist-shell.jsx` (`DemoTag`).
- `components/landing/FAQ.jsx` و`app/patient/help/HelpClient.jsx` (FAQ بيانات الدخول التجريبية وبطاقة الدعم التجريبي).
- `app/admin/(dashboard)/layout.jsx` و`app/warehouse/(dashboard)/layout.jsx` (تلميحات الحسابات التجريبية).
- `app/patient/settings/SettingsClient.jsx`، `components/pharmacist/profile-screen.jsx`، `components/warehouse/settings-screen.jsx`، `components/admin/settings-screen.jsx` (شارة الحساب التجريبي وأدوات إعادة ضبط البيانات التجريبية).
- `components/auth.jsx`: يعرض نص "اتصال آمن بالباك إند" في وضع `http` بدل عبارة النسخة التجريبية.

**`.env.example`:**

- يوثّق `NEXT_PUBLIC_DATA_MODE=http|mock` (إلزامي)، `NEXT_PUBLIC_ENABLE_DEMO` (الافتراضي `false` في الإنتاج)، `NEXT_PUBLIC_APP_URL`، `NEXT_PUBLIC_API_BASE_URL`، ومتغيرات Google العامة فقط.
- يوضح أن `NEXT_PUBLIC_ENABLE_DEV_TOOLS` و`NEXT_PUBLIC_USE_MOCK_DATA` قديمان للمعلومات فقط ولا يقرأهما الكود (المتغير الموحد هو `NEXT_PUBLIC_ENABLE_DEMO`).
- تحذير صريح: **لا يوجد `GOOGLE_CLIENT_SECRET` في الفرونت إند** — المفاتيح السرية في الباك إند فقط.

**التحقق:**

- `NEXT_PUBLIC_ENABLE_DEMO` في الكود محصور في `demo-mode.ts` و`DemoButtons.tsx` فقط.
- `NEXT_PUBLIC_ENABLE_DEV_TOOLS` في `app/components/lib/src`: **0 نتائج**.
- `tests/unit/demo-and-errors.test.ts` (8 اختبارات): قيم العلم الافتراضية والسلوك في الإنتاج/التطوير.

---

### 2.6 — حماية مسارات المريض + رموز الأخطاء الموحدة

#### Next.js 16: `proxy.ts` بدل `middleware.ts`

- Next.js 16 أزال/غيّر اصطلاح `middleware.ts` إلى `proxy.ts`؛ لذلك أُنشئ `proxy.ts` في الجذر (ولا يوجد `middleware.ts`).
- `config.matcher = ["/patient/:path*"]`.
- يتحقق من كوكي `maros-session`:
  - صالح + `role === "patient"` → `NextResponse.next()`.
  - غير موجود/تالف/منتهي/غير مريض → `NextResponse.redirect("/login?next=<encoded pathname+search>")`.
- حفظ `next` يسمح لصفحة `/login` بإعادة المستخدم إلى المسار المطلوب بعد الدخول.
- `components/auth.jsx`: `resolveNextPath(nextParam, role)` يقبل المسارات الداخلية الآمنة فقط (نفس الأصل):
  - للمريض: `/patient` أو `/patient/...`.
  - للأدوار الأخرى: `/admin` أو `/pharmacist` أو `/warehouse` ضمن بادئة الدور فقط.
  - غير ذلك → `routeForRole(role)`.

#### كوكي الجلسة — `src/lib/auth/session-cookie.ts`

- الاسم: `maros-session`، المدة 7 أيام، `Path=/`، `SameSite=Lax`، و`Secure` تلقائيًا عند HTTPS.
- القيمة: JSON بترميز base64url: `{ v: 1, role, exp }` — **لا تحتوي أي توكنات**.
- `KNOWN_ROLES` قائمة سماح محدودة (`patient`, `pharmacist`, `warehouse_manager`, `warehouse`, `admin`).
- تُكتب الكوكي من طبقة المتصفح عند حفظ الجلسة (`storeSession` / `saveSession`) وتُمسح عند تسجيل الخروج (`clearSessionStorage` / `clearSession`).
- **ملاحظة أمنية موثقة:** الكوكي بوابة توجيه خفيفة لـ SSR فقط (لأن `proxy` لا يصل إلى `localStorage`)؛ التحقق الفعلي من الصلاحيات يبقى على الباك إند لكل طلب API عبر Bearer JWT.

#### رموز الأخطاء — `src/lib/auth/errors.ts`

| الرمز | الرسالة العربية |
|-------|-----------------|
| `INVALID_CREDENTIALS` | البريد الإلكتروني أو كلمة المرور غير صحيحة. |
| `OAUTH_STATE_MISMATCH` | انتهت صلاحية جلسة تسجيل الدخول عبر Google أو أن الطلب غير صالح. أعد المحاولة. |
| `EMAIL_NOT_VERIFIED` | بريدك الإلكتروني على Google غير موثّق. فعّل البريد ثم أعد المحاولة. |
| `ACCOUNT_LINK_CONFLICT` | هذا الحساب مرتبط بحساب Google آخر. يرجى التواصل مع الدعم. |
| `SESSION_EXPIRED` | انتهت الجلسة، يرجى تسجيل الدخول مجددًا. |
| `INVALID_DATA_MODE` | إعداد وضع البيانات (NEXT_PUBLIC_DATA_MODE) غير صالح. |

- `AUTH_ERROR_MESSAGES_AR` يغطي كل الرموز الأخرى (شبكة، مهلة، 401/403/404/409/429، OAuth، …).
- `normalizeAuthErrorCode` يربط أسماء الباك إند القديمة (`INVALID_LOGIN`, `INVALID_STATE`, `UNVERIFIED_EMAIL`, `GOOGLE_LINK_CONFLICT`, `TOKEN_EXPIRED`) بالرموز المعيارية.
- `oauthErrorParamToCode` يربط معامل `?error=` القادم من callback بجوجل (`invalid_state`, `unverified_email`, `token_exchange_failed`, …) بالرموز المعيارية.
- `friendlyAuthError` يعيد الرسالة العربية الموحدة ولا يكشف تفاصيل تقنية.

#### اختبار Playwright

`tests/auth-protection.spec.js` (4 اختبارات):

1. `/patient/orders` بدون كوكي → redirect إلى `/login?next=%2Fpatient%2Forders`.
2. الحفاظ على query string داخل `next` (`/patient/medicines?q=...`).
3. كوكي تالفة/منتهية → رفض وإعادة توجيه.
4. كوكي بدور غير `patient` → رفض وإعادة توجيه.

وتم تحديث أول توقع في `tests/patient-portal.spec.js` ليطابق `/login?next=`. النتيجة على بناء الإنتاج: **5/5 ناجحة**.

#### الباك إند: `version` في `/health`

- `src/app.js`: كل من `GET /health` و`GET /` يعيدان `{ status, service, version }` مقروءة من `package.json` (`1.1.0`).
- `tests/health.test.js` (اختباران): `version` غير فارغ ويطابق `/^\d+\.\d+\.\d+/`، و`version` في `/` يساوي `/health`.

---

## 🔧 إصلاحات الباك إند التفصيلية (`D:\DawaLink-Backend`)

| الملف | التغيير |
|-------|---------|
| `src/routes/auth-google.js` | إصلاح `google_error` غير المعرّف في مسار خطأ المزوّد → استخدام `googleError` (وإلا `provider_error`) مع توجيه إلى `${PUBLIC_APP_URL}/auth/google/error?error=...`؛ إضافة `normalizeGoogleCallbackUrl`؛ إضافة `GET /google/pending-link` و`POST /google/link-pending`؛ إزالة الربط التلقائي من callback؛ توحيد أكواد التعارض؛ تصدير `_normalizeGoogleCallbackUrl` و`_googleRedirectUri` للاختبارات |
| `src/routes/auth.js` | تصدير `_issueRefreshToken` لاستخدامه في إصدار توكنات تدفق Google بنفس عقد تسجيل الدخول العادي |
| `src/app.js` | إضافة `version` من `package.json` إلى `/health` و`/` |
| `.env.example` | توثيق `PUBLIC_APP_URL` و`GOOGLE_CLIENT_ID` و`GOOGLE_CLIENT_SECRET` و`GOOGLE_CALLBACK_URL` مع قواعد التطبيع (يقبل مع أو بدون `/callback`) |
| `tests/google-oauth.test.js` | 28 اختبارًا تشمل 8 اختبارات جديدة لتطبيع callback، توجيه خطأ المزوّد، `pending-link`، و`link-pending` |
| `tests/health.test.js` | اختباران لصيغة الإصدار وتطابقه بين `/health` و`/` |

**تطبيع `GOOGLE_CALLBACK_URL`:**

- يقبل `http://localhost:5050/api/auth/google` **أو** `http://localhost:5050/api/auth/google/callback`.
- يزيل الشرطات المائلة في النهاية، يضيف `/callback` فقط إن لم تكن موجودة، يمسح الـ hash، ويرفض غير `http/https`.
- القيمة الناتجة `GOOGLE_REDIRECT_URI` هي نفسها المستخدمة في `OAuth2Client` وفي رابط تفويض Google.

---

## 🌐 إعداد Google OAuth (خطوات التشغيل)

### 1) Google Cloud Console

1. أنشئ OAuth 2.0 Client ID من نوع **Web application**.
2. أضف **Authorized redirect URI** التالي حرفيًا (مطابق لناتج التطبيع):
   - محليًا: `http://localhost:5050/api/auth/google/callback`
   - في الإنتاج: `https://<backend-domain>/api/auth/google/callback`
3. أضف **Authorized JavaScript origins** (إن استُخدمت): `http://localhost:3000` و`https://<frontend-domain>`.
4. انسخ `Client ID` و`Client Secret` إلى بيئة الباك إند **فقط**.

### 2) مسار التدفق

```text
المتصفح
  └─▶ GET <NEXT_PUBLIC_APP_URL>/auth/google/login?portal=...&redirect=...
        └─▶ (app/auth/google/login/route.js) 307
              └─▶ GET <NEXT_PUBLIC_API_BASE_URL>/auth/google/login
                    └─▶ إنشاء state + PKCE → Redirect إلى Google
                          └─▶ Google Consent
                                └─▶ GET <GOOGLE_CALLBACK_URL المطبّع>  (redirect_uri)
                                      ├─ بريد جديد/مرتبط → Redirect إلى
                                      │    <PUBLIC_APP_URL>/auth/google/callback#access_token=..&refresh_token=..&portal=..
                                      │      └─ handleGoogleCallback(): /auth/me أولًا → حفظ الجلسة → توجيه حسب الدور
                                      └─ بريد موجود غير مرتبط → كوكي httpOnly oauth_pending_link
                                            └─ Redirect إلى <PUBLIC_APP_URL>/auth/google/link
                                                  └─ link page تقرأ pending-link ثم ترسل كلمة المرور إلى link-pending
```

### 3) متغيرات البيئة

**Frontend (`.env.local`):**

| المتغير | إلزامي | القيمة المحلية | ملاحظات الإنتاج |
|---------|--------|-----------------|------------------|
| `NEXT_PUBLIC_API_BASE_URL` | نعم | `http://localhost:5050/api` | Fail-fast إن غاب في الإنتاج |
| `NEXT_PUBLIC_APP_URL` | نعم | `http://localhost:3000` | Fail-fast إن غاب/كان غير صالح في الإنتاج؛ يُبنى منه `googleOAuthBase` وصفحة الهبوط |
| `NEXT_PUBLIC_DATA_MODE` | نعم | `http` | `http` أو `mock` فقط؛ أي قيمة أخرى ترمي `INVALID_DATA_MODE` |
| `NEXT_PUBLIC_ENABLE_DEMO` | لا | `true` (للاستخدام المحلي/الاختبارات) | اتركه فارغًا أو `false` في الإنتاج |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | اختياري | Client ID العام | يُظهر زر Google؛ **لا تضع Client Secret هنا أبدًا** |
| `NEXT_PUBLIC_PHARMACIST_API_URL` | نعم | `http://localhost:5050/api` | نفس واجهة API |
| `NEXT_PUBLIC_GOOGLE_CALLBACK_URL` | مرجعي | `http://localhost:3000/auth/google/callback` | لا يقرأه الكود؛ الوجهة الفعلية تأتي من `PUBLIC_APP_URL` في الباك إند |

**Backend (`.env`):**

| المتغير | إلزامي | القيمة المحلية | ملاحظات |
|---------|--------|-----------------|----------|
| `NODE_ENV` | نعم | `development` | `production` عند النشر |
| `JWT_SECRET` | نعم | سر قوي ≥ 32 حرفًا | لا تستخدم القيمة الافتراضية في الإنتاج |
| `CORS_ORIGIN` | نعم | `http://localhost:3000,http://localhost:4200` | دومين الفرونت إند في الإنتاج |
| `PUBLIC_APP_URL` | لـ OAuth | `http://localhost:3000` | أساس روابط العودة بعد Google OAuth والربط وإعادة تعيين كلمة المرور |
| `GOOGLE_CLIENT_ID` | لـ OAuth | من Google Cloud | يبقى في الباك إند |
| `GOOGLE_CLIENT_SECRET` | لـ OAuth | من Google Cloud | **سري** — الباك إند فقط |
| `GOOGLE_CALLBACK_URL` | لـ OAuth | `http://localhost:5050/api/auth/google` | يقبل مع/بدون `/callback`؛ الناتج الفعلي ينتهي دائمًا بـ `/api/auth/google/callback` |

> ملاحظة: `.env.local` المحلي يضبط `NEXT_PUBLIC_ENABLE_DEMO=true` كي تعمل اختبارات Playwright القديمة التي تنقر أزرار الديمو على بناء الإنتاج. في النشر الإنتاجي يجب تركه فارغًا أو `false`.

---

## 📁 قائمة الملفات

### Frontend — جديدة

| الملف | الغرض |
|-------|--------|
| `src/lib/auth/url.ts` | تطبيع الروابط، `getAppBaseUrl`، `getBackendApiBaseUrl`، `getGoogleOAuthLandingUrl` |
| `src/lib/auth/errors.ts` | `AuthErrorCode` + الرسائل العربية + التطبيع + خرائط OAuth |
| `src/lib/auth/data-mode.ts` | قراءة `NEXT_PUBLIC_DATA_MODE` الصارمة |
| `src/lib/auth/demo-mode.ts` | `isDemoEnabled()` |
| `src/lib/auth/session-cookie.ts` | بناء/قراءة كوكي `maros-session` |
| `src/lib/auth/link-account.ts` | منطق قرار ربط الحساب (4 قواعد) |
| `src/lib/auth/index.ts` | `getAuthService()` + `httpSessionService` + إعادة التصدير |
| `src/lib/logger.ts` | Logger موحد مع حجب الحساسية |
| `src/components/auth/DemoButtons.tsx` | المكوّن الوحيد لأزرار الديمو (مشروط بالعلم) |
| `proxy.ts` | حماية `/patient/*` في Next.js 16 |
| `app/auth/google/login/route.js` | مدخل OAuth من نفس الأصل → الباك إند |
| `tests/unit/url.test.ts` | 10 اختبارات |
| `tests/unit/data-mode.test.ts` | 7 اختبارات |
| `tests/unit/link-account.test.ts` | 11 اختبارًا |
| `tests/unit/google-callback.test.js` | 10 اختبارات |
| `tests/unit/demo-and-errors.test.ts` | 8 اختبارات |
| `tests/auth-protection.spec.js` | 4 اختبارات Playwright |
| `vitest.config.mjs` | إعداد Vitest (حل `@/` → `src/` ثم الجذر) |

### Frontend — معدلة (أبرزها)

- `lib/auth/http-session.js`: `googleOAuthBase()`، `handleGoogleCallback()` async/نتيجة موحدة، `getSession`، مساعدات pending-link، `finalizeLogin` يجلب `/auth/me` قبل الحفظ، مزامنة كوكي الجلسة.
- `lib/auth/auth-service.js`: مزامنة كوكي الجلسة.
- `app/auth/google/{callback,error,link}/page.jsx`.
- `components/auth.jsx`: دعم `?next=` الآمن + استخدام `getGoogleOAuthLandingUrl` + رسالة وضع http.
- `components/google-login-button` (استخدام `startGoogleLogin` عبر helper).
- `app/auth/patient/{login,register,forgot-password}/*`: `getAuthService()` + إخفاء الديمو.
- `components/patient/{PatientGuard,PatientShell}.jsx`، `app/patient/profile/ProfileClient.jsx`، `app/patient/settings/SettingsClient.jsx`.
- `components/{maros.jsx,auth/…}` وعناصر الديمو في `components/dashboard/role-auth-screen.jsx`، `components/pharmacist/{auth-screen,pharmacist-shell,profile-screen}.jsx`، `components/warehouse/settings-screen.jsx`، `components/admin/settings-screen.jsx`، `components/landing/FAQ.jsx`، `app/admin/(dashboard)/layout.jsx`، `app/warehouse/(dashboard)/layout.jsx`، `app/patient/help/HelpClient.jsx`.
- `.env.example`، `package.json` (سكربت `test` + `vitest` و`vitest.config.mjs`)، `tests/patient-portal.spec.js` (توقع `/login?next=`).

### Backend — جديدة/معدلة

- `src/routes/auth-google.js` (معدل/موسّع)، `src/routes/auth.js`، `src/app.js`، `.env.example`.
- `tests/google-oauth.test.js` (جديد)، `tests/health.test.js` (جديد).

---

## ✅ معايير القبول والتحقق

| المعيار | النتيجة |
|---------|---------|
| `npm test` في الفرونت إند (Vitest) | ✅ 5 ملفات، **46 اختبارًا ناجحًا** |
| `npm test` في الباك إند | ✅ **79 اختبارًا ناجحًا، 0 فشل** |
| `npm run check` في الباك إند | ✅ نجح (`node --check` لـ `app.js` و`server.js`) |
| `npm run build` في الفرونت إند | ✅ نجح — **108 مسارات** (≥ 90) مع `ƒ Proxy (Middleware)` |
| `npm run lint` في الفرونت إند | ✅ **0 أخطاء / 0 تحذيرات** |
| Playwright: `tests/auth-protection.spec.js` + حارس `patient-portal` | ✅ **5/5 ناجحة** على بناء الإنتاج (`next start`) والباك إند يعمل |
| `googleOAuthBase` | ✅ 2 نتائج فقط (تعريف + استخدام) |
| `window\.location` داخل مجلدات auth | ✅ 0 |
| `mockAuthService` في `app/` + `components/` | ✅ 0 |
| استيرادات `lib/auth/auth-service` المباشرة في `app/` + `components/` | ✅ 0 |
| قراءات `NEXT_PUBLIC_DATA_MODE` خارج `src/lib/auth/` | ✅ 0 |
| `NEXT_PUBLIC_ENABLE_DEMO` خارج `demo-mode.ts` + `DemoButtons.tsx` | ✅ 0 |
| `NEXT_PUBLIC_ENABLE_DEV_TOOLS` في الكود | ✅ 0 |
| `email_verified` (snake_case خاطئ) في الفرونت | ✅ 0 |
| استيرادات `lib/store` / `lib/data` في `app/` | ✅ 0 |
| الملفات المحذوفة في المرحلة 1 ما زالت غير موجودة | ✅ (`lib/server/*`، `lib/services/patient.js`، `src/services/mock/patient.service.js`، `components/PharmacyMap.jsx`) |
| `proxy.ts` موجود و`middleware.ts` غير موجود | ✅ |
| `version` في `/health` يطابق `/^\d+\.\d+\.\d+/` (الباك إند) | ✅ `1.1.0` |
| عدم وجود أسرار في متغيرات `NEXT_PUBLIC_*` | ✅ (المسموح فقط: `APP_URL`, `DATA_MODE`, `ENABLE_DEMO`, `API_BASE_URL`, `GOOGLE_CLIENT_ID` العام) |

### اختبار تسجيل الدخول اليدوي (تحقق إضافي)

- `patient@demo.maro` / `demo1234` على `:3210` مع `NEXT_PUBLIC_DATA_MODE=http` → يوجّه إلى `/patient/orders` ويضبط كوكي `maros-session` (طول 55) ويخزن التوكنات وبيانات المستخدم في `localStorage`.
- `GET http://localhost:5050/health` → `{"status":"ok","service":"DawaLink API","version":"1.1.0"}`.

---

## ⚠️ ملاحظات صريحة / حدود معروفة

1. **اختبار E2E قديم لدورة طلب المريض (`tests/patient-portal.spec.js` — "patient creates an order…") لا يزال يفشل في وضع `http`، وليس بسبب تغييرات المرحلة 2:**
   - الاختبار يفتح `/patient/medicines/m1` (معرّف وهمي)، بينما صفحة تفاصيل الدواء في `src/lib/services/patient.ts` تتوقع معرّفًا رقميًا من الباك إند وتعيد التوجيه عند عدم تطابقه، كما أن `getMedicineDetails` تعيد `offers: []` فلا تظهر أزرار "أضف للسلة".
   - هذا فجوة ربط قديمة بين بوابة المريض والباك إند ومجالها **Prompt 4 (المرحلة 4)**. اختبارات الحماية/المصادقة كلها ناجحة.
2. **كوكي `maros-session` ليست توكن مصادقة:** هي بوابة توجيه خفيفة (role + exp) مكتوبة من طبقة المتصفح لتمكين `proxy.ts` من حماية SSR. من يستطيع تعديل `localStorage` يستطيع تعديلها، لكنه لا يحصل على أي صلاحية API لأن الباك إند يتحقق من Bearer JWT لكل طلب. هذا موثق في أعلى `proxy.ts` و`session-cookie.ts`.
3. **صفحات `/patient/*`** ما زالت تستورد `mockPatientService` (طبقة التوافق مع `src/lib/services/patient.ts`) لأن ربط بيانات المريض الحقيقية الكامل هو نطاق Prompt 4؛ ما أُزيل في هذه المرحلة هو اعتماد **المصادقة** على `mockAuthService` المباشر.
4. **البناء الإنتاجي يدمج قيم `.env.local` وقت البناء** (مثل `NEXT_PUBLIC_DATA_MODE=http`)؛ يجب ضبط متغيرات `NEXT_PUBLIC_*` الصحيحة في بيئة البناء/النشر وإلا ستفشل الدوال الصارمة (`getAppBaseUrl`, `getDataMode`) عمدًا.
5. **لم يتم عمل commit/push** — كل التغييرات ما زالت محلية غير ملتزمة، بما فيها تغييرات المرحلة 1 والباك إند السابقة.

---

## 🚀 الخطوة التالية المقترحة (سطران)

- **المرحلة 3 (Prompt 3):** سد ثغرات الباك إند — دورة طلبات المرضى والعناوين والروشتات، أوامر الشراء والخصومات، تحرير الحجوزات، تسليم الشحنات، سجل البحث، والبريد الإلكتروني.
- **المرحلة 4 (Prompt 4):** ربط بوابة المريض بالكامل بـ `src/lib/services/patient.ts` الحقيقي وإزالة `mockPatientService` من `app/patient/*` وحل فجوة `getMedicineDetails`/`offers` حتى تنجح دورة الطلب E2E.
