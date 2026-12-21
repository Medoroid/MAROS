# MAROS-MAP-IMPLEMENTATION-REPORT.md

# تقرير تنفيذ نظام الخرائط — مشروع MAROS

**التاريخ:** 20–21 ديسمبر 2026 (جولتان: إصلاح التحميل، ثم إصلاح التفاعل وظهور العلامات)
**النطاق:** إصلاح عطل "تعذّر تحميل الخريطة" وتهيئة خرائط Leaflet + OpenStreetMap حقيقية مربوطة بـ Backend
**الحالة النهائية:** ✅ مكتمل — الاختبارات **7/7 ناجحة فعلياً** ضد build إنتاجي، والعلامات **ظاهرة داخل الإطار** (10/10 و50/50 و1/1 و50/50)

---

## 1. الحالة السابقة (Prior State)

قبل التدخل كانت الحالة كالتالي:

- **الصفحة الرئيسية** (`components/home-screen.jsx`) كانت تستورد `components/PharmacyMap.jsx` القديم المبني على **Google Maps JavaScript Loader** ويطلب `NEXT_PUBLIC_GOOGLE_MAPS_KEY` — **مفتاح غير موجود** في البيئة، فتبقى الخريطة عالقة في حالة تحميل لا تنتهي، وهو ظاهر "تعذّر تحميل الخريطة" للمستخدم.
- **مكوّنات الخريطة** كانت مبعثرة: نسختان من `PharmacyMap` (واحد Google وواحد Leaflet)، وبدون طبقات خطأ موحدة (Loading / Success / Empty / Tile Error / Permission Denied / Geolocation Unavailable / API Error / Invalid Coordinates).
- **مكوّن `Tabs`** في `components/ui/Tabs.jsx` لا يقدّم `TabsContext.Provider` → أي صفحة تستخدم `TabsTrigger/TabsContent` تسقط في Error Boundary.
- **`hooks/useUserLocation.ts`** يحتوي مرجع `useRef` غير مستورد (كان سيُسبّب ReferenceError) ومنطق مزدوج يُكرر طلبات API.
- **صفحات المريض/الصيدلي/الأدمن** كانت تعاني من استيرادات Tabs ناقصة وتأثيرات (effects) مكررة تضاعف الطلبات.
- **لا توجد** حالات خطأ موحدة، ولا Retry، ولا إسناد OSM ظاهر، ولا اختبارات خرائط آلية.

---

## 2. السبب الجذري (Root Cause)

**السبب المباشر للعطل الأصلي:** الصفحة الرئيسية تعتمد على Google Maps Loader بمفتاح غير مفعّل → لا يُحمَّل Leaflet إطلاقاً → الخريطة عالقة/فارغة.

**أعطال جذرية إضافية اكتشفتها جولة التحقق (كلها حقيقية وليست "بيئة اختبار"):**

| # | العطل | الملف | التفصيل |
|---|-------|-------|---------|
| 1 | **Deadlock مؤشر التحميل** | `components/shared/LocationMap.jsx` | `if (!mapReady) return <Skeleton/>` بينما `mapReady` لا يُضبط إلا من ref الخاص بـ `MapContainer` الذي لا يُرندر → Skeleton للأبد |
| 2 | **خطأ API قديم** | `LocationMap.jsx` + `components/patient/PharmacyMap.jsx` | قراءة `instance.leafletElement` (react-leaflet v2) بينما المشروع يستخدم **react-leaflet v5** الذي يمرّر مثيل `Map` مباشرة → `mapInstance = undefined` بصمت |
| 3 | **Tabs بدون Context** | `components/ui/Tabs.jsx` | `Tabs` يرندر `<div>` فقط بلا `TabsContext.Provider` → `Error: Tabs components must be used within Tabs` → Error Boundary في **7 صفحات خرائط** |
| 4 | **رندر كائن React** | `LocationMap.jsx` + `PharmacyMap.jsx` | `{mapEvents}` تُرندر قيمة `useMapEvents()` (مثيل الخريطة كائن) → `React error #31` → crash عند فتح تبويب الخريطة |
| 5 | **`getCurrentPosition()` بدون معاملات** | `LocationMap.jsx` + `PharmacyMap.jsx` | حساب "دقة الموقع" داخل محتوى الـ Popup أثناء الرندر → `TypeError: 1 argument required` عند منح إذن الموقع |
| 6 | **إسناد OSM معطّل** | المكونان معاً | `attributionControl={false}` يمنع ظهور `© OpenStreetMap contributors` (مخالفة لسياسة OSM) |
| 7 | **الـ Popup يُغلق فوراً** | المكونان معاً | نقر العلامة يتصاعد للخريطة → `closePopupOnClick` يُغلق الـ Popup قبل ملاحظته |

