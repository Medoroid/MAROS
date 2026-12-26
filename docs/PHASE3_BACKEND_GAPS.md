# Phase 3: سد ثغرات الباك إند الأساسية — تقرير التنفيذ

**التاريخ:** 25 ديسمبر 2026  
**الباك إند:** `D:\DawaLink-Backend` (Express + SQLite + Zod، `1.1.0`)  
**الفرونت إند المرتبط:** `D:\مشروع التخرج\maros` (`NEXT_PUBLIC_DATA_MODE=http`)  
**المرجع:** `docs/plans/production_plan_and_prompts.md` — Prompt 3 (الأسطر 142–170)  
**الهدف:** إكمال دورة طلبات المرضى، أوامر الشراء والشحنات، رفع الروشتات، سجل البحث، ونظام البريد للإنتاج دون كسر أي API قائم.

---

## ✅ ملخص المهام — 6 / 6 مكتملة

| # | المهمة (Prompt 3) | الحالة | أبرز الملفات |
|---|-------------------|--------|--------------|
| 3.1 | تنظيف Schema وحذف التعريف المكرر `order_items` + ترحيلات additive | ✅ مكتمل | `src/db/index.js` |
| 3.2 | دورة طلبات المرضى (أعمدة، عنوان/دفع/ملاحظات، مراجعة الروشتة، `reason`، رفع حقيقي ومسار محمي) | ✅ مكتمل | `src/routes/orders.js` |
| 3.3 | أوامر الشراء والمخزون (خصم عروض المخزن، `submitImmediately`، تحرير الحجز، تسليم الشحنة، تأكيد الاستلام) | ✅ مكتمل | `src/routes/orders.js` |
| 3.4 | endpoints سجل البحث `/api/patient/search-history` | ✅ مكتمل | `src/routes/orders.js`، `src/db/index.js` |
| 3.5 | نظام بريد SMTP + `data/outbox` تطويري فقط + حجب `DEV_RESET_LINK` في الإنتاج | ✅ مكتمل | `src/utils/mailer.js`، `src/routes/auth.js`، `.env.example` |
| 3.6 | تحديث OpenAPI واختبارات جديدة تغطي كل المسارات | ✅ مكتمل | `src/docs/openapi.yaml`، `tests/phase3.test.js` |

**إضافات توافقية مع خطة الربط:** `POST /api/discounts/apply`، `/api/patient/orders`، `/api/patient/prescriptions`، وإثراء استجابة `/api/patient/cart` و`/api/search/medicines` و`/api/medicines/suggest` و`/api/pharmacies/:id/inventory` بحقول `requiresPrescription` وبيانات الصيدلية والدواء.

---

## 🗄️ جدول تغييرات قاعدة البيانات (additive فقط)

| الجدول | التغيير | الغرض |
|--------|---------|--------|
| `order_items` | حذف التعريف المكرر؛ الإبقاء على تعريف واحد | إزالة الازدواجية في `src/db/index.js` |
| `orders` | `address_id`, `delivery_address_snapshot`, `payment_method`, `delivery_fee`, `notes`, `requires_prescription`, `rx_uploaded`, `rx_image_url`, `rx_file_key`, `rx_mime_type`, `prescription_status`, `prescription_rejection_reason`, `rejection_reason`, `discount_code`, `discount_egp`, `status_history` | دورة الطلب الكاملة بما فيها الروشتة والخصم والرفض |
| `search_history` | جدول جديد + `idx_search_history_user(user_id, created_at DESC)` + قيد `(user_id, query)` | سجل بحث مملوك للمريض، إزالة التكرار، حدّ أعلى 50 سجلًا |
| `cart_items` | جدول + `idx_cart_items_user(user_id)`؛ يُفرَّغ ذريًا داخل معاملة الـ checkout | سلة خادمية مرتبطة بصيدلية واحدة؛ استهلاكها عند إتمام الطلب |
| `discount_codes` | جدول + `idx_discount_codes_active(is_active, code)` | تحقق الخادم من أكواد الخصم وتطبيقها عند الدفع |
| `warehouse_inventory` | `reserved_quantity` (مع `CHECK >= 0`) | حجز كميات أوامر الشراء وتحريرها عند الرفض أو التسليم |

