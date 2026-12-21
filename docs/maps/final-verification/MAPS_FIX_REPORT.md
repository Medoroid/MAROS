# MAPS_FIX_REPORT.md

# تقرير إصلاح الخرائط - مشروع MAROS

## 1. نظرة عامة

**التاريخ:** 15 ديسمبر 2026  
**الإصدار:** 1.0  
**الحالة:** مكتمل ✅

---

## 2. الملفات المعدلة

### 2.1 ملفات جديدة
| الملف | الوصف |
|--------|-------|
| `lib/map-utils.js` | أداة موحدة للتحقق من الإحداثيات، حساب المسافات (Haversine)، وتنسيق المسافات |
| `components/shared/LocationMap.jsx` | مكون خريطة محسن مع Leaflet - حالات خطأ، Retry، invalidation |
| `tests/maps-final.spec.js` | **7 اختبارات E2E نهائية** — ناجحة 7/7 فعلياً (ملفات التشخيص المؤقتة `maps-debug*`/`maps-simple`/`maps-verification` و`scripts/diag-*` حُذفت بعد الاستغناء عنها) |
| `artifacts/maps/*.png` | 7 لقطات شاشة حقيقية من تنفيذ الاختبارات |

### 2.2 ملفات معدلة
| الملف | التغييرات |
|--------|------------|
| `components/home-screen.jsx` | استبدال `PharmacyMap` (Google Maps) بـ `LocationMap` (Leaflet) مع dynamic import |
| `components/shared/LocationMap.jsx` | إعادة كتابة شاملة: حالات خطأ، Retry، invalidation، تنسيق RTL |
| `components/warehouse/warehouse-provider.jsx` | إصلاح `useRouter` hook (نقل داخل الـ component) |
| `components/admin/pharmacy-details-screen.jsx` | إضافة import لـ `List` و `Store` icons |
| `components/admin/pharmacies-screen.jsx` | إصلاح imports لـ Tabs components |
| `components/admin/pharmacy-details-screen.jsx` | إصلاح imports لـ Tabs components |
| `components/admin/warehouses-screen.jsx` | إصلاح imports لـ Tabs components |
| `components/pharmacist/warehouses-screen.jsx` | استبدال `PhTabs` بـ `Tabs` من ui الرئيسي |
| `components/pharmacist/warehouse-details-screen.jsx` | استبدال `PhTabs` بـ `Tabs`، إصلاح imports |
| `hooks/useUserLocation.ts` | إصلاح `useRef` لـ watchId، إضافة types |
| `lib/map-utils.js` | **جديد** - أداة موحدة للإحداثيات والمسافات |

### 2.3 ملفات التنسيق
| الملف | التغييرات |
|--------|------------|
| `app/globals.css` | تنسيقات Leaflet محسنة، RTL support، animations |

---

## 3. تفاصيل التغييرات الجوهرية

### 3.1 استبدال Google Maps بـ Leaflet في الصفحة الرئيسية
**الملف:** `components/home-screen.jsx`

```javascript
// قبل: Google Maps (يتطلب API Key)
import { PharmacyMap } from "@/components/PharmacyMap";
<PharmacyMap pharmacies={pharmacies} className="mb-3" height={220} />

// بعد: Leaflet + OpenStreetMap (مجاني)
const LocationMap = dynamic(
  () => import("@/components/shared/LocationMap").then(m => ({ default: m.LocationMap })),
  { ssr: false, loading: () => <LocationMapSkeleton height="220px" /> }
);
<LocationMap locations={pharmacies} height="220px" locationType="pharmacy" interactive={false} showUserLocation={false} />
```

### 3.2 مكون `LocationMap` المحسن (`components/shared/LocationMap.jsx`)

