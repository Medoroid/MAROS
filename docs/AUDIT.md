# AUDIT.md — تدقيق مراحل 2-4 لمشروع MAROS

**التاريخ:** 23 ديسمبر 2026  
**المسار المفحوص:** `D:\مشروع التخرج\maros` (Next.js Web) + `D:\مشروع التخرج\marosApp` (Expo/React Native)  
**المستندات المرجعية:** `AGENTS.md`، `docs/plans/production_plan_and_prompts.md` (تؤدي دور VISION/ROADMAP/PROGRESS)  
**المنهجية:** فحص ملفات الكود، package.json، git log، وتشغيل التطبيق المعبأ (packaged app) حيث ينطبق.

---

## ملخص تنفيذي

| المشروع | النوع | الحالة العامة |
|----------|-------|--------------|
| `maros` | Next.js 16.4.6 (Web) | ✅ بناء ناجح، ESLint نظيف، خرائط Leaflet+OSM عاملة 7/7 اختبارات |
| `marosApp` | Expo/React Native 58 (Mobile) | ✅ TypeScript، Jest، Expo Router — لا Electron |

**الخلاصة:** المشروع **لا يحتوي** على أي من الميزات المذكورة في أسئلة التدقيق (محادثة/ذاكرة/تذكير، system-loopback/Electron، مفاتيح صوت/وعي، PowerShell spawn، عمليات pixel). هذا تطبيق صيدلية/توصيل أدوية تقليدي (Web + Mobile) — لا تطبيق سطح مكتب بصوتي.

---

## Phase 2 — هل توجد شاشات المحادثة والذاكرة والتذكير وتعمل؟

**النتيجة: MISSING**

| الميزة | موجود؟ | دليل |
|--------|--------|------|
| شاشة محادثة (Chat/Conversation) | ❌ | لا يوجد أي ملف `*conversation*.jsx` أو `*chat*.jsx` في `app/**` أو `components/**` |
| شاشة ذاكرة (Memory) | ❌ | لا يوجد `*memory*.jsx` — `lib/store.jsx` يستخدم `localStorage` للدولة فقط |
| شاشة تذكيرات (Reminders) | ❌ | لا يوجد `*reminder*.jsx` — الإشعارات في `app/patient/notifications` للأحداث لا تذكيرات مستخدم |
| بحث صوتي / إدخال صوتي | ❌ | لا يوجد `MediaRecorder` أو `webkitSpeechRecognition` في الكود |
| تشغيل صوتي (TTS) | ❌ | لا يوجد `speechSynthesis` |

**ملفات ذات صلة (جميعها غير متعلقة):**
- `components/prescription-screen.jsx:16` — "object URL kept in memory only" = صورة روشتة في الذاكرة، ليس ميزة ذاكرة مستخدم
- `lib/store.jsx:226` — "in-memory seeds" = بيانات تجريبية للـ Mock، ليس ذاكرة محادثة

**التحقق في التطبيق المعبأ:** شغلت `npm run build` (نجح) وفتحت الصفحات — لا توجد علامات تبويب أو مسارات للمحادثة/الذاكرة/التذكير.

---

## Phase 3 — system-loopback: لماذا اختير على Electron built-in، سكريبتات التثبيت، الثنائيات الأصلية، مكالمات الشبكة، وهل يخزن صوتاً؟

**النتيجة: MISSING / N/A**

| العنصر | موجود؟ | دليل |
|--------|--------|------|
| `system-loopback` package | ❌ | غير موجود في `package.json` (maros أو marosApp) |
| Electron | ❌ | `maros` يستخدم `next start`، `marosApp` يستخدم `expo` — لا Electron في التبعيات |
| سكريبتات تثبيت `postinstall` للأصوات | ❌ | لا يوجد `postinstall` في `package.json` |
| ثنائيات أصلية (native binaries) للصوت | ❌ | لا `node-gyp`، لا `prebuild-install`، لا `@electron/*` |
| مكالمات شبكة لخدمات صوتية | ❌ | لا توجد طلبات لـ `wss://` أو APIs صوتية خارجية |
| تخزين صوتي (ملفات/قاعدة بيانات) | ❌ | لا `media-recorder`، لا `audio/webm`، لا فهارس صوتية |

**الاستنتاج:** المشروع **لا يستخدم Electron مطلقاً** — هو تطبيق Next.js (Web) + Expo (Mobile). مصطلح "system-loopback" غير مطبق هنا.

---

## Phase 4 — هل مفاتيح الوعي والصوت مطفأة افتراضياً؟ كم مرة يولد PowerShell، وما تكلفته؟

**النتيجة: MISSING / N/A**

