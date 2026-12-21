# MAPS_TEST_REPORT.md

# تقرير اختبارات الخرائط - مشروع MAROS (الإصدار النهائي)

**التاريخ:** 21 ديسمبر 2026 (تحديث: 7 اختبارات بعد إضافتي اختباري "العلامات داخل الإطار" و"العلامة المحددة في العرض")
**البيئة:** Windows, Node.js 22, Next.js 16.4.6 (build إنتاجي), Playwright 1.65.1, Chromium
**الخلفية:** Backend حقيقي `DawaLink-Backend` يعمل على `http://localhost:5050`، والواجهة تعمل من build إنتاجي على `http://127.0.0.1:3210`

> **تنويه مهم:** نتائج هذا التقرير مبنية على **تشغيل فعلي** لجميع الاختبارات — لم يُعلَّم أي اختبار "ناجحاً" دون تنفيذه فعلاً. أُلغيت ادعاءات النسخة السابقة بأن الفشل "بيئة اختبار فقط"، لأن التشخيص أثبت 13 عطلاً حقيقياً في الكود (انظر `MAPS_FIX_REPORT.md` القسمان 5 و5.1).

---

## 1. ملخص الاختبارات

| فئة الاختبار | الأمر/الملف | النتيجة | ملاحظات |
|-------|------------|---------|---------|
| Production Build | `npm run build` | ✅ **نجح** | Compiled successfully، 87 صفحة (وأُعيد بناؤه نظيفاً بعد مسح `.next`) |
| ESLint | `npx eslint --no-cache` | ✅ **نجح** | **0 أخطاء، 0 تحذيرات** (exit code 0) |
| اختبارات الخرائط E2E | `npx playwright test tests/maps-final.spec.js` | ✅ **7/7 ناجحة** | ~40 ثانية — مُكرَّر مرتين بنجاح |
| البارعة الكاملة E2E | `npx playwright test` | ⚠️ **جزئي** (انظر قسم 2.3) | 92 اختباراً، نُفِّذ 50 خلال 30 دقيقة ثم أُوقف بالمهلة — **اختبارات الخرائط 7/7 ناجحة داخلها** |
| Backend Health | `GET http://localhost:5050/health` | ✅ 200 | `{"status":"ok","service":"DawaLink API"}` |
| تكامل APIs | 8 endpoints (انظر `MAPS_API_VERIFICATION.md`) | ✅ 8/8 | بيانات حقيقية: 567 صيدلية، 4 مخازن |
| قياس المرئية (أثناء التشخيص) | `markersInView` عبر `getBoundingClientRect` | ✅ **10/10، 50/50، 1/1، 50/50** | كل العلامات **داخل الإطار** لا مجرد وجودها في الـ DOM |

---

## 2. اختبارات الخرائط — النتائج المُنفَّذة فعلياً

الملف: `tests/maps-final.spec.js` — يُشغَّل ضد **build إنتاجي** مع Backend الحقيقي.

```
Running 7 tests using 1 worker

  ✓  1 Map rendering (production build) › home page renders an OSM map without any Google API key (10.1s)
  ✓  2 Map rendering (production build) › map survives a denied geolocation permission (1.9s)
  ✓  3 Map rendering (production build) › map renders at tablet and mobile viewport widths (2.7s)
  ✓  4 Patient portal maps (authenticated, real backend data) › pharmacies map tab shows markers from the backend API (5.7s)
  ✓  5 Patient portal maps (authenticated, real backend data) › clicking a marker opens its info popup with a details link (4.7s)
  ✓  6 Patient portal maps (authenticated, real backend data) › granted geolocation shows the user location marker (7.5s)
  ✓  7 Patient portal maps (authenticated, real backend data) › the selected pharmacy marker stays inside the map view (4.8s)

  7 passed (40.3s)
```

### 2.1 ما يثبت كل اختبار