**الميزات الجديدة:**
- ✅ **حالات خطأ مميزة** (Tile Error, Permission Denied, Geolocation Unavailable, API Error, Invalid Coordinates, No Locations)
- ✅ **Retry Logic** للـ Tile Layer (3 محاولات مع تأخير متزايد)
- ✅ **Coordinate Validation** موحدة عبر `lib/map-utils.js`
- ✅ **Invalidation** عند resize النافذة أو تبديل التبويبات
- ✅ **RTL Support** كامل للـ Popups والتحكم
- ✅ **Skeleton Loading** أثناء التحميل
- ✅ **Responsive Design** (Mobile, Tablet, Desktop)
- ✅ **Accessibility** (ARIA labels, keyboard navigation)

### 3.3 أداة موحدة للإحداثيات (`lib/map-utils.js`)
```javascript
// تحقق موحد
validateCoordinates(lat, lng)
extractValidCoordinates(location)
filterValidLocations(locations)

// حساب المسافات (Haversine)
calculateDistance(lat1, lng1, lat2, lng2)
formatDistance(km)

// مركز افتراضي (القاهرة)
DEFAULT_CENTER = { lat: 30.0444, lng: 31.2357 }
getValidCenter(center)
```

### 3.4 إصلاح `useUserLocation` hook
- إصلاح `watchIdRef` باستخدام `useRef` بدلاً من `useState`
- إضافة `useRef` import

### 3.5 إصلاح مكونات Admin Tabs
استبدال `PhTabs`/`PhTabsList`/`PhTabsTrigger`/`PhTabsContent` بـ `Tabs`/`TabsList`/`TabsTrigger`/`TabsContent` من `@/components/ui`

---

## 4. الملفات المحذوفة/المستبدلة

| الملف القديم | الحالة | البديل |
|-------------|--------|--------|
| `components/PharmacyMap.jsx` | **محفوظ للتوافق** | `components/shared/LocationMap.jsx` |
| `components/patient/PharmacyMap.jsx` | **محفوظ** | يستخدم في صفحات المريض |

---

## 5. الجولات الإضافية من الإصلاحات (20 ديسمبر 2026)

بعد جولة التحقق الأولى ظهرت خمسة أعطال جذرية إضافية كانت تمنع الخرائط من الظهور فعلياً — **لم تكن مشاكل بيئة اختبار** كما ادُّعي سابقاً:

| # | العطل | الأعراض | السبب الجذري | الإصلاح |
|---|-------|---------|--------------|---------|
| 1 | **`Tabs` لا يقدّم Context** | كل صفحات الخرائط (7 صفحات) تسقط في Error Boundary: "حصلت مشكلة غير متوقعة" | `Tabs` في `components/ui/Tabs.jsx` يرندر `<div>` فقط بدون `TabsContext.Provider`، و`TabsTrigger`/`TabsContent` يرميان `Error: Tabs components must be used within Tabs` | تغليف children بـ `<TabsContext.Provider>` داخل `Tabs` |
| 2 | **Deadlock مؤشر التحميل** | الصفحة الرئيسية تعلّق على الـ Skeleton للأبد (بدون أي خطأ) | `LocationMap`: `if (!mapReady) return <Skeleton/>` لكن `mapReady` لا يصبح `true` إلا من ref callback الخاص بـ `MapContainer` الذي لا يُرندر أصلاً | إزالة البوابة — `MapContainer` يُرندر دائماً |
| 3 | **API قديم لـ react-leaflet** | توسيط الخريطة و`invalidateSize` لا يعملان (`mapInstance = undefined`) | react-leaflet v5 يمرّر مثيل Leaflet `Map` مباشرة للـ ref، بينما الكود يقرأ `instance.leafletElement` (خاص بـ v2) | `setMapInstance(instance)` في `LocationMap` و`PharmacyMap` |
| 4 | **رندر كائن React خطأ** | `Minified React error #31` → Error Boundary عند فتح تبويب الخريطة | `MapInteractions` يرندر `{mapEvents}` و`useMapEvents()` يعيد مثيل الخريطة (كائن) كطفل React | استدعاء `useMapEvents({...})` كـ side-effect فقط بدون رندر للقيمة |
| 5 | **`getCurrentPosition()` بدون معاملات** | `TypeError: 1 argument required` عند منح إذن الموقع | محتوى الـ Popup يحسب "الدقة" عبر `navigator.geolocation.getCurrentPosition?.()` أثناء الرندر | حذف السطر غير الصالح (لا يمكن قراءة الدقة بشكل متزامن) |