**جولة ثانية — "الخريطة مش تفاعلية ومش بيظهر عليها الصيدليات" (21 ديسمبر 2026):**

تشخيص فعلي في المتصفح (قياس العلامات **داخل الإطار المرئي** وليس مجرد وجودها في الـ DOM) كشف أن الصفحة الرئيسية تُظهر **0 من 10** علامات وخريطة المريض **4 من 50**، مع تعطيل السحب كلياً:

| # | العطل | الملف | التفصيل |
|---|-------|-------|---------|
| 8 | **الخريطة الرئيسية غير تفاعلية** | `components/home-screen.jsx` | `interactive={false}` → السحب/التكبير/النقر معطّلة كلياً (أصبح `true`) |
| 9 | **لا يوجد ضبط للعرض (fitBounds)** | `LocationMap.jsx` + `PharmacyMap.jsx` | العرض مثبّت على `center`@`zoom` بينما العلامات موزّعة على مدينة كاملة → كل العلامات **برّا الإطار** (0/10 و4/50). أصبح `fitBounds` على (العلامات ∪ موقع المستخدم) مع `padding: [40,40]` وحماية من إعادة الضبط بعد تفاعل المستخدم |
| 10 | **مركزتان متعارضتان** | `MapInteractions` في المكوّنين | تأثير auto-centering في `MapInteractions` + تأثير آخر في المكوّن الأب → أي سحب يُسحب العرض فوراً للخلف. أُلغي auto-centering وبقي زر "موقعي" يركّز بشكل صريح |
| 11 | **CSS animation يتغلّب على وضع Leaflet** ⭐ | `app/globals.css` | `@keyframes pulse-marker` يحرّك `transform: scale()` ولا نهائي `infinite` على العلامة المحددة. **CSS Animations تتفوّق على الـ inline style** → `translate3d(x,y)` اللي بيحطّه Leaflet يتطرّد → العلامة المحددة تبقى ملتصقة بأعلى-يسار الخريطة = **غير ظاهرة أبداً**. أصبح النبض على `filter` (توهّج) بدل `transform` |
| 12 | **انهيار صفحة بحث الأدوية** | `components/maros.jsx` | `MedicineThumb` يقرأ `getMedicine(id).name` من كتالوج `lib/data.js` (30 دواء) بينما صفحة البحث تخدم `m31..m74` → `TypeError: Cannot read properties of undefined` → Error Boundary → **الصفحة كلها متهارة**، وهي البوابة لصفحة "صيدليات الدواء" بالخريطة |
| 13 | **زر "موقعي" يرمي استثناء** | `LocationMap.jsx` | `setUserLocation(newLocation)` بدون `?.` والصفحة الرئيسية لا تمرر `onUserLocationChange` → `TypeError` عند النقر. أصبح الزر يُعرض فقط عند توفّر المُعالج + استدعاء اختياري |
| 14 | **خريطة مخفية لا تُحدَّث حجمها** | `components/patient/PharmacyMap.jsx` | لا يوجد `invalidateSize`/`ResizeObserver` → خريطة تُرندر داخل تبويب مخفي تبقى بحجم صفر (خريطة رمادية فارغة). أُضيف `ResizeObserver` + إعادة محاولة `fitToData` |
| 15 | **زر التكبير لا يعمل في الاختبار** | `tests/maps-final.spec.js` | اختبار النقر كان يختار أول علامة في DOM؛ بعد `fitBounds` تُكدّس 50 علامة فوق بعضها → العلامة المختارة مغطّاة → النقر يُحبط حتى انتهاء المهلة. أصبح الاختبار يسأل المتصفح `elementFromPoint` لأي علامة تستقبل النقر فعلاً |

