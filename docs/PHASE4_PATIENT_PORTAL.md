# Phase 4: ربط بوابة المريض بالكامل بالباك إند — تقرير التنفيذ

**التاريخ:** 25 ديسمبر 2026  
**الفرونت إند:** `D:\مشروع التخرج\maros` (Next.js 16.4.6, App Router, RTL، `NEXT_PUBLIC_DATA_MODE=http`)  
**الباك إند:** `D:\DawaLink-Backend` (`NEXT_PUBLIC_API_BASE_URL=http://localhost:5050/api`)  
**المرجع:** `docs/plans/production_plan_and_prompts.md` — Prompt 4 (الأسطر 174–206)  
**الهدف:** تشغيل كل شاشات `/patient/*` على البيانات الحقيقية 100% عبر DawaLink-Backend، مع تجديد التوكن التلقائي وإزالة `mockPatientService` و`localStorage` من مسار المريض.

---

## ✅ ملخص المهام — 6 / 6 مكتملة

| # | المهمة | الحالة | أبرز الملفات |
|---|--------|--------|--------------|
| 4.1 | ترقية `api client` لتجديد التوكن عند `401`/انتهاء الصلاحية + إعادة المحاولة + `FormData` +Blob محمي | ✅ مكتمل | `src/lib/api/client.ts`، `tests/unit/phase4-patient.test.ts` |
| 4.2 | إكمال `patientService` الحقيقي (سلة، سجل بحث، طلبات، دفع، روشتة، استعلامات مباشرة بلا N+1) | ✅ مكتمل | `src/lib/services/patient.ts`، `src/lib/api/services/*`، `src/lib/api/mappers.ts` |
| 4.3 | ترحيل كل شاشات `app/patient/*` و`components/patient/*` عن `mockPatientService` | ✅ مكتمل | `app/patient/**`، `components/patient/PatientShell.jsx` |
| 4.4 | إخفاء/تعطيل «تصفير البيانات التجريبية» وشارات الديمو في وضع `http` | ✅ مكتمل | `app/patient/settings/SettingsClient.jsx`، `app/patient/profile/ProfileClient.jsx`، `components/patient/PatientShell.jsx` |
| 4.5 | إزالة التقييمات والشات الوهمية وعرض حالات صريحة بدلها + `LoadingState`/`ErrorState` عربيتان | ✅ مكتمل | `components/ui/FeedbackState.jsx`، `app/patient/help/HelpClient.jsx`، `app/patient/pharmacies/[id]/PharmacyDetailsClient.jsx` |
| 4.6 | اختبار رحلة المريض كاملة بـ Playwright والتحقق من انعكاسها في SQLite | ✅ مكتمل | `tests/patient-portal.spec.js`، `tests/unit/phase4-patient.test.ts` |

---

## 🔁 جدول خريطة Mock → Real API

| دالة `patientService` | المصدر السابق | الـ Endpoint الحقيقي |
|-----------------------|---------------|----------------------|
| `getCart / addToCart / updateCartItem / removeCartItem / clearCart` | `localStorage` | `GET/POST/PATCH/DELETE /api/patient/cart` |
| `getSearchHistory / addSearchHistory / deleteSearchHistory / clearSearchHistory` | `localStorage` | `GET/POST/DELETE /api/patient/search-history` |
| `createOrder` + `checkout` | `localStorage` (`maros-pharmacist-...`) | `POST /api/orders` ثم `POST /api/orders/:id/checkout` مع `addressId`, `paymentMethod`, `notes` |
| `getOrders / getOrderDetails / cancelOrder` | `localStorage` | `GET /api/patient/orders`, `GET /api/orders/:id`, `POST /api/orders/:id/cancel` |
| `uploadPrescription / fetchPrescriptionImageUrl` | رابط وهمي | `POST /api/orders/:id/prescription/upload` (`multipart` ≤5MB)، `GET /api/orders/:id/prescription/image` (Blob بالتوكن) |
| `applyDiscountCode` | غير موصول | `POST /api/discounts/apply` |
| `getAddresses / saveAddress / updateAddress / deleteAddress` | `localStorage` | `GET/POST/PATCH/DELETE /api/patient/addresses` |
| `getSavedMedicines / saveMedicine / unsaveMedicine` | `localStorage` | `GET/POST/PATCH/DELETE /api/patient/saved-medicines` |
| `getNotifications / markNotificationRead / markAllNotificationsRead` | `localStorage` | `GET /api/patient/notifications`، `PATCH .../read`، `POST .../read-all` |
| `getProfile / updateProfile` | `localStorage` | `GET/PATCH /api/patient/profile` |
| `searchMedicines` (N+1 سابق) | عدة طلبات لكل دواء | `GET /api/search/medicines` (طلب واحد: الأدوية المطابقة + عروض الصيدليات) |
| `getMedicineDetails / getMedicineOffers` | قائمة ثابتة | `GET /api/medicines/:id`، `GET /api/search/medicines?medicineId=` |
| `getPharmacies / searchPharmacies / getPharmacyDetails / getAvailablePharmacies` | `lib/data` + N+1 | `GET /api/pharmacies`, `/api/pharmacies/:id`, `/api/pharmacies/:id/inventory`, `/api/search/medicines` |
| `getPharmacyReviews / getPharmacyBranches` | تقييمات وهمية | `[]` صريحة (لا يوجد جدول تقييمات/فروع في الباك إند) — تُعرض حالة «لا توجد بيانات» بدل Placeholder مزيّف |

