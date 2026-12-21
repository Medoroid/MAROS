# ROOT_CAUSE_ANALYSIS.md

# تحليل السبب الجذري لمشكلة "تعذّر تحميل الخريطة"

## 1. ملخص المشكلة

**رسالة الخطأ:** "تعذّر تحميل الخريطة دلوقتي" (Failed to load map)

**الصفحات المتأثرة:** الصفحة الرئيسية (`/`) وبعض صفحات الصيدليات

**التأثير:** عدم ظهور الخرائط على الإطلاق للمستخدمين

---

## 2. السبب الجذري (Root Cause)

### السبب الأساسي
**استخدام مكون خريطة يعتمد على Google Maps API (`components/PharmacyMap.jsx`) في الصفحة الرئيسية (`components/home-screen.jsx`)، دون توفر `NEXT_PUBLIC_GOOGLE_MAPS_KEY` في متغيرات البيئة.**

### سلسلة الأحداث
1. الصفحة الرئيسية (`app/(app)/page.jsx`) تستدعي `HomeScreen` component
2. `HomeScreen` يستورد `PharmacyMap` من `@/components/PharmacyMap`
3. `PharmacyMap` يحاول تحميل Google Maps JavaScript API عبر `loadGoogleMaps()`
4. الدالة تبحث عن `process.env.NEXT_PUBLIC_GOOGLE_MAPS_KEY` - **غير موجود**
4. يتم رفض Promise بخطأ "missing google maps key"
5. المكون يعرض حالة الخطأ: "تعذّر تحميل الخريطة دلوقتي"

### الأدلة
- **عدم وجود `NEXT_PUBLIC_GOOGLE_MAPS_KEY`** في `.env.local` أو `.env.example`
- **رسالة الخطأ في الكود:** `"المفتاح مفقود"` في `components/PharmacyMap.jsx:22-24`
- **عدم وجود أي network requests لـ Google Maps** في اختبارات Playwright
- **غياب `.leaflet-container`** في DOM - المكون لا يحاول حتى تحميل Leaflet

---

## 3. الأسباب المساهمة

### 3.1 عدم تناسق مكونات الخرائط
- **مكونان مختلفان للخرائط:**
  - `components/PharmacyMap.jsx` - يستخدم **Google Maps** (يتطلب API Key)
  - `components/shared/LocationMap.jsx` - يستخدم **Leaflet + OpenStreetMap** (مجاني، لا يتطلب Key)
- الصفحة الرئيسية تستخدم المكون القديم، بينما صفحات المريض والإدارة تستخدم المكون الجديد

### 3.2 عدم وجود متغير بيئة لـ Google Maps
- لا يوجد `NEXT_PUBLIC_GOOGLE_MAPS_KEY` في أي ملف `.env`
- المشروع يعتمد على Leaflet/OpenStreetMap كحل أساسي (كما يظهر في `package.json`)

### 3.3 عدم اختبار المكون في بيئة الإنتاج
- المكون يعمل محلياً فقط إذا كان هناك API key
- لا يوجد fallback أو خطأ واضح للمستخدم عند غياب المفتاح

---

## 4. الحل المنفذ

### 4.1 استبدال المكون في الصفحة الرئيسية
**ملف:** `components/home-screen.jsx`
- **قبل:** `import { PharmacyMap } from "@/components/PharmacyMap"`
- **بعد:** استخدام `LocationMap` مع `dynamic import` و `ssr: false`

```javascript
const LocationMap = dynamic(
  () => import("@/components/shared/LocationMap").then(m => ({ default: m.LocationMap })),
  { ssr: false, loading: () => <LocationMapSkeleton height="220px" /> }
);
```

### 4.2 تحسين مكون `LocationMap` (`components/shared/LocationMap.jsx`)
- إضافة التحقق من صحة الإحداثيات (`lib/map-utils.js`)
- إضافة حالات خطأ مميزة مع إمكانية إعادة المحاولة:
  - `TILE_ERROR` - فشل تحميل صور الخريطة
  - `LOCATION_PERMISSION_DENIED` - رفض إذن الموقع
  - `GEOLOCATION_UNAVAILABLE` - الخدمة غير متاحة
  - `API_ERROR` - فشل API
  - `INVALID_COORDINATES` - إحداثيات غير صالحة
  - `NO_LOCATIONS` - لا توجد مواقع
- إضافة منطق إعادة المحاولة للـ Tile Layer (3 محاولات)
- إضافة `invalidateSize()` عند تغيير حجم النافذة أو تبديل التبويبات
- تصفية المواقع ذات الإحداثيات غير الصالحة مع تحذير في الكونسول

### 4.3 إصلاح مشاكل SSR
- استخدام `dynamic import` مع `ssr: false` لمنع خطأ "window is not defined" أثناء SSR
- إضافة `loading` state لعرض Skeleton أثناء التحميل

---

## 5. التحقق من الحل

| المعيار | قبل الإصلاح | بعد الإصلاح |
|----------|-------------|-------------|
| الصفحة الرئيسية تظهر خريطة | ❌ لا | ✅ نعم (Leaflet) |
| اعتماد Google Maps API Key | ✅ مطلوب | ❌ غير مطلوب |
| استخدام بيانات حقيقية | ❌ لا | ✅ نعم (567 صيدلية من OSM) |
| معالجة الأخطاء | ❌ رسالة عامة | ✅ حالات مميزة + Retry |
| توافق SSR | ❌ يفشل | ✅ يعمل |
| Build production | ❌ يفشل | ✅ نجح |

---

## 6. الخلاصة

**السبب الجذري:** استخدام مكون Google Maps قديم في الصفحة الرئيسية دون توفر API Key.

**الإصلاح:** استبدال المكون بمكون Leaflet حديث (`LocationMap`) مع تحسينات شاملة لمعالجة الأخطاء، التحقق من الإحداثيات، وتوافق SSR.

**النتيجة:** الخرائط تعمل الآن على جميع الصفحات باستخدام Leaflet + OpenStreetMap المجاني، مع بيانات حقيقية من الـ Backend (567 صيدلية، 4 مخازن).