---

## 3. الملفات المنشأة والمعدّلة (Files Created / Modified)

### 3.1 ملفات جديدة
| الملف | الوصف |
|-------|-------|
| `components/shared/LocationMap.jsx` | مكون الخريطة الموحد (Leaflet + OSM) مع 8 حالات + Retry + إسناد + RTL + `fitBounds` |
| `lib/map-utils.js` | تحقق الإحداثيات، Haversine، التنسيق، `DEFAULT_CENTER` (القاهرة) |
| `tests/maps-final.spec.js` | **7 اختبارات E2E نهائية** ضد build إنتاجي + Backend حقيقي (منها تحقق "العلامات ظاهرة داخل الإطار" و"قابلة للنقر") |
| `docs/maps/**` | تقارير التدقيق والإصلاح (5 تقارير قديمة + 6 تقارير التحقق النهائي) |
| `artifacts/maps/*.png` | 7 لقطات شاشة حقيقية من الاختبارات |

### 3.2 ملفات معدّلة (إصلاحات جذرية)
| الملف | التغيير |
|-------|---------|
| `components/home-screen.jsx` | استبدال Google `PharmacyMap` بـ `LocationMap` عبر `dynamic(..., { ssr: false })`، وتفعيل التفاعل (`interactive`) ورفع الارتفاع إلى 300px |
| `components/shared/LocationMap.jsx` | إزالة deadlock الـ skeleton، إصلاح ref (v5)، إزالة `{mapEvents}`، إصلاح الـ Popup، تفعيل الإسناد، رفع الـ Legend، **`fitBounds` للعلامات ∪ موقع المستخدم**، إزالة auto-centering المزدوج، حماية زر "موقعي" |
| `components/patient/PharmacyMap.jsx` | نفس الإصلاحات (ref، `{mapEvents}`، Popup، `bubblingMouseEvents`، الإسناد) + **`fitBounds`** + **`ResizeObserver`/`invalidateSize`** للخرايط المخفية |
| `app/globals.css` | **إيقاف تحريك `transform` على العلامات** — `pulse-marker` أصبح يحرّك `filter` (توهّج) بدل `scale()`، و`hover` يغيّر التوهج فقط. القاعدة: أي CSS animation على `transform` يطرد العلامة من موضعها |
| `components/maros.jsx` | `MedicineThumb` يتحمّل id غير معروف (`m?.name || name || "Rx"`) بدل انهيار الصفحة |
| `app/patient/medicines/MedicineSearchClient.jsx` | تمرير `name` إلى `MedicineThumb` ليعرض الأحرف الأولى من الاسم الحقيقي |
| `components/ui/Tabs.jsx` | إضافة `TabsContext.Provider` داخل `Tabs` (كان يرمي الخطأ في 7 صفحات) |
| `hooks/useUserLocation.ts` | استيراد `useRef`، تأجيل قراءة الكاش بعد hydration (مطابقة)، إزالة التأثيرات المكررة |
| `components/ClientOnly.jsx` | إعادة بناء بـ `useSyncExternalStore` (مطابقة hydration) |
| `app/patient/pharmacies/PharmaciesClient.jsx` | إزالة تأثير location المكرر (كان يضاعف طلبات API)، إضافة `toast` |
| `app/patient/medicines/[id]/pharmacies/MedicinePharmaciesClient.jsx` | إزالة التأثير المكرر |
| `app/patient/pharmacies/[id]/PharmacyDetailsClient.jsx` | إزالة التأثير المكرر |
| `components/pharmacist/*`، `components/admin/*` | إصلاح استيرادات `Tabs` / أيقونات |
| `components/warehouse/warehouse-provider.jsx` | إصلاح `useRouter` داخل المكوّن |
| `eslint.config.mjs` | إهمال `playwright-report/**` و `test-results/**` (كانت تُسبّب 60+ خطأ وهمي) |
| `playwright.config.mjs` | `baseURL: http://127.0.0.1:3210`، webServer تلقائي، لقطات عند الفشل |