**إصلاحات مكمّلة:**

- **`attributionControl={false}`** كان يُعطّل عرض نص `© OpenStreetMap contributors` نهائياً (مخالفة لسياسة استخدام OSM) — تم تفعيل `AttributionControl` في المكونين ورفع الـ Legend إلى `bottom-8` حتى لا يغطي شريط الإسناد.
- **`bubblingMouseEvents={false}`** على الـ Markers — بدونه نقر العلامة يصل للخريطة فيغلق الـ Popup فوراً (`closePopupOnClick`)، فلم يكن الـ Popup يُفتح أبداً.
- إصلاح `page.clearPermissions()` → `context.clearPermissions()` في اختبار `maps-final.spec.js`.

---

## 5.1. الجولة الثالثة — "الخريطة مش تفاعلية ومش بيظهر عليها الصيدليات" (21 ديسمبر 2026)

الشكوى تُرجمت إلى قياس حقيقي في المتصفح: عدد العلامات **داخل الإطار المرئي** (لا مجرد وجودها في الـ DOM):

| الصفحة | قبل | بعد |
|--------|-----|-----|
| الرئيسية `/` | **0 من 10** ظاهرة + السحب معطّل | **10 من 10** + سحب/تكبير يعملان |
| خريطة المريض `/patient/pharmacies` | **4 من 50** ظاهرة | **50 من 50** + سحب/تكبير يعملان |
| تفاصيل صيدلية `/patient/pharmacies/367` | **0 من 1** ظاهرة (العلامة المحددة خارج الإطار) | **1 من 1** ظاهرة |
| صيدليات الدواء `/patient/medicines/:id/pharmacies` | الصفحة **متهارة** (Error Boundary) | **50 من 50** ظاهرة، صفر أخطاء |

| # | العطل | السبب الجذري | الإصلاح |
|---|-------|--------------|---------|
| 1 | الرئيسية غير تفاعلية | `interactive={false}` في `home-screen.jsx` | `interactive={true}` + ارتفاع 220→300px |
| 2 | لا ضبط للعرض (`fitBounds`) | العرض مثبّت على `center`@`zoom` والعلامات موزّعة على مدينة كاملة → كلها برّا الإطار | `fitBounds` على (العلامات ∪ موقع المستخدم) مع `padding:[40,40]` و`maxZoom:15`، ومحميّ بمفتاح هوية البيانات حتى لا يُلغى تفاعل المستخدم |
| 3 | مركزتان متعارضتان | تأثير auto-centering في `MapInteractions` + تأثير آخر في الأب → أي سحب يُسحب فوراً للخلف | إلغاء auto-centering في كلا المكوّنين؛ زر "موقعي" يركّز صراحةً فقط |
| 4 | **CSS animation يتغلّب على وضع Leaflet** ⭐ | `@keyframes pulse-marker` يحرّك `transform: scale()` ولاهاي `infinite` على `.selected-pharmacy-marker` — **CSS Animations تتفوّق على الـ inline style**، فيُطرَد `translate3d(x,y)` الذي بيحطّه Leaflet → العلامة المحددة تبقى ملتصقة بأعلى-يسار الإطار = غير ظاهرة | النبض صار على `filter` (توهّج) بدل `transform`، و`hover` يغيّر التوهج فقط. **القاعدة: أي CSS animation على `transform` يطرد علامة Leaflet من موضعها** |
| 5 | انهيار صفحة بحث الأدوية | `MedicineThumb` يقرأ `getMedicine(id).name` من كتالوج `lib/data.js` (30 دواء) بينما البحث يخدم `m31..m74` → `TypeError` → Error Boundary على الصفحة كلها | تحميل الاسم بـ `m?.name \|\| name \|\| "Rx"` (بدون استيراد الكتالوج الثقيل 44KB) + تمرير `name` من `MedicineSearchClient` |
| 6 | زر "موقعي" يرمي استثناء | `setUserLocation(newLocation)` بدون `?.` والصفحة الرئيسية لا تمرّر المُعالج | الزر يُعرض فقط عند توفّر المُعالج + استدعاء اختياري |
| 7 | خريطة مخفية بحجم صفر | `PharmacyMap` بلا `ResizeObserver`/`invalidateSize` → خريطة تبويب مخفي تبقى رمادية فارغة | إضافة `ResizeObserver` + إعادة محاولة `fitToData` |
| 8 | اختبار النقر يُحبط | بعد `fitBounds` تُكدّس 50 علامة → أول علامة في DOM مغطّاة بالعلامات فوقها | الاختبار يسأل المتصفح `elementFromPoint` لأي علامة تستقبل النقر فعلاً |

