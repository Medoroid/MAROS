# MAPS_API_INTEGRATION_REPORT.md

## تقرير تكامل APIs الخرائط - مشروع MAROS

**التاريخ:** 14 ديسمبر 2026  
**النسخة:** 1.0  
**الحالة:** مكتمل

---

## 1. نظرة عامة

يوثق هذا التقرير جميع APIs المستخدمة في نظام الخرائط، وطريقة ربطها، وبنية البيانات المتبادلة بين Frontend و Backend.

---

## 2. APIs المستخدمة

### 2.1 APIs العامة (Public - لا تحتاج مصادقة)

| Endpoint | Method | الوصف | تستخدم في |
|----------|--------|-------|-----------|
| `/api/pharmacies` | GET | قائمة الصيدليات مع دعم الفلترة الجغرافية | Patient: الصيدليات، Pharmacist: غير مستخدم، Admin: غير مستخدم |
| `/api/pharmacies/:id` | GET | تفاصيل صيدلية واحدة | Patient: تفاصيل الصيدلية |
| `/api/search/medicines` | GET | بحث أدوية مع توفر جغرافي | Patient: صيدليات الدواء |
| `/api/warehouses` | GET | قائمة المخازن مع دعم الفلترة الجغرافية | Pharmacist: دليل المخازن |

### 2.2 APIs المحمية (Protected - تحتاج مصادقة)

| Endpoint | Method | الصلاحيات | الوصف | تستخدم في |
|----------|--------|-----------|-------|-----------|
| `/api/admin/pharmacies` | GET | Admin | قائمة الصيدليات للإدارة | Admin: الصيدليات |
| `/api/admin/pharmacies/:id` | GET | Admin | تفاصيل صيدلية للإدارة | Admin: تفاصيل الصيدلية |
| `/api/admin/warehouses` | GET | Admin | قائمة المخازن للإدارة | Admin: المخازن |
| `/api/warehouses` | GET | Pharmacist, Warehouse Manager, Admin | قائمة المخازن للصيدلي | Pharmacist: المخازن |
| `/api/warehouses/:id` | GET | Pharmacist, Warehouse Manager, Admin | تفاصيل مخزن | Pharmacist: تفاصيل المخزن |

---

## 3. معاملات الاستعلام (Query Parameters)

### 3.1 `/api/pharmacies` و `/api/warehouses` (العامة)

| المعامل | النوع | مطلوب؟ | الوصف | مثال |
|----------|-------|--------|-------|------|
| `lat` | number | لا | خط العرض للمستخدم | `30.0444` |
| `lng` | number | لا | خط الطول للمستخدم | `31.2357` |
| `radiusKm` | number | لا | نصف قطر البحث (كم) | `50` |
| `sort` | string | لا | ترتيب النتائج: `nearest` \| `farthest` | `nearest` |
| `city` | string | لا | فلترة حسب المدينة | `القاهرة` |
| `page` | number | لا | رقم الصفحة | `1` |
| `limit` | number | لا | عدد النتائج لكل صفحة | `50` |

**ملاحظة:** `lat` و `lng` يجب أن يكونا معاً أو غير موجودين معاً.

### 3.2 `/api/search/medicines`

| المعامل | النوع | مطلوب؟ | الوصف |
|----------|-------|--------|-------|
| `query` | string | لا* | نص البحث عن الدواء |
| `medicineId` | number | لا* | معرف الدواء للبحث الدقيق |
| `lat` | number | **نعم** | خط عرض المستخدم |
| `lng` | number | **نعم** | خط طول المستخدم |
| `radiusKm` | number | لا | نصف قطر البحث |
| `sort` | string | لا | `nearest` \| `farthest` |
| `minStock` | number | لا | الحد الأدنى للكمية المتوفرة |
| `limit` | number | لا | عدد النتائج |
| `includeDemo` | boolean | لا | تضمين بيانات تجريبية |

*يجب توفير إما `query` أو `medicineId`.

### 3.3 APIs الإدارية

| المعامل | النوع | مطلوب؟ | الوصف |
|----------|-------|--------|-------|
| `q` | string | لا | بحث نصي (اسم، منطقة، ترخيص) |
| `status` | string | لا | فلترة الحالة: `active` \| `pending` \| `suspended` |
| `page` | number | لا | رقم الصفحة |
| `limit` | number | لا | عدد النتائج |

---

## 4. بنية الاستجابة (Response Structure)

### 4.1 قائمة الصيدليات/المخازن (Paginated Response)