---

## 4. المكتبات المستخدمة (Libraries)

| المكتبة | الإصدار | الغرض |
|---------|---------|-------|
| `leaflet` | ^1.9.4 | محرك الخريطة (مجاني، مفتوح المصدر) |
| `react-leaflet` | ^5.0.0 | ربط React مع Leaflet (طبقات، علامات، Popups) |
| `@types/leaflet` | ^1.9.23 | أنواع TypeScript |
| `next` | 16.4.6 | الإطار (dynamic import مع `ssr: false`) |
| `react` / `react-dom` | 19.3.0 | UI |
| `@playwright/test` | ^1.65.1 | اختبارات E2E |

**لم يُستخدم:** Google Maps، خرائط مدفوعة، أي مكتبة تحتاج مفتاح API.

---

## 5. مصدر التايلات (Tile Source)

```js
url = "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"   // {s} = a/b/c
attribution = '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
maxZoom = 19, minZoom = 3
```

- المصدر: **OpenStreetMap الرسمي** — مجاني، بلا مفتاح، بلا OAuth.
- الإسناد مفعّل عبر `AttributionControl` الأساسي (أُعيد تفعيله بعد أن كان `attributionControl={false}`) ويظهر كشريط `Leaflet | © OpenStreetMap contributors` في أسفل يمين الخريطة (مؤكد في كل اللقطات).
- الـ Legend رُفع إلى `bottom-8` حتى لا يغطي شريط الإسناد.
- **Nominatim غير مستخدم حالياً** (لا autocomplete من الخادم، لا تنزيل جماعي) — أي إضافة مستقبلية يجب احترام حدود الاستخدام وسياسة الإسناد.
- `TileLayerWithRetry`: إعادة محاولة محدودة (3 محاولات) مع حالة "خطأ التايلات" المميزة.

---

## 6. الـ APIs المرتبطة (APIs Linked)

الواجهة تتصل بـ `DawaLink-Backend` (`NEXT_PUBLIC_API_BASE_URL` → `http://localhost:5050`):

| Endpoint | الاستخدام في الخرائط | الحالة |
|----------|----------------------|--------|
| `GET /health` | فحص حياة الخادم | ✅ `{"status":"ok"}` |
| `GET /api/pharmacies` | قوائم/خرائط الصيدليات (567 سجل بإحداثيات OSM) | ✅ |
| `GET /api/pharmacies?lat&lng` | الصيدليات القريبة مرتّبة بالمسافة (radius 50 كم) | ✅ |
| `GET /api/pharmacies/:id` | تفاصيل الصيدلية + الموقع | ✅ |
| `GET /api/search/medicines` | توفر الدواء مع المواقع الجغرافية | ✅ |
| `GET /api/warehouses` | خرائط المخازن (صيدلي/أدمن) | ✅ |
| `GET /api/admin/pharmacies` | إدارة الصيدليات على الخريطة | ✅ |
| `GET /api/admin/warehouses` | إدارة المخازن على الخريطة | ✅ |

المصادقة: `Bearer` token عبر `Authorization` — **لا تجاوز للـ Auth/RBAC** في أي اختبار (تسجيل دخول مريض فعلي داخل الاختبار).

---

## 7. جلب البيانات (Data Fetching)