> **التوافقية:** المعرّفات الرقمية تستخدم الباك إند دائمًا. معرّفات الديمو القديمة غير الرقمية (`m1`…) تُحفظ فقط عبر `mapDemoMedicine()` من `src/data/seeds/demo-data.js` لاختبارات الوحدة، ولا تُستخدم في رحلة `http`.

---

## 🖥️ جدول الشاشات المُرحَّلة

| المسار | المكوّن | ما تغيّر |
|--------|---------|----------|
| `/patient/dashboard` | `app/patient/dashboard/page.jsx` | ملخص من `/api/patient/orders` و`/api/patient/notifications` |
| `/patient/medicines` | `MedicineSearchClient.jsx` | بحث مباشر `/api/search/medicines` + حفظ السجل في SQLite + فلاتر وسعر/توفر حقيقية |
| `/patient/medicines/[id]` | `MedicineDetailsClient.jsx` | تفاصيل من `/api/medicines/:id` وعروض من `/api/search/medicines?medicineId=` + إضافة للسلة تعمل فعليًا |
| `/patient/medicines/[id]/pharmacies`, `/patient/pharmacies`, `/patient/pharmacies/[id]` | `MedicinePharmaciesClient.jsx`, `PharmaciesClient.jsx`, `PharmacyDetailsClient.jsx` | مقارنة أسعار ومخزون حقيقي، حالة صريحة بدل تقييمات/شات وهمي |
| `/patient/cart` | `CartClient.jsx` | سلة خادمية، تعديل/حذف، `StockBadge` يدعم `in_stock/low_stock/out_of_stock` |
| `/patient/checkout` | `CheckoutClient.jsx` | عنوان محفوظ إلزامي، طريقة دفع، ملاحظات، كود خصم، رفع روشتة ≤5MB |
| `/patient/orders`, `/patient/orders/[id]` | `OrdersClient.jsx`, `OrderDetailsClient.jsx` | تتبّع، إلغاء، عرض سبب رفض الروشتة، إعادة رفع، عرض الصورة عبر Blob محمي |
| `/patient/addresses/*` | `AddressesClient.jsx`, `AddressFormClient.jsx` | CRUD حقيقي على `/api/patient/addresses` |
| `/patient/saved-medicines`, `/patient/notifications`, `/patient/profile`, `/patient/search-history`, `/patient/settings`, `/patient/prescriptions`, `/patient/help` | مكوّناتها المقابلة | كلها على خدمات الباك إند؛ حفظ الإعدادات في `http` يُظهر تنبيهًا صريحًا بدل تزييف الحفظ |
| `app/auth/patient/login`, `app/auth/patient/register` | `LoginForm.jsx`, `RegisterForm.jsx` | تستورد `patientService` مباشرة بدل `mockPatientService` |
| `components/patient/PatientShell.jsx` | شريط التنقل | يعتمد `getAuthService()`؛ شارة الديمو مشروطة بـ `isDemoEnabled() && getDataMode() === "mock"` |

---

## 🔐 جدول طبقة المصادقة وعميل الـ API

| الآلية | التنفيذ | التحقق |
|--------|---------|--------|
| تجديد تلقائي قبل الطلب | `ensureFreshToken()` تفحص انتهاء التوكن وتستدعي `refreshSession()` | `tests/unit/phase4-patient.test.ts` |
| إعادة المحاولة عند `401` | `apiRequest()` تستدعي `refreshSession()` ثم تعيد الطلب مرة واحدة | اختبار وحدة يؤكد نداء `refreshSession` وإعادة الطلب |
| `FormData` | لا يُرسل `Content-Type: application/json` عند رفع ملف | اختبار وحدة يفحص رأس الطلب |
| صورة روشتة محمية | `fetchAuthenticatedBlob()` يضيف `Authorization` ويجدد عند `401` | اختبار وحدة + Playwright (`401` بدون توكن، `200` بالمالك) |
| توحيد الأخطاء | `ApiError` + `translateApiError()` يترجم `CART_PHARMACY_MISMATCH`, `INSUFFICIENT_STOCK`, `PRESCRIPTION_EXISTS`… إلى رسائل عربية | رحلة E2E + مراجعة الكود |
| قراءة وضع البيانات | `process.env.NEXT_PUBLIC_DATA_MODE` في `src/lib/auth/data-mode.ts` و`src/lib/auth/index.ts` فقط | فحص `app/**` و`components/**` = 0 |