---

## 🔌 جدول الـ Endpoints الجديدة والمُعدّلة

| الطريقة | المسار | الصلاحية | التعاقد / السلوك |
|---------|--------|----------|------------------|
| `POST/GET` | `/api/orders`, `/api/patient/orders` | `patient` | إنشاء طلب `draft` / عرض طلبات المريض مع `addressId`, `paymentMethod`, `notes`, `deliveryFee` |
| `POST` | `/api/orders/:id/checkout` | `patient` | انتقال `draft → placed`، حفظ لقطة العنوان، خصم المخزون + `stock_audit`، مسح `cart_items`، تطبيق الخصم، إشعار الصيدلية |
| `POST` | `/api/orders/:id/cancel` | `patient` | إلغاء `draft\|placed\|preparing` وإعادة المخزون مع `stock_audit` |
| `POST` | `/api/discounts/apply` | `patient` | تحقق من كود الخصم وحساب `discountAmount` على الخادم |
| `POST` | `/api/orders/:id/prescription/upload` (و`/api/patient/orders/:id/prescription/upload`، `/api/patient/prescriptions`) | `patient` | `multipart/form-data` عبر `multer.memoryStorage()`، ≤ 5MB، JPEG/PNG/WebP بالتحقق من البايتات، أو `imageUrl`/`dataUrl` توافقيًا؛ إعادة رفع مسموحة بعد الرفض فقط |
| `GET` | `/api/orders/:id/prescription/image` | مالك الطلب / صيدلي الصيدلية / `admin` | بث محمي بالتوكن `Cache-Control: private, no-store`؛ `401` بدون توكن، `404` لغير المالك |
| `POST` | `/api/pharmacy/:pharmacyId/orders/:orderId/prescription/review` | `pharmacist`, `admin` | `{ decision: 'approved'\|'rejected', reason? }`؛ السبب إلزامي عند الرفض |
| `PATCH` | `/api/pharmacy/:pharmacyId/orders/:orderId` | `pharmacist`, `admin` | يقبل `reason` عند رفض الطلب + سجل حالة |
| `GET/POST/DELETE` | `/api/patient/search-history` (و`/api/search-history`) | `patient` | تطبيع المسافات، إزالة التكرار `(user_id, query)`، أحدث 50 سجلًا، عزل كامل لكل مريض |
| `POST` | `/api/pharmacy/:pharmacyId/purchase-orders` | `pharmacist`, `admin` | حساب الخصم من `warehouse_offers` النشطة (`min_quantity`، التاريخ)، حجز الكمية، ودعم `submitImmediately: true` |
| `PATCH` | `/api/warehouse/:warehouseId/orders/:orderId/status` | `warehouse_manager`, `admin` | عند `accepted → rejected`: تحرير `reserved_quantity` وتسجيل `stock_audit` |
| `PATCH` | `/api/warehouse/:warehouseId/shipments/:shipmentId/status` | `warehouse_manager`, `admin` | عند `delivered`: خصم المحجوز من المخزن وإضافة الكميات إلى `pharmacy_inventory` مع `stock_audit` للطرفين |
| `POST` | `/api/pharmacy/:pharmacyId/shipments/:shipmentId/receive` | `pharmacist`, `admin` | تأكيد استلام الشحنة (idempotent) |

---

## 📧 جدول إعدادات البريد والأمان