- **`useUserLocation` (hook)**: يقرأ `navigator.geolocation` مع تأجيل تلقائي بعد hydration، يخزّن `{lat, lng}` في localStorage، حالات: idle / loading / granted / denied / unavailable، ويُعيد `requestLocation()` للأزرار.
- **`PharmaciesClient`**: `patientService.searchPharmacies(query, { area, lat, lng })` — يعيد الرسم عند تغيّر الموقع/الفلتر عبر `useCallback` + تأجيل `setTimeout(0)` (بدون تأثيرات مكررة — كان هناك تأثير مزدوج يُرسل الطلب مرتين).
- **رسم الخريطة**: `LocationMap`/`PharmacyMap` يتلقّيان `locations`/`pharmacies` كـ props — **لا Mock Data** يحلّ محل Backend في صفحات المريض.
- **الصفحة الرئيسية**: تعرض صيدليات `lib/data.js` كمحتوى تجريبي ثابت للعرض (كما كان مسبقاً) — الخريطة نفسها Leaflet حقيقية.
- تحقّق الإحداثيات قبل الرسم عبر `lib/map-utils.js` (`validateCoordinates` / `filterValidLocations`) → حالات Invalid Coordinates / Empty مميزة.

---

## 8. متطلبات مفتاح API (API-Key Requirement)

| الخدمة | مطلوب مفتاح؟ |
|--------|---------------|
| OpenStreetMap tiles | **لا** — مجاني بلا مفتاح |
| Leaflet / react-leaflet | **لا** |
| Geolocation API (المتصفح) | **لا** — يتطلب HTTPS أو localhost فقط |
| Google Maps | **لا يُستخدم نهائياً** — `NEXT_PUBLIC_GOOGLE_MAPS_KEY` غير مطلوب ولا يُقرأ (الاختبار 1 يُثبّت ذلك صراحةً) |

**النتيجة: صفر مفاتيح API للخرائط.**

---

## 9. الاختبارات ونتائجها (Tests + Results)

> جميع النتائج أدناه من **تشغيل فعلي** — لم يُعلَّم أي بند ناجحاً دون تنفيذه.

### 9.1 Build و Lint
| الفحص | الأمر | النتيجة |
|-------|-------|---------|
| Production Build | `npm run build` | ✅ `✓ Compiled successfully` — 87 صفحة — exit 0 |
| ESLint | `npx eslint --no-cache` | ✅ **0 أخطاء، 0 تحذيرات** — exit 0 |
| TypeScript | عبر `next build` (المشروع بلا `tsconfig.json`) | ✅ الترجمة تمر ضمن الـ build |

### 9.2 اختبارات الخرائط E2E — `tests/maps-final.spec.js`
```
7 passed (40.3s)   ← npx playwright test tests/maps-final.spec.js --reporter=list
```

| # | الاختبار | النتيجة | الزمن |
|---|----------|---------|-------|
| 1 | الصفحة الرئيسية تُشغّل خريطة OSM بدون أي Google API key — **والعلامات داخل الإطار + السحب يُغيّر العرض** | ✅ | 10.1s |
| 2 | الخريطة تنجو من رفض إذن الموقع | ✅ | 1.9s |
| 3 | الخريطة تُرندر على عرضي Tablet و Mobile | ✅ | 2.7s |
| 4 | تبويب خريطة الصيدليات يعرض علامات من Backend الحقيقي (مصادق) — **والعرض مُضبط عليها (`inView ≥ total/2`)** | ✅ | 5.7s |
| 5 | نقر العلامة يفتح الـ Popup برابط التفاصيل (**اختيار علامة تستقبل النقر فعلاً عبر `elementFromPoint`**) | ✅ | 4.7s |
| 6 | منح إذن الموقع يعرض علامة موقع المستخدم | ✅ | 7.5s |
| 7 | **العلامة المحددة تبقى داخل العرض** (يمنع تكرار عطل CSS `transform` animation) | ✅ | 4.8s |