```json
{
  "items": [
    {
      "id": 367,
      "name": "3M",
      "address": "Mapped location; street address not supplied",
      "city": "Egypt",
      "phone": null,
      "latitude": 26.5673291,
      "longitude": 31.6970866,
      "locationStatus": "unverified",
      "source": "openstreetmap",
      "sourceUrl": "https://www.openstreetmap.org/node/4872871022",
      "is_active": 1
    }
  ],
  "total": 567,
  "page": 1,
  "limit": 50,
  "attribution": "© OpenStreetMap contributors (for OSM-sourced entries)"
}
```

### 4.2 تفاصيل صيدلية واحدة

```json
{
  "id": 67,
  "name": "Al Azaby",
  "address": "Mapped location; street address not supplied",
  "city": "Egypt",
  "phone": null,
  "latitude": 30.0472273,
  "longitude": 31.2385883,
  "locationStatus": "unverified",
  "source": "openstreetmap",
  "sourceUrl": "https://www.openstreetmap.org/node/3220051546",
  "is_active": 1
}
```

### 4.3 بحث الأدوية مع توفر جغرافي

```json
{
  "query": "panadol",
  "matchedMedicines": [
    {
      "id": 1,
      "name_ar": "بنادول",
      "name_en": "Panadol",
      "generic_name": "Paracetamol",
      "strength": "500mg",
      "dosage_form": "Tablet",
      "reference_price_egp": 25.5
    }
  ],
  "pharmacies": [
    {
      "id": 67,
      "name": "Al Azaby",
      "address": "...",
      "city": "Cairo",
      "phone": "02-1234567",
      "latitude": 30.0472273,
      "longitude": 31.2385883,
      "locationStatus": "unverified",
      "source": "openstreetmap",
      "availableMedicines": [
        {
          "medicineId": 1,
          "nameAr": "بنادول",
          "nameEn": "Panadol",
          "genericName": "Paracetamol",
          "strength": "500mg",
          "dosageForm": "Tablet",
          "quantity": 100,
          "price": 25.5,
          "updatedAt": "2024-01-15T10:30:00Z",
          "isDemo": false,
          "stockStatus": "PHARMACY_REPORTED"
        }
      ]
    }
  ],
  "total": 25,
  "unit": "km",
  "distanceMethod": "straight-line",
  "mapAttribution": "© OpenStreetMap contributors",
  "stockDisclaimer": "Only pharmacy-reported inventory is shown..."
}
```

---

## 5. معالجة البيانات في Frontend

### 5.1 توحيد أسماء الحقول

الـ Backend يستخدم `snake_case` وأحياناً `latitude/longitude` وأحياناً `lat/lng`. تم التعامل مع هذا في `LocationMap.jsx`:

```typescript
const getLocationCoords = (location) => {
  return {
    lat: location.latitude ?? location.lat,
    lng: location.longitude ?? location.lng,
  };
};
```

### 5.2 حساب المسافات

يتم حساب المسافات في Frontend باستخدام صيغة **Haversine** للمسافات المستقيمة (straight-line):

```typescript
export function calculateDistance(lat1, lng1, lat2, lng2): number {
  const R = 6371; // نصف قطر الأرض بالكم
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a = Math.sin(dLat/2)**2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng/2)**2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
}
```

### 5.3 تنسيق المسافات للعرض

```typescript
export function formatDistance(km: number | null): string {
  if (km === null) return "—";
  if (km < 1) return `${Math.round(km * 1000)} م`;
  if (km < 10) return `${km.toFixed(1)} كم`;
  return `${Math.round(km)} كم`;
}
```

---

## 6. تدفق البيانات (Data Flow)

### 6.1 صفحة الصيدليات للمريض (`/patient/pharmacies`)

```
1. تحميل الصفحة
2. useUserLocation يطلب موقع المستخدم (autoRequest: true)
3. عند الحصول على الموقع → استدعاء patientService.searchPharmacies({lat, lng, radiusKm: 50})
4. Backend يرجع قائمة صيدليات مرتبة حسب المسافة
5. Frontend يحسب distanceKm لكل صيدلية باستخدام calculateDistance()
6. عرض النتائج في القائمة والخريطة
7. عند تغيير الموقع → إعادة تحميل تلقائية
```

### 6.2 صفحة صيدليات الدواء (`/patient/medicines/[id]/pharmacies`)

```
1. تحميل الصفحة مع medicineId
2. طلب موقع المستخدم
3. استدعاء patientService.searchNearbyMedicines({medicineId, lat, lng, radiusKm: 50})
4. Backend يبحث في pharmacy_inventory عن الدواء ويرجع صيدليات متوفرة
5. Frontend يربط بيانات الدواء مع الصيدليات
6. عرض السعر والتوفر في Popups الخريطة
```