| المتغير / القاعدة | السلوك |
|-------------------|--------|
| `SMTP_HOST`, `SMTP_PORT` (افتراضي 587، 465 يفعّل TLS)، `MAIL_FROM` | عند ضبطهما يُرسل البريد عبر `nodemailer` مع `SMTP_TIMEOUT_MS` |
| `SMTP_USER`, `SMTP_PASS` | يجب ضبطهما معًا؛ يُرفض إعداد أحدهما فقط |
| `data/outbox` (`MAIL_OUTBOX_DIR` اختياري) | بديل تطويري **فقط** عندما `NODE_ENV !== 'production'` |
| `NODE_ENV=production` بدون SMTP | `sendMail` يرفض الإرسال صراحةً بدل إسقاط الرسائل أو كتابة رموز إعادة التعيين على القرص؛ `forgot-password` يبقى `202` لمنع تعداد الحسابات |
| `DEV_RESET_LINK=true` | محصور بـ `NODE_ENV !== 'production'`؛ لا يُعاد أي رابط أو رمز في استجابة الإنتاج |
| القوالب | `password_reset`، `order_confirmation`، `email_verification` مع `escapeHtml` لكل القيم المُدرجة في HTML |

---

## 🧭 جدول مطابقة بنود الخطة الإضافية

| البند المذكور في ملحق الخطة | القرار | المبرر / البديل المعتمد |
|-----------------------------|--------|-------------------------|
| `/api/reservations/*` | لم يُنفَّذ كمسار مستقل | الحجز مُدار بالفعل داخل `warehouse_inventory.reserved_quantity` عبر أوامر الشراء والشحنات (`POST purchase-orders`، `PATCH .../status`) ويُختبر في `tests/phase3.test.js` |
| أسماء حالات شحنات `created/picked/in_transit/failed` | لم تُضف | نموذج الشحنات المعتمد يستخدم `preparing/ready/shipped/delivered/delayed/cancelled`؛ إضافة أسماء مكررة تُنشئ ازدواجية في آلة الحالة ولوحات الصيدلي والمخزن |
| `is_demo` في استجابة الكتالوج | محصور بالعروض فقط | بيانات الكتالوج الحقيقية (23,417 دواءً) لا تحمل `is_demo`؛ العروض التجريبية معزولة بحقل `pharmacy_inventory.is_demo` ولا تُعرض افتراضيًا |
| `/api/search/medicines` بإحداثيات | إلزامي `lat`/`lng` | يحسب المسافة/الترتيب الجغرافي بدقة؛ الفرونت يمرّر إحداثيات القاهرة افتراضيًا حتى يشارك المريض موقعه |

---

## ✅ جدول التحقق والنتائج

| الفحص | الأمر | النتيجة |
|-------|-------|---------|
| فحص بناء الجملة | `npm run check` | ✅ ناجح |
| جميع اختبارات الباك إند | `node --test tests/*.test.js` | ✅ **85 / 85 ناجحة، 0 فاشلة** (شاملة `tests/phase3.test.js` بـ 6 اختبارات) |
| توثيق OpenAPI | `src/docs/openapi.yaml` | ✅ **155 عملية** (بزيادة 23 عن 132 قبل Phase 3) |
| رحلة المريض الحقيقية + SQLite | `npx playwright test tests/patient-portal.spec.js` | ✅ **3 / 3 ناجحة** — تحقق من `search_history`, `cart_items`, `orders`, `order_items`, `stock_audit`, `notifications`, رفض الروشتة ورفعها المحمي |
| فحص الأمان | مراجعة `DEV_RESET_LINK` و`data/outbox` | ✅ `DEV_RESET_LINK` محصور بغير الإنتاج؛ الإنتاج يرفض البريد دون SMTP |

---

## ⚠️ ملاحظات تشغيلية

- **الإنتاج:** اضبط `SMTP_HOST` و`SMTP_PORT` و`MAIL_FROM` (و`SMTP_USER`/`SMTP_PASS` معًا إن لزم)، و`UPLOAD_DIR` لمجلد دائم قابل للنسخ الاحتياطي، و`PUBLIC_APP_URL` لروابط البريد.
- **ملفات الروشتات:** لا تُخدَم من مجلد عام؛ دائمًا عبر `GET /api/orders/:id/prescription/image` بالتوكن، مع حذف الملف القديم عند استبدال روشتة مرفوضة.
- **الخطوة التالية الاختيارية (Phase 5):** ربط بوابة الصيدلي بـ `POST /api/pharmacy/:pharmacyId/orders/:orderId/prescription/review` بدل حالة الروشتة التجريبية في `localStorage`.