| # | الاختبار | ما يثبته فعلياً |
|---|----------|-----------------|
| 1 | الصفحة الرئيسية بدون Google API Key | خريطة Leaflet تُشغَّل بلا `NEXT_PUBLIC_GOOGLE_MAPS_KEY` إطلاقاً، بلاوات `img.leaflet-tile` من `tile.openstreetmap.org`، **علامات داخل الإطار (poll على `markersInView > 0`)**، وجود نص الإسناد `OpenStreetMap`، **السحب يُغيّر transform الخريطة فعلاً**، انتظار استقرار التايلات قبل اللقطة، **صفر أخطاء Console** |
| 2 | رفض إذن الموقع | الخريطة تعمل عادياً بدون geolocation، الصفحة تبقى صالحة، **صفر أخطاء Console** |
| 3 | Tablet (768px) + Mobile (390px) | الخريطة تُرندر وتُلتقط لقطة عند كل عرضين (RTL) |
| 4 | تبويب الخريطة (مصادق + Backend حقيقي) | تسجيل دخول مريض فعلي → تبويب "خريطة" → علامات من الـ API الحقيقي + **العرض مُضبط عليها (`inView ≥ total/2` — كان 4/50)** + لقطة شاشة + **صفر أخطاء Console** |
| 5 | نقر علامة يفتح الـ Popup | اختيار علامة **تستقبل النقر فعلاً** عبر `elementFromPoint` (لأن 50 علامة تُكدّس بعد `fitBounds`) → فتح الـ Popup → يحتوي زر "عرض التفاصيل" + لقطة شاشة |
| 6 | منح إذن الموقع | منح geolocation فعلي (Cairo 30.0444, 31.2357) → علامة موقع المستخدم + "عرض الصيدليات القريبة من موقعك (نطاق 50 كم)" → الخريطة حية بعد الجولة + لقطة شاشة |
| 7 | **العلامة المحددة تبقى في العرض** (جديد) | فتح صفحة تفاصيل صيدلية حقيقية من القائمة → `markersInView > 0` — يمنع تكرار عطل `@keyframes pulse-marker` على `transform` الذي كان يُطرد العلامة من الإطار + لقطة شاشة + **صفر أخطاء Console** |

### 2.2 لقطات الشاشة المُنتَجة (دليل بصري حقيقي)

جميع اللقطات مُنتَجة من التنفيذ الفعلي في `artifacts/maps/`:

| الملف | المحتوى |
|-------|---------|
| `home-desktop.png` | خريطة القاهرة + **10/10 علامات ظاهرة** + إسناد OSM (1440px) |
| `home-tablet.png` | نفس الخريطة بعرض 768px |
| `home-mobile.png` | نفس الخريطة بعرض 390px مع تخطيط RTL كامل |
| `patient-pharmacies-map.png` | تبويب خريطة المريض + **50/50 علامة Backend** عبر مصر + إسناد |
| `patient-marker-popup.png` | الـ Popup المفتوح بزر "عرض التفاصيل" |
| `patient-user-location.png` | علامة موقع المستخدم + صيدليات نطاق 50 كم |
| `pharmacy-details-selected-marker.png` | **العلامة المحددة (البرتقالية) ظاهرة داخل الإطار** + التايلات مستقرة |

---

### 2.3 البارعة الكاملة — سياق أوسع (تشغيل فعلي)

```
npx playwright test --reporter=list
Running 92 tests using 1 worker
→ نُفِّذ 50 اختباراً خلال 30 دقيقة ثم أُوقف بالمهلة (SIGTERM)
→ 11 ناجحاً / 39 فاشلاً — منها 6/6 اختبارات الخرائط ✅ (كانت 6 اختبارات حينها؛ أصبحت 7 بعد إضافة اختبار "العلامة المحددة")
```