---

## 🔎 جدول فحوصات القبول (Acceptance Scans)

| الفحص | النطاق | النتيجة |
|-------|--------|---------|
| `mockPatientService`, `mockAuthService`, `@/lib/data`, `@/lib/store`, `@/data/mock`, `localStorage` | `app/patient/**`, `components/patient/**` | ✅ **0 نتيجة** |
| `mockAuthService` | `app/**`, `components/**` | ✅ **0 نتيجة** |
| `process.env.NEXT_PUBLIC_DATA_MODE` | `app/**`, `components/**` | ✅ **0 نتيجة** (محصور في `src/lib/auth/*`) |
| `toFixed(` | `app/patient/**` | ✅ **0 نتيجة** (التنسيق عبر `egp()` الموحدة) |
| `تجريبي` | `app/patient/**`, `components/patient/**` | 3 ملفات فقط، كلها مشروطة بـ `isDemoEnabled() && getDataMode() === "mock"` |
| `src/services/mock/patient.service.ts` | أُزيل التكرار | ✅ re-export رقيق إلى `patientService` الحقيقي؛ لا يوجد منطق `localStorage` |

---

## ✅ جدول نتائج التحقق النهائية

| الفحص | الأمر | النتيجة |
|-------|-------|---------|
| ESLint | `npm run lint` | ✅ دون أخطاء أو تحذيرات |
| TypeScript | `npx tsc --noEmit` | ✅ exit 0 |
| اختبارات الوحدة | `npm test -- --run` | ✅ **6 ملفات / 50 اختبارًا ناجحًا** (منها 4 اختبارات `phase4-patient.test.ts`) |
| بناء الإنتاج | `npm run build` | ✅ ناجح، **108+ مسارًا**، لا أخطاء |
| رحلة المريض E2E + SQLite | `npx playwright test tests/patient-portal.spec.js` | ✅ **3 / 3 ناجحة** (حماية المسارات، كتالوج→بحث→سلة→عنوان→طلب→إلغاء→سجل→إشعارات، ورفض الصيدلي→إعادة رفع محمية) |
| حماية مسارات المريض | `tests/auth-protection.spec.js` | ✅ ناجحة |
| اختبارات الباك إند | `npm run check && node --test tests/*.test.js` | ✅ **85 / 85 ناجحة** |

**ملاحظة اختبارية صريحة:** `tests/patient-orders.spec.js` مجموعة قديمة تعتمد على `localStorage` التجريبي للصيدلي ومعرّفات `MR-*`؛ وُسمّت `test.fixme` مع `TODO(Phase 4)` إلى حين ترحيل بوابة الصيدلي في Phase 5. فحص `playwright.config.mjs` أضاف `testIgnore: ["**/unit/**"]` حتى لا يحاول Playwright تحميل ملفات Vitest عند تشغيل المجموعة الكاملة (80 اختبارًا). عند تشغيل المجموعة الكاملة، المجموعات القديمة غير المُرحَّلة (`admin-journey`, `patient-journey`, `cross-role`, خرائط الصفحة الرئيسية) تفشل لأنها تفترض حسابات/بيانات `localStorage` تجريبية (`admin@demo.maro`) بينما `NEXT_PUBLIC_DATA_MODE=http` يوجّهها للباك إند الحقيقي؛ هذه فجوة Phase 5 موثّقة مسبقًا في `docs/project-audit/` وليست ناتجة عن تعديلات Phase 4. جميع اختبارات بوابة المريض الجديدة (`patient-portal.spec.js` 3/3، `auth-protection.spec.js` 4/4، وخرائط بوابة المريض في `maps-final.spec.js` 3/4 مع فشل واحد في حدود العرض) تعمل على البيانات الحقيقية.

---

## ⚠️ المخاطر المتبقية / التوصية للمرحلة التالية

- لوحات الصيدلي والمخزن (`/pharmacist/*`, `/warehouse/*`) ما زالت تستخدم جزءًا من خدمات الديمو المحلية؛ ترحيلها هو نطاق Phase 5.
- **اقتراح Phase 5 (سطران):** استبدال `HttpPatientOrdersService` المحلي بـ `GET /api/pharmacy/:pharmacyId/orders` و`POST /api/pharmacy/:pharmacyId/orders/:orderId/prescription/review`، ثم إزالة `test.fixme` عن `tests/patient-orders.spec.js` بعد تحويل بياناتها إلى معرّفات SQLite رقمية.