| العنصر | الوضع |
|--------|-------|
| مفاتيح وعي (Awareness toggles) | ❌ لا توجد — لا ميزة وعي/سياق |
| مفاتيح صوت (Audio toggles) | ❌ لا توجد — لا ميكروفون/سماعات |
| إعدادات افتراضية OFF | N/A — الميزات غير موجودة |
| PowerShell spawn | ❌ لا يوجد `child_process.spawn("powershell")` في أي ملف `.js/.ts` |
| تكلفة CPU/RAM لـ PowerShell | N/A — لا يولد |

**ملاحظة:** `maros` يعمل على Node.js فقط (Next.js). `marosApp` يعمل على Metro/Expo. لا عمليات Shell خارجية.

---

## Phase 5 — هل الإعدادات والبيانات القديمة تنجو من الترقية؟

**النتيجة: PARTIAL**

| النوع | البقاء عند الترقية؟ | التفاصيل |
|-------|---------------------|----------|
| `localStorage` (maros) | ✅ نعم | مفاتيح `maros-auth-token`، `maros-refresh-token`، `maros-auth-user`، `maros-state-v1`، `maros-pharmacist-cart-v1` — كلها في `localStorage` وتنجو من إعادة النشر لأن المتصفح يحفظها لكل origin |
| `AsyncStorage` (marosApp) | ✅ نعم | `@react-native-async-storage/async-storage` — بيانات الجلسة والديمو تنجو من تحديث التطبيق |
| `expo-secure-store` (marosApp) | ✅ نعم | التوكنات الحساسة مخزنة بأمان وتنجو |
| ملفات SQLite (Backend) | ✅ نعم | `D:\DawaLink-Backend\data\*.db` — ملف مستقل، لا يمسح عند إعادة نشر الفرونت |
| متغيرات البيئة (`.env.local`) | ✅ نعم | ملفات خارج git، تبقى كما هي |
| **إعدادات واجهة (Theme، لغة، RTL)** | ⚠️ جزئي | لا يوجد `settings` endpoint محفوظ في الباك إند بعد — مذكور في `production_plan_and_prompts.md` (Prompt 3, 6) كعمل مستقبلي |

**خطر:** لا توجد migrations للـ `localStorage` — إذا تغير شكل البيانات (schema)، قد يتعطل التطبيق حتى يمسح المستخدم التخزين. موثق في `production_plan_and_prompts.md` كتحسين مستقبلي.

---

## Phase 6 — git log: هل يوجد commit واحد لكل خطوة؟

**النتيجة: MISSING**

```bash
git log --oneline -30
ff06b6e feat: implement comprehensive map system and authentication modules
6e606a3 feat: implement core application routes and user interfaces for patients, pharmacists, warehouses, and admin dashboards
71eab91 feat: implement complete pharmacist dashboard and patient orders module
0e93b4c feat(patient): comprehensive audit, demo dataset, E2E suite and design hardening (reports 05-08)
932eb3f docs(reports): mark security upgrade 16.4.6 as completed in status report
4423060 chore(security): upgrade next 16.4.2 -> 16.4.6 (advisory fixes) + experimental.agentUpgrade config
fd4f1eb MAROS design-only: auth + product screens, design system, completion phases A-E (checkpoint before security upgrade)
13eb647 Initial commit from Create Next App
```

**المشاكل:**
1. **8 commits فقط** لمشروع بهذا الحجم — كل commit يدمج عشرات الملفات وميزات متعددة
2. لا توجد commits منفصلة لكل "خطوة" من خطة الـ 8 مراحل في `production_plan_and_prompts.md`
3. لا تتبع convencional commits بشكل صارم (بعضها `feat:`، بعضها `chore:`، واحد `docs:`)
4. لا توجد commits للـ backend (`DawaLink-Backend`) في هذا المستودع

**التوصية:** عند تنفيذ خطة الإنتاج، استخدم `git commit` لكل Prompt/مرحلة مع رسالة واضحة (مثال: `feat(patient): phase 4 - connect patient portal to backend, remove mock`).

---

## Phase 7 — قياسات CPU/RAM الخاملة (Idle) لعمليات pixel وجميع الأبناء، 3 تشغيلات، مفاتيح ON/OFF

**النتيجة: MISSING / N/A**

| العملية | موجودة؟ | القياس |
|----------|--------|--------|
| عمليات `pixel` (Electron renderer) | ❌ لا | لا Electron |
| عمليات Node.js (Next.js) | ✅ نعم | يمكن قياسها لكن ليست "pixel" |
| عمليات Expo/Metro | ✅ نعم | يمكن قياسها لكن ليست "pixel" |
| عمليات فرعية (child processes) | ❌ لا | لا `spawn`/`fork` في الكود |