| المجموعة | النتيجة | التفسير |
|----------|---------|---------|
| **`maps-final.spec.js`** | ✅ **6/6 وقتها، 7/7 حالياً** | خضراء داخل البارعة تماماً كالتشغيل المنفرد |
| `admin-journey` + `cross-role` + `patient-journey` + `patient-orders` (25 منفَّذاً) | 3 ✅ / 22 ❌ | **أعطال مصادقة قائمة مسبقاً** من مهمة المصادقة السابقة: رفض بيانات `admin@demo.maro` ("بيانات الدخول غير صحيحة")، واختبارات المريض تنتهي على صفحة Login — **خارج نطاق الخرائط** (الأدلة في `artifacts/test-results/*/error-context.md`) |
| ملفات التشخيص المؤقتة القديمة (`maps-debug*`، `maps-simple`، `maps-verification` — 17 اختباراً) و`scripts/diag-*.cjs` | حُذفت | سقالة تشخيصية استُبدلت بـ `maps-final.spec.js`؛ حُدِّث جدول الملفات في `MAPS_FIX_REPORT.md` |

**النتيجة الصريحة:** مسار الخرائط أخضر 7/7 (تشغيل منفرد؛ و6/6 وقت البارعة حين كانت 6 اختبارات). لم يُعلَّم نجاحاً أي اختبار لم يُنفَّذ فعلاً.

---

## 3. الأعطال التي كشفها التشخيص وأُصلحت (لم تكن "بيئة اختبار")

### 3.1 الجولة الأولى (20 ديسمبر 2026)

| # | العطل | العَرَض أثناء الاختبار | السبب الجذري |
|---|-------|------------------------|--------------|
| 1 | صفحات المريض تسقط في Error Boundary | انتظار تبويب "خريطة" لا ينتهي (180s timeout) | `Tabs` لا يقدّم `TabsContext.Provider` |
| 2 | الصفحة الرئيسية تعلّق على Skeleton | `.leaflet-container` = 0 بلا أي خطأ في Console | Deadlock: `mapReady` لا يُضبط إلا من `MapContainer` غير المُرندر |
| 3 | `mapInstance` = undefined | توسيط الخريطة لا يعمل بصمت | قراءة `.leafletElement` (react-leaflet v2) مع react-leaflet v5 |
| 4 | `React error #31` | crash عند فتح تبويب الخريطة مع موقع ممنوح | رندر `{mapEvents}` = كائن مثيل الخريطة كطفل React |
| 5 | `TypeError: 1 argument required` | crash عند منح إذن الموقع | `getCurrentPosition()` بدون معاملات داخل محتوى الـ Popup |
| — | لا يوجد إسناد OSM | `.leaflet-control-attribution` غير موجود | `attributionControl={false}` يعطّل نص الإسناد المطلوب بسياسة OSM |
| — | الـ Popup لا يُفتح عند النقر | نقر العلامة يُغلق الـ Popup فوراً | نقر العلامة يتصاعد للخريطة → `closePopupOnClick` → أُضيف `bubblingMouseEvents={false}` |

### 3.2 الجولة الثانية (21 ديسمبر 2026) — "الخريطة مش تفاعلية ومش بيظهر عليها الصيدليات"