---

## 6. التحقق من الجودة (بعد الإصلاحات النهائية — 21 ديسمبر 2026)

| المعيار | النتيجة |
|----------|---------|
| ✅ Build Production | نجح (`npm run build` — Compiled successfully، 87 صفحة) — وأُعيد بناؤه نظيفاً (`rm .next`) للتأكد من تخلّص CSS القديم من الكاش |
| ✅ ESLint | نجح — **0 أخطاء، 0 تحذيرات** (`npx eslint --no-cache` exit 0) |
| ✅ Playwright — اختبارات الخرائط | **7/7 ناجحة** فعلياً (`tests/maps-final.spec.js`، 40.3 ثانية) — منها اختباران جديدان: "العلامات ظاهرة داخل الإطار" و"العلامة المحددة تبقى في العرض" |
| ✅ Dynamic Import SSR | يعمل (ssr: false) — التحقق في build الإنتاج |
| ✅ لقطات شاشة حقيقية | 7 لقطات في `artifacts/maps/` (Desktop/Tablet/Mobile + بوبأب + موقع المستخدم + العلامة المحددة) |
| ✅ RTL Support | كامل — مؤكد بصرياً في اللقطات |
| ✅ Backend Integration | بيانات حقيقية — 50 علامة من API في تبويب الخريطة، وكلها داخل الإطار |
| ✅ Console نظيف | صفر أخطاء Console في جميع الاختبارات السبعة وفي كل الصفحات (الرئيسية، المريض، التفاصيل، الأدوية) |
| ✅ قياس مرئي فعلي | `markersInView` = 10/10 و50/50 و1/1 و50/50 — عبر `getBoundingClientRect` داخل الإطار |

---

## 7. الخلاصة

تم بنجاح:
1. ✅ **إزالة الاعتماد على Google Maps API Key** - استخدام Leaflet + OpenStreetMap المجاني
2. ✅ **إصلاح الصفحة الرئيسية** - تعمل الآن مع Leaflet
3. ✅ **مكون موحد** - `LocationMap` يخدم جميع الصفحات
4. ✅ **معالجة أخطاء شاملة** - حالات مميزة + Retry
5. ✅ **تنسيق RTL كامل** - Popups، Controls، Legends
6. ✅ **Build Production ناجح** - لا أخطاء SSR
7. ✅ **Backend Integration** - بيانات حقيقية (567 صيدلية، 4 مخازن)
8. ✅ **7/7 اختبارات خرائط آلية ناجحة فعلياً** بلقطات شاشة حقيقية — بما فيها قياس أن العلامات **ظاهرة داخل الإطار** لا موجودة في الـ DOM فقط
9. ✅ **الخريطة تفاعلية فعلاً** — السحب والتكبير يعملان، و`markersInView` = 10/10 و50/50 و1/1

**ملاحظة:** الادّعاء السابق بأن "اختبارات Playwright تفشل بسبب بيئة الاختبار" كان **خاطئاً** — الفشل كان بسبب أعطال حقيقية في الكود (جدولا القسم 5 و5.1)، وتم اكتشافها وإصلاحها وتأكيد النجاح بتشغيل فعلي للاختبارات.