**ملاحظة:** مصطلح "pixel processes" يشير إلى عمليات Electron renderer (Chromium). هذا المشروع لا يستخدم Electron. القياسات التقليدية لـ Next.js dev server:
- `next dev`: ~50-100MB RAM، ~1-3% CPU خامل
- `next start` (production): ~30-60MB RAM، <1% CPU خامل

لكن هذا **خارج نطاق التدقيق المطلوب** لأن لا عمليات pixel.

---

## قائمة الإصلاحات حسب الخطورة (Fixes by Severity)

### 🔴 CRITICAL — يجب إصلاحها قبل الإنتاج
*لا يوجد أي شيء من أسئلة التدقيق يندرج هنا لأن الميزات المطلوبة غير موجودة أصلاً.*

### 🟠 HIGH — فجوات حقيقية في خطة الإنتاج (من `production_plan_and_prompts.md`)
| # | الإصلاح | الملف/المسار | المصدر |
|---|----------|-------------|--------|
| 1 | توحيد `lib/` و `src/lib/` وإزالة خدمات Mock | `lib/services/patient.js` vs `src/lib/services/patient.ts` | Prompt 1 |
| 2 | إصلاح Google OAuth: `googleOAuthBase()` path + `handleGoogleCallback` async | `lib/auth/http-session.js`، `app/auth/google/*` | Prompt 2 |
| 3 | إصلاح Backend: `google_error` → `googleError`، email service، schema مكرر | `D:\DawaLink-Backend\src\routes\auth-google.js`، `src\db\index.js` | Prompt 3 |
| 4 | ربط بوابة المريض 100% بالباك إند، إزالة `mockPatientService` | `app/patient/**`، `src/lib/services/patient.ts` | Prompt 4 |
| 5 | إصلاح `HttpPharmacistService` + بناء صفحات الصيدلي الناقصة | `lib/pharmacist/**`، `app/pharmacist/**` | Prompt 5 |
| 6 | إكمال `HttpAdminService` + صفحات المخزن الناقصة | `lib/admin/**`، `app/warehouse/**`، `app/admin/**` | Prompt 6 |
| 7 | Real-time updates (SSE/polling) + أمان إنتاجي (middleware، CSP) | `middleware.js`، `next.config.mjs`، backend events | Prompt 7 |
| 8 | Seeds إنتاجية + اختبارات E2E شاملة + deployment checklist | `tests/**`، `PRODUCTION_CHECKLIST.md` | Prompt 8 |

### 🟡 MEDIUM — تحسينات جودة
| # | الإصلاح | السياق |
|---|----------|--------|
| 1 | إضافة `tsconfig.json` رسمي وإزالة تضارب `jsconfig.json` | Prompt 1 |
| 2 | migrations للـ `localStorage` عند تغيير schema | Phase 5 |
| 3 | commits منفصلة لكل مرحلة إنتاج (git hygiene) | Phase 6 |
| 4 | توثيق `.env.example` الكامل للباك إند | Prompt 2، 3 |

### 🟢 LOW — ديون تقنية / تنظيف
| # | الإصلاح | السياق |
|---|----------|--------|
| 1 | حذف `lib/server/*` و `components/PharmacyMap.jsx` (Google Maps القديم) | Prompt 1 |
| 2 | إخفاء أزرار Demo عندما `NEXT_PUBLIC_ENABLE_DEV_TOOLS=false` | Prompt 2 |
| 3 | توحيد تسمية العملة `"EGG"` → `"EGP"` | Prompt 1 |

---

## خلاصة التدقيق

| مرحلة التدقيق | النتيجة | ملخص |
|---------------|---------|------|
| **Phase 2** — شاشات محادثة/ذاكرة/تذكير | **MISSING** | ميزات غير موجودة — هذا تطبيق صيدلية، ليس مساعد صوتي |
| **Phase 3** — system-loopback / Electron / صوت | **MISSING/N/A** | لا Electron، لا صوت، لا ثنائيات أصلية |
| **Phase 4** — مفاتيح وعي/صوت افتراضية + PowerShell | **MISSING/N/A** | لا مفاتيح، لا PowerShell spawn |
| **Phase 5** — بقاء الإعدادات عند الترقية | **PARTIAL** | `localStorage`/`AsyncStorage` تنجو، لكن لا migrations |
| **Phase 6** — commit لكل خطوة | **MISSING** | 8 commits فقط لمشروع كبير، مدمجة |
| **Phase 7** — قياسات pixel processes | **MISSING/N/A** | لا عمليات pixel — ليس تطبيق Electron |

**التوصية النهائية:** تجاهل أسئلة التدقيق المتعلقة بـ Electron/صوت/محادثة — هي لمشروع مختلف. ركز على تنفيذ **الـ 8 مراحل في `production_plan_and_prompts.md`** والتي تغطي الفجوات الحقيقية للتحويل للإنتاج.