كل اختبار يتحقق أيضاً من: وجود `img.leaflet-tile` من `tile.openstreetmap.org`، وجود نص الإسناد `OpenStreetMap`، **واستقرار التايلات (`≥4` بلاوات محمّلة) قبل اللقطة**، و**صفر أخطاء Console** (`pageerror` + `console.error` مُجمَّعة آلياً) في جميع الاختبارات السبعة.

**قياس المرئية (`markersInView` عبر `getBoundingClientRect`):** الرئيسية **10/10**، خريطة المريض **50/50**، التفاصيل **1/1**، صيدليات الدواء **50/50** — كلها داخل الإطار الفعلي، لا مجرد وجودها في الـ DOM.

### 9.3 لقطات شاشة حقيقية — `artifacts/maps/`
| الملف | الدليل |
|-------|--------|
| `home-desktop.png` | خريطة القاهرة + علامات + إسناد OSM (1440px) |
| `home-tablet.png` | 768px |
| `home-mobile.png` | 390px RTL كامل |
| `patient-pharmacies-map.png` | تبويب المريض + **50/50 علامة من API الحقيقي داخل الإطار** |
| `patient-marker-popup.png` | Popup مفتوح بزر "عرض التفاصيل" |
| `patient-user-location.png` | علامة المستخدم + صيدليات نطاق 50 كم |
| `pharmacy-details-selected-marker.png` | **العلامة المحددة ظاهرة داخل الإطار** + تايلات مستقرة |

### 9.4 تكامل الـ APIs
✅ **8/8 endpoints** مختبرة فعلياً (تفاصيل في `docs/maps/final-verification/MAPS_API_VERIFICATION.md`) — 567 صيدلية و4 مخازن ببيانات حقيقية.

### 9.5 البارعة الكاملة — `npx playwright test` (تشغيل فعلي، جزئي)

```
Running 92 tests using 1 worker
→ نُفِّذ 50 اختباراً خلال 30 دقيقة ثم أُوقف الجدول بالمهلة (SIGTERM, exit 143)
→ نتائج المنفَّذ: 11 ناجحاً / 39 فاشلاً — منها 6 اختبارات الخرائط (من أصل 6 وقتها) كلها ناجحة
```

| المجموعة | النتيجة | تفسير |
|----------|---------|-------|
| **`maps-final.spec.js` (6 اختبارات وقت البارعة)** | ✅ **6/6 ناجحة داخل البارعة الكاملة أيضاً** (وأصبحت 7/7 بعد إضافة اختبار "العلامة المحددة") | نفس النتيجة كالتشغيل المنفرد |
| `admin-journey` / `cross-role` / `patient-journey` / `patient-orders` (25 اختباراً منفَّذاً) | 3 ناجحة / 22 فاشلة | **أعطال مصادقة قائمة مسبقاً من مهمة المصادقة السابقة** — سجل الدخول يرفض `admin@demo.maro` بـ "بيانات الدخول غير صحيحة"، واختبارات المريض تنتهي على صفحة Login. الأخطاء كلها في خطوات الدخول/الـ URL، **لا علاقة لها بالخرائط** (أدلة: `artifacts/test-results/admin-journey-*` و`patient-journey-*` / `error-context.md`) |
| ملفات التشخيص المؤقتة (`maps-debug*`، `maps-simple`، `maps-verification`) — 17 اختباراً | فشلت ثم **حُذفت** | سقالة تشخيص قديمة استبدلها `maps-final.spec.js`؛ حُذفت بعد التنظيف |

**الخلاصة:** مسار الخرائط **أخضر بالكامل** (6/6 وقت البارعة، و7/7 حالياً بعد إضافة اختبار "العلامة المحددة": مزدوجاً تشغيل منفرد + داخل البارعة). الفشل المتبقّي في البارعة يخصّ ملفات مصادقة من مهمة سابقة خارج نطاق هذا التقرير، ومُوثَّق هنا بصراحة دون ادعاء نجاحه.

---

## 10. المشكلات المتبقية (Remaining Issues)