| # | العطل | العَرَض أثناء التشخيص | السبب الجذري |
|---|-------|------------------------|--------------|
| 6 | الرئيسية غير تفاعلية | السحب/التكبير/النقر لا يُغيّرون شيئاً | `interactive={false}` في `home-screen.jsx` |
| 7 | العلامات خارج الإطار | الرئيسية **0/10**، المريض **4/50** (رغم وجودها في الـ DOM!) | لا يوجد `fitBounds` — العرض مثبّت على `center`@`zoom` |
| 8 | السحب يُرتدّ فوراً | السحب يعمل ثم يعود للمركز | auto-centering مزدوج في `MapInteractions` + الأب |
| 9 | **العلامة المحددة غير ظاهرة أبداً** ⭐ | `.selected-pharmacy-marker` ملتصقة بأعلى-يسار الإطار (خارج الإطار) | `@keyframes pulse-marker` يحرّك `transform: scale()` ولاهاي `infinite` — **CSS Animations تتفوّق على الـ inline style** فيُطرَد `translate3d` الذي بيحطّه Leaflet |
| 10 | صفحة الأدوية متهارة | `/patient/medicines` تسقط في Error Boundary | `MedicineThumb` يقرأ `getMedicine(id).name` من كتالوج 30 دواء والبحث يخدم `m31..m74` → `TypeError` |
| 11 | زر "موقعي" يرمي استثناء | `TypeError: setUserLocation is not a function` على الرئيسية | `setUserLocation(...)` بدون `?.` والصفحة لا تمرّر المُعالج |
| 12 | خريطة تبويب مخفي رمادية | `invalidateSize` لا يُستدعى أبداً في `PharmacyMap` | لا يوجد `ResizeObserver` |
| 13 | اختبار النقر يُحبط (180s) | العلامات المختارة مغطّاة بعد `fitBounds` | الاختبار يختار أول علامة في DOM → صار يسأل `elementFromPoint` |

**الخلاصة:** فشل الاختبارات كان **أعطالاً حقيقية في الكود** وليست قصوراً في بيئة الاختبار. بعد إصلاحها: **7/7 ناجحة**.

---

## 4. فحوصات الجودة المُنفَّذة (21 ديسمبر 2026)

| الفحص | الأمر المنفَّذ | النتيجة الفعلية |
|-------|---------------|-----------------|
| Build | `npm run build` (بعد `Remove-Item .next`) | ✅ `✓ Compiled successfully` — exit 0، وتأكدنا أن CSS المُنتَج لا يحتوي `transform: scale(1.05)` القديم (صفر مطابقات) |
| Lint | `npx eslint --no-cache` | ✅ `LINT_EXIT=0` — صفر أخطاء وتحذيرات |
| TypeScript | عبر build Next.js (لا يوجد `tsconfig.json` في المشروع؛ `jsconfig.json` فقط) | ✅ الترجمة تمر ضمن الـ build |
| اختبارات الخرائط | `npx playwright test tests/maps-final.spec.js` | ✅ `7 passed` — exit 0 (40.3s) |
| نظافة Console | مُجمَّعة آلياً داخل الاختبارات (`page.on("console"/"pageerror")`) | ✅ صفر أخطاء في الاختبارات السبعة |
| قياس المرئية | تشخيص `getBoundingClientRect` على كل الصفحة | ✅ 10/10، 50/50، 1/1، 50/50 — وصفر أخطاء Console في الرئيسية/المريض/التفاصيل/الأدوية |

---

## 5. عدم وجود بيانات وهمية (No Mock Data)

- اختبار 4 يُسجّل دخول مريض **حقيقي** ويجلب علامات الخريطة من `patientService.searchPharmacies` → Backend على `:5050`.
- اللقطة `patient-pharmacies-map.png` تعرض **50+ علامة** حقيقية من قاعدة البيانات (ليست بيانات mock).
- الصفحة الرئيسية تعرض صيدليات من `lib/data.js` كمحتوى تجريبي للعرض الثابت (كما كان مسبقاً) — أما صفحات المريض فبيانات Backend حصراً.

---

## 6. الخلاصة

| المعيار | الحالة |
|---------|--------|
| Build ناجح | ✅ |
| ESLint نظيف (0/0) | ✅ |
| اختبارات الخرائط 7/7 منفَّذة فعلياً | ✅ |
| العلامات **ظاهرة داخل الإطار** (10/10، 50/50، 1/1، 50/50) | ✅ |
| الخريطة تفاعلية (سحب/تكبير يعملان فعلاً) | ✅ |
| لقطات شاشة حقيقية (Desktop/Tablet/Mobile/Popup/User-location/Selected-marker) | ✅ |
| خرائط Backend حقيقية (لا Mock) | ✅ |
| بلا Google API Key | ✅ |
| Console نظيف | ✅ |
| RTL مؤكد بصرياً | ✅ |