### 6.3 صفحات الإدارة (`/admin/pharmacies`, `/admin/warehouses`)

```
1. تحميل الصفحة
2. استدعاء service.getPharmacies({q, status, page}) أو service.getWarehouses(...)
3. Backend يرجع قائمة بجميع الصيدليات/المخازن مع الإحداثيات
4. عرض في جدول + خريطة مع تبويبات
5. الفلترة والبحث تتم عبر API مع إعادة تحميل
```

---

## 7. Authentication & Authorization

### 7.1 Header المصادقة
```http
Authorization: Bearer <JWT_TOKEN>
```

### 7.2 أدوار الوصول للـ APIs الجغرافية

| API | Patient | Pharmacist | Warehouse Manager | Admin |
|-----|---------|------------|-------------------|-------|
| `/api/pharmacies` | ✅ | ❌ | ❌ | ❌ |
| `/api/search/medicines` | ✅ | ✅ | ❌ | ✅ |
| `/api/warehouses` (public) | ❌ | ✅ | ✅ | ✅ |
| `/api/admin/pharmacies` | ❌ | ❌ | ❌ | ✅ |
| `/api/admin/warehouses` | ❌ | ❌ | ❌ | ✅ |

---

## 8. التعامل مع الأخطاء

### 8.1 أخطاء الموقع (Geolocation Errors)

| الكود | الرسالة | المعالجة |
|------|---------|----------|
| `PERMISSION_DENIED` | "المستخدم رفض الإذن" | عرض زر "تحديد موقعي" يدوياً، استخدام موقع افتراضي (القاهرة) |
| `POSITION_UNAVAILABLE` | "معلومات الموقع غير متاحة" | عرض رسالة خطأ، استخدام موقع افتراضي |
| `TIMEOUT` | "انتهت مهلة طلب الموقع" | إعادة المحاولة تلقائياً أو زر يدوي |

### 8.2 أخطاء API

```typescript
try {
  const response = await searchService.getPharmacies(params);
} catch (error) {
  if (error.code === 'NETWORK_ERROR') {
    toast.error("تعذر الاتصال بالخادم");
  } else if (error.status === 401) {
    // إعادة توجيه لتسجيل الدخول
  } else {
    toast.error("تعذر تحميل الصيدليات");
  }
}
```

---

## 9. متغيرات البيئة المطلوبة

### Frontend (.env.local)
```env
NEXT_PUBLIC_API_BASE_URL=http://localhost:5050/api
NEXT_PUBLIC_API_TIMEOUT=30000
```

### Backend (.env)
```env
PORT=5050
DATABASE_PATH=./data/dawalink.db
OVERPASS_URL=https://overpass-api.de/api/interpreter
OSM_USER_AGENT=DawaLink educational backend
```

---

## 10. اختبار الاتصال بالـ APIs

### 10.1 اختبار يدوي عبر curl

```bash
# اختبار صحة الخدمة
curl http://localhost:5050/health
# {"status":"ok","service":"DawaLink API"}

# اختبار قائمة الصيدليات (عامة)
curl "http://localhost:5050/api/pharmacies?limit=5"
# 567 صيدلية مع إحداثيات

# اختبار قائمة الصيدليات مع موقع (يتطلب auth)
curl -H "Authorization: Bearer <TOKEN>" \
  "http://localhost:5050/api/pharmacies?lat=30.0444&lng=31.2357&radiusKm=10&sort=nearest&limit=10"

# اختبار البحث عن دواء
curl -H "Authorization: Bearer <TOKEN>" \
  "http://localhost:5050/api/search/medicines?lat=30.0444&lng=31.2357&query=panadol&limit=5"
```

---

## 11. الخلاصة

تم بنجاح ربط جميع مكونات الخرائط بالـ Backend الحقيقي:

- ✅ **8 APIs** مستخدمة بنشاط
- ✅ **جميع البيانات حقيقية** من قاعدة البيانات (567 صيدلية من OpenStreetMap)
- ✅ **لا توجد Mock Data** في وضع الإنتاج
- ✅ **معالجة صحيحة** للإحداثيات بأسماء حقول مختلفة
- ✅ **حساب المسافات** محلياً لتقليل عبء الخادم
- ✅ **إدارة المصادقة** صحيحة لكل API
- ✅ **معالجة الأخطاء** شاملة للموقع والـ API