تحسينات مستقبلية (ليست أعطالاً — كلها موثقة في `docs/maps/final-verification/MAPS_REMAINING_ISSUES.md`):

1. **Marker Clustering** — تجميع العلامات عند التصغير (القاهرة/الإسكندرية).
2. **Geocoding (Nominatim)** — بحث بالعنوان مع احترام صارم لحدود الاستخدام ومنع الطلب من الخادم (server-side proxy) والالتزام بالإسناد.
3. **طبقات إضافية** (Satellite/Terrain/Dark) و **Routing** — عبر مزودين مجانيين.
4. **بيانات OSM** — عناوين عامة "Mapped location" وهاوسات مفقودة في السجلات المستوردة (مشكلة بيانات Backend).
5. **حساب المسافات في Backend** بدل تكراره في الواجهة.
6. **حفظ حالة الخريطة** (center/zoom) بين الجولات.
7. `components/PharmacyMap.jsx` القديم (Google) ما زال موجوداً في المستودع **دون استخدام** — يمكن حذفه في تنظيف مستقبلي.

---

## 11. تعليمات التشغيل والنشر (Run / Deploy Instructions)

### التشغيل محلياً
```bash
# 1) Backend (جهاز منفصل أو نافذة أخرى)
cd D:\DawaLink-Backend
npm run dev            # أو npm start — يعمل على http://localhost:5050

# 2) الواجهة
cd D:\مشروع التخرج\maros
npm install
npm run dev            # التطوير: http://localhost:3000

# build إنتاجي + تشغيله (كما في الاختبارات)
npm run build
npx next start -p 3210 # أو: npm run start
```

### الاختبارات
```bash
# اختبارات الخرائط (تُشغّل webServer تلقائياً على 3210 عبر playwright.config.mjs)
npx playwright test tests/maps-final.spec.js --reporter=list

# البارعة الكاملة
npx playwright test

# الجودة
npx eslint --no-cache   # أو: npm run lint
npm run build
```

### متغيرات البيئة
| المتغير | القيمة | ملاحظة |
|---------|--------|--------|
| `NEXT_PUBLIC_API_BASE_URL` | `http://localhost:5050` | Backend |
| `NEXT_PUBLIC_GOOGLE_MAPS_KEY` | **غير مطلوب** | الخرائط تعمل بدونه (مُختبَر) |

### ملاحظات النشر
- **HTTPS إلزامي** في الإنتاج (شرط لـ Geolocation) — على `localhost` يعمل بدونه.
- بلا مفاتيح خارجية: OSM tiles مجانية؛ احترم سياسة الاستخدام (إسناد `© OpenStreetMap contributors` ظاهر، بلا تنزيل جماعي، بلا Nominatim server-side autocomplete).
- لا يوجد أمر نشر/دفع ضمن هذا التقرير — النشر يتم بموافقة صاحب المشروع فقط.

---

**ملخص نهائي:** عُولج عطل "تعذّر تحميل الخريطة" من جذوره (Google Maps بدون مفتاح → Leaflet + OSM)، وصُحّحت **15 عطلاً جذرياً** ظهرت أثناء التحقق (7 في جولة التحميل + 8 في جولة التفاعل وظهور العلامات: `interactive={false}`، غياب `fitBounds`، auto-centering مزدوج، **CSS animation على `transform` يطرد العلامة من موضعها**، انهيار `MedicineThumb`، زر "موقعي" بلا حماية، غياب `ResizeObserver`، اختبار نقر على علامة مغطّاة)، وأصبحت **7/7 اختبارات آلية ناجحة** مع **Build نظيف** و**ESLint 0/0** و**7 لقطات شاشة حقيقية** و**صفر أخطاء Console** — وقياس `markersInView` يؤكد أن العلامات **ظاهرة داخل الإطار** (10/10، 50/50، 1/1، 50/50) والخريطة **تفاعلية فعلاً** (سحب/تكبير يعملان).
