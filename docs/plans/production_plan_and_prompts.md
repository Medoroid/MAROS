# خطة التحويل الشاملة إلى الإنتاج النهائي (MARO Frontend ↔ DawaLink Backend)

> [!IMPORTANT]
> هذا المستند مبني على فحص فعلي ومباشر لملفات الفرونت إند (`d:\مشروع التخرج\maros`) والباك إند (`D:\DawaLink-Backend`).
> على الرغم من وجود تقرير سابق (`INTEGRATION_COMPLETION_REPORT.md`) يفيد باكتمال الربط، كشف الفحص العملي عن فجوات حرجة ما زالت تبقي أجزاءً كبيرة من النظام في وضع تجريبي (`Mock / localStorage`) أو به أخطاء ربط فعلية.

---

## 1. التشخيص الدقيق للنواقص الحالية

### أولاً: نواقص وأخطاء الفرونت إند (`d:\مشروع التخرج\maros`)
1. **ازدواجية واجهة المريض وبقاء الاعتماد على الـ Mock:**
   - مسارات `app/(app)/*` (`components/home-screen.jsx`, `search-screen.jsx`, `cart-screen.jsx`, `checkout-screen.jsx`, `orders-screen.jsx` إلخ) ما زالت تعتمد كلياً على `lib/data.js` و `lib/store.jsx` (`localStorage: maros-state-v1`).
   - مسارات `app/patient/*` (`dashboard`, `cart`, `checkout`, `orders`, `addresses`, `saved-medicines`, `notifications`, `prescriptions`, `profile`, `search-history`, `settings`, `medicines`) ما زالت تستورد `mockPatientService` من `@/services/mock/patient.service` — والذي يطابق الملف الوهمي `src/services/mock/patient.service.js` (977 سطر `localStorage`) وليس `src/services/mock/patient.service.ts`!
   - صفحة `app/patient/pharmacies/PharmaciesClient.jsx` تستورد `patientService` من `@/lib/services/patient` الذي يطابق `lib/services/patient.js` (وليس `src/lib/services/patient.ts`) وتستدعي `patientService.searchPharmacies()` غير الموجودة أصلاً فيه؛ كما أن `lib/services/patient.js` به خطأ `currency: "EGG"` بدلاً من `"EGP"`، ويعاني من N+1 requests في `getPharmacyDetails`، ويعيد `offers: []` في `getMedicineDetails`.
   - حتى داخل `src/lib/services/patient.ts`: دوال السلة (`getCart`, `addToCart`, `updateCartItem`, `removeCartItem`, `clearCart`) ما زالت تستخدم `localStorage` ودالة `getOfferDetails` تعيد `null` دائماً، رغم وجود `/api/patient/cart` جاهزة في الباك إند!
   - عدم وجود `tsconfig.json` واضحة وتعارض `jsconfig.json` (`"@/*": ["./*", "./src/*"]`) مما يسبب تداخل الملفات المكررة بين `lib/` و `src/lib/`.
2. **أعطال ربط Google OAuth في الفرونت إند:**
   - في `lib/auth/http-session.js`: دالة `googleOAuthBase()` ترجع `${apiBase()}/google` أي `/api/google/login`، بينما مسار الباك إند الحقيقي هو `/api/auth/google/login` (يسبب `404 Not Found`).
   - دالة `handleGoogleCallback()` تستدعي `fetch(/auth/me)` بدون `await` وتخزّن مستخدماً فارغ الاسم والبريد والصيدليات/المخازن.
   - صفحة `app/auth/google/link/page.jsx` تحاول قراءة كوكي `oauth_pending_link` عبر `document.cookie` بينما الباك إند يضبطها `httpOnly: true`، فتظل خانة الإيميل `readOnly` فارغة ولا تستدعي `POST /api/auth/google/link`.
3. **نواقص بوابة الصيدلي (`/pharmacist`):**
   - في `lib/pharmacist/services/http-pharmacist-service.js`:
     - السلة (`maros-pharmacist-cart-v1`) والبحث الأخير ما زالا في `localStorage`.
     - دالة `createPurchaseOrder` تستدعي `/warehouses/search` بدون معامل `query` المطلوب في الباك إند (`400 Validation Error`) فترمي خطأ `Offer not found` دائماً، كما لا ترسل `warehouseId` داخل كل عنصر، وتترك الطلب في حالة `draft` فلا يظهر في القائمة (`status <> 'draft'`).
   - ملف `lib/pharmacist/patient-orders/services/http-patient-orders-service.js` يستدعي مسارات غير موجودة في الباك إند (`/pharmacist/patient-orders/...`) وبدون `Authorization` header، بدلاً من `/api/pharmacy/:pharmacyId/orders`.
   - صفحات مذكورة في `ROUTE-MAP.md` غير موجودة تحت `app/pharmacist/(dashboard)/`: `inventory`, `suppliers`, `offers`, `shipments`, `returns`, `reports`.
4. **نواقص بوابة المخزن (`/warehouse`):**
   - `HttpWarehouseService` يحتوي على دوال `shipments`, `returns`, `customers`, `reports` لكن لا توجد صفحات UI لها تحت `app/warehouse/(dashboard)/`.
5. **نواقص بوابة الأدمن (`/admin`):**
   - في `lib/admin/http-admin-service.js`: دوال `getCategories`, `createCategory`, `updateCategory`, `toggleCategory`, `getOrders`, `getOrder`, `getActivity`, `exportActivityCsv`, `getNotifications`, `markNotificationAsRead`, `markAllNotificationsAsRead`, `getSettings`, `updateSettings` ما زالت Stubs تعيد مصفوفات فارغة أو ترمي أخطاء رغم وجود معظم هذه الـ endpoints في `D:\DawaLink-Backend\src\routes\admin.js` و `notifications.js`.
6. **ملفات ميتة وأمان الإنتاج:**
   - وجود `lib/server/*` (قاعدة SQLite داخل الفرونت إند غير مستخدمة) و `components/PharmacyMap.jsx` (بقايا Google Maps بعد التحول إلى Leaflet `LocationMap.jsx`).
   - غياب حماية المسارات من السيرفر (`middleware.js`)، والاعتماد على `localStorage` لتخزين التوكنات، وبقاء `NEXT_PUBLIC_ENABLE_DEV_TOOLS=true` وحسابات Demo ظاهرة على شاشات الدخول.

---

### ثانياً: نواقص وأخطاء الباك إند (`D:\DawaLink-Backend`)
1. **أخطاء Google OAuth (`src/routes/auth-google.js`):**
   - سطر 195 يستخدم متغيراً غير معرف `google_error` بدلاً من `googleError` (يسبب `ReferenceError` عند أي خطأ من جوجل).
   - سطر 31 يجمع `GOOGLE_CALLBACK_URL + '/callback'` مما يفرض صيغة غير موثقة في `.env.example` (كما يغيب توثيق `PUBLIC_APP_URL` و `GOOGLE_*` من `.env.example`).
   - مسار ربط الحساب (`oauth_pending_link` cookie `httpOnly` + `POST /api/auth/google/link` الذي يتوقع `googleCredential`) غير متوافق مع تدفق الـ Redirect في الفرونت إند.
2. **نواقص دورة الطلبات وسلاسل الإمداد (`src/routes/orders.js`):**
   - **طلبات المرضى (`orders`):** `POST /api/orders` يقبل `{ pharmacyId, items }` فقط؛ لا يحفظ عنوان التوصيل، ولا طريقة الدفع (`cash`/`card_on_delivery`)، ولا رسوم التوصيل، ولا الملاحظات. كما لا توجد endpoints لمراجعة الصيدلي للروشتة (قبول/رفض الروشتة مع السبب).
   - **رفع الروشتة:** `POST /api/orders/:id/prescription` يقبل فقط `imageUrl` كرابط `http(s)` بحد أقصى 2000 حرف، ولا يوجد Endpoint لرفع الملفات (`multipart/form-data`) أو تخزين الصور (بينما الفرونت إند يقرأ الصورة كـ Base64 Data URL).
   - **أوامر الشراء والشحنات (`purchase_orders` / `shipments`):**
     - `POST /api/pharmacy/:pharmacyId/purchase-orders` لا يحسب `total_egp` (يبقى `NULL`)، ويضع `discount = 0` دائماً دون تطبيق عروض المخزن (`warehouse_offers`).
     - عند رفض طلب مقبول مسبقاً (`status === 'rejected'`)، سطر 367 يحتوي تعليقاً فارغاً `// Release any reserved stock` ولا يحرر `reserved_quantity`!
     - عند تسليم الشحنة (`status === 'delivered'` سطر 468–470)، لا يتم خصم `reserved_quantity` من المخزن ولا زيادة رصيد `pharmacy_inventory` تلقائياً!
3. **نواقص الـ APIs والبنية الإنتاجية:**
   - لا توجد APIs لـ: سجل بحث المريض (`search-history`)، قائمة الروشتات المستقلة، تقييمات الصيدليات/الفروع (أو يُحذف ما يقابلها من UI)، وبوابة الإيميلات الفعلية (`forgot-password` يكتب ملفات JSON في `data/outbox/` ويعتمد على `DEV_RESET_LINK=true`).
   - لا يوجد دعم للتحديثات اللحظية (SSE / WebSocket / Polling منظم) لحالة الطلبات والإشعارات.
   - في `src/db/index.js` تكرار تعريف `CREATE TABLE IF NOT EXISTS order_items` (سطر 113 و 170)، وقاعدة SQLite ملف محلي (يحتاج خطة نسخ احتياطي صارمة أو ترقية لـ PostgreSQL عند النشر).
   - `.env` يحتوي `DEV_RESET_LINK=true` و `SEED_ADMIN_PASSWORD=CHANGE_ME_...`.

---

## 2. خارطة الطريق المتسلسلة (8 مراحل)

```mermaid
flowchart TD
    P1["المرحلة 1: توحيد البنية وتنظيف المكررات"] --> P2["المرحلة 2: إصلاح المصادقة و Google OAuth"]
    P2 --> P3["المرحلة 3: إغلاق نواقص الباك إند (الطلبات، المخزون، الملفات، الإيميل)"]
    P3 --> P4["المرحلة 4: ربط بوابة المريض بالكامل وإزالة Mock"]
    P4 --> P5["المرحلة 5: ربط بوابة الصيدلي بالكامل وإكمال الصفحات الناقصة"]
    P5 --> P6["المرحلة 6: إكمال واجهات المخزن والأدمن وربطها بالباك إند"]
    P6 --> P7["المرحلة 7: الخرائط، التحديث اللحظي، والأمان الإنتاجي"]
    P7 --> P8["المرحلة 8: الاختبارات الشاملة (API + E2E) وتجهيز النشر"]
```

> [!TIP]
> **طريقة الاستخدام:** انسخ كل Prompt بالترتيب التالي وأعطه للـ AI في جلسة جديدة (أو متتالية)، ولا تنتقل للـ Prompt التالي إلا بعد تنفيذ أوامر التحقق الخاصة بالـ Prompt الحالي ونجاحها.

---

## 3. مجموعة الـ Prompts الجاهزة للتنفيذ

---

### Prompt 1 — تنظيف المعمارية، توحيد مسارات الاستيراد، وإزالة الازدواجية في الفرونت إند
> **الهدف:** القضاء على التضارب بين `lib/` و `src/lib/` وبين `app/(app)/*` و `app/patient/*` وحذف الملفات الميتة قبل بدء الربط.

```text
أنت مهندس Frontend Senior تعمل على مشروع MARO في المسار: d:\مشروع التخرج\maros
اقرأ أولاً ملفات: jsconfig.json و package.json و ROUTE-MAP.md و next.config.mjs.

المطلوب تنفيذ خطة تنظيف وتوحيد معمارية الفرونت إند بدقة:
1. حل تعارض المسارات والازدواجية:
   - يوجد حالياً نسختان من خدمات المريض: `lib/services/patient.js` و `src/lib/services/patient.ts`، كما يوجد `src/services/mock/patient.service.js` و `src/services/mock/patient.service.ts`.
   - وحد مصدر خدمات المريض في طبقة واحدة واضحة (اعتمد `src/lib/services/patient.ts` أو حوّلها لملف واضح يدعم `NEXT_PUBLIC_DATA_MODE=http|mock`)، وأصلح أي أخطاء مثل `currency: "EGG"` إلى `"EGP"`.
   - تأكد أن `jsconfig.json` (أو أضف `tsconfig.json` إذا لزم لملفات `.ts`) لا يسبب استيراد ملفات `.js` الوهمية بالخطأ بدلاً من طبقة الـ HTTP الحقيقية.
2. تحديد المسار الرسمي لواجهة المريض:
   - يوجد حالياً واجهتان للمريض: `app/(app)/*` (المعتمدة على `lib/store.jsx` و `lib/data.js`) و `app/patient/*`.
   - اجعل `/` الصفحة الترحيبية أو صفحة المريض الرئيسية متصلة بالمسار الرسمي الموحد `/patient/*` (أو اربط `components/home-screen.jsx` ببيانات الباك إند الحقيقية وتوجيهات `/patient/*`) بحيث لا يكون هناك مساران منفصلان يتضاربان في السلة والطلبات.
3. إزالة الكود الميت غير المستخدم:
   - تحقق من عدم وجود أي استيراد لـ `lib/server/*` و `components/PharmacyMap.jsx` (النسخة القديمة لخرائط جوجل، لأن المشروع انتقل إلى `components/shared/LocationMap.jsx` بـ Leaflet) وقم بتنظيفها أو أرشفتها بعد التأكد من عدم كسر أي route.
4. لا تقم بتعطيل المميزات الموجودة في التصميم، وحافظ على اتجاه RTL ونظام التصميم `maros-theme.css`.

معايير القبول والتحقق:
- شغّل `npm run build` و `npm run lint` وتأكد من نجاح البناء بدون أخطاء استيراد.
- أرفق قائمة بالملفات المحذوفة والمعدّلة وسبب كل تغيير.
```

---

### Prompt 2 — إصلاح نظام المصادقة و Google OAuth (Frontend + Backend)
> **الهدف:** جعل تسجيل الدخول، التسجيل، تجديد التوكن، نسيان كلمة المرور، و Google OAuth + ربط الحساب تعمل 100% من النهاية للنهاية.

```text
أنت مهندس Full-Stack تعمل على مشروعين مرتبطين:
- Frontend: d:\مشروع التخرج\maros
- Backend: D:\DawaLink-Backend

افحص أولاً الملفات التالية قبل التعديل:
- D:\DawaLink-Backend\src\routes\auth.js
- D:\DawaLink-Backend\src\routes\auth-google.js
- D:\DawaLink-Backend\.env.example
- d:\مشروع التخرج\maros\lib\auth\http-session.js
- d:\مشروع التخرج\maros\app\auth\google\callback\page.jsx
- d:\مشروع التخرج\maros\app\auth\google\link\page.jsx
- d:\مشروع التخرج\maros\lib\auth\role-session.js

أصلح كل المشاكل التالية:
1. في الباك إند (`src/routes/auth-google.js`):
   - أصلح خطأ المتغير غير المعرّف `google_error` في سطر ~195 ليصبح `googleError`.
   - أصلح معالجة `GOOGLE_CALLBACK_URL` بحيث يعمل بشكل آمن وواضح سواء انتهى بـ `/callback` أم لا، ووثّق `GOOGLE_CLIENT_ID` و `GOOGLE_CLIENT_SECRET` و `GOOGLE_CALLBACK_URL` و `PUBLIC_APP_URL` في `.env.example`.
   - أصلح تدفق ربط الحساب (`oauth_pending_link`): وفّر endpoint آمن مثل `GET /api/auth/google/pending-link` يقرأ كوكي الـ `httpOnly` ويعيد البريد الإلكتروني والـ portal للواجهة، وأكمل `POST /api/auth/google/link-pending` (أو عدّل `/google/link`) ليتحقق من كلمة المرور ويربط الحساب المعلّق من الكوكي الـ `httpOnly` مباشرة دون الحاجة لإرسال `googleCredential` من المتصفح في تدفق الـ redirect، ثم يصدر التوكنات.
2. في الفرونت إند (`lib/auth/http-session.js` و `app/auth/google/*`):
   - أصلح `googleOAuthBase()` من `${apiBase()}/google` إلى `${apiBase()}/auth/google` ليطابق `/api/auth/google/login` في الباك إند.
   - اجعل `handleGoogleCallback()` دالة `async` تقوم بـ `await fetch('/auth/me')` قبل حفظ الجلسة وإطلاق حدث `maros-google-success` حتى تتوفر بيانات المستخدم الكاملة والصيدليات/المخازن فوراً.
   - أصلح `app/auth/google/link/page.jsx` ليقرأ حالة الربط المعلّقة من الباك إند (`/api/auth/google/pending-link`) ويدعم إرسال كلمة المرور لإتمام الربط واستلام التوكنات.
   - استبدل أي استخدام لـ `mockAuthService` في `app/patient/*` و `app/auth/patient/*` بـ `lib/auth/http-session.js` عندما يكون `NEXT_PUBLIC_DATA_MODE=http`.
   - في `.env.local` و شاشات الدخول، اجعل إظهار أزرار بيانات الـ Demo مشروطاً بمتغير بيئة واضح (`NEXT_PUBLIC_ENABLE_DEV_TOOLS=true`) ليختفي في الإنتاج.

معايير القبول والتحقق:
- شغّل اختبارات الباك إند `npm test` في `D:\DawaLink-Backend` (بما فيها `tests/auth.test.js` و `tests/google-oauth.test.js`) وأضف اختباراً لحالة `googleError` وتدفق ربط الحساب.
- تحقق من `npm run build` في الفرونت إند.
```

---

### Prompt 3 — سد ثغرات الباك إند الأساسية (الطلبات، سلاسل الإمداد، رفع الروشتات، والإيميل)
> **الهدف:** إكمال منطق الأعمال الناقص في الباك إند ليطابق متطلبات الإنتاج وكل شاشات الفرونت إند.

```text
أنت مهندس Backend Senior تعمل على: D:\DawaLink-Backend
افحص أولاً: src/db/index.js, src/routes/orders.js, src/routes/patient.js, src/routes/offers.js, src/routes/stock.js, src/utils/notify.js.

نفّذ التحسينات والإصلاحات التالية في الباك إند بدون كسر الـ APIs الحالية (تغييرات DB تضاف كـ additive migrations في `src/db/index.js`):
1. تنظيف الـ Schema:
   - احذف التعريف المكرر لجدول `order_items` في `src/db/index.js`.
2. إكمال دورة طلبات المرضى (`src/routes/orders.js`):
   - أضف أعمدة اختيارية/معيارية على جدول `orders`: `address_id`, `delivery_address_snapshot` (JSON), `payment_method` (`cash` | `card_on_delivery`), `delivery_fee`, `notes`, `prescription_status` (`pending` | `approved` | `rejected`), `prescription_rejection_reason`, `rejection_reason`.
   - عدّل `POST /api/orders` و `POST /api/orders/:id/checkout` لقبول وحفظ العنوان، طريقة الدفع، الملاحظات، ورسوم التوصيل وإرجاعها في `getOrder()`.
   - أضف endpoint لمراجعة الروشتة من الصيدلي: `POST /api/pharmacy/:pharmacyId/orders/:orderId/prescription/review` يقبل `{ decision: 'approved' | 'rejected', reason? }`، وأضف حقل `reason` عند رفض الطلب في `PATCH /api/pharmacy/:pharmacyId/orders/:orderId`.
   - ادعم رفع صورة الروشتة بشكل حقيقي: أضف endpoint لرفع الصور (مثل `POST /api/orders/:id/prescription/upload` باستخدام `multer` أو حفظ آمن مع فحص نوع الملف وحجمه <= 5MB وتقديمه عبر مسار محمي، أو دعم حفظ ملفات آمنة محلياً/S3-compatible) مع الإبقاء على دعم `imageUrl` أو مسار داخلي آمن بدلاً من فشل Data URLs.
3. إكمال دورة أوامر الشراء والمخزون بين الصيدلية والمخزن (`src/routes/orders.js`):
   - عند إنشاء أمر شراء `POST /api/pharmacy/:pharmacyId/purchase-orders`: احسب `discount` الفعلي من عروض المخزن النشطة (`warehouse_offers`) إذا تحققت الشروط (`min_quantity`, التاريخ)، واحسب `total_egp` واحفظه في `purchase_orders`. ادعم خيار `submitImmediately: true` أو تأكد من توثيق خطوة الإرسال `submitted`.
   - عند رفض أمر شراء تم قبوله مسبقاً (`accepted -> rejected` في `PATCH /api/warehouse/:warehouseId/orders/:orderId/status`): حرّر الكمية المحجوزة (`quantity = quantity + ?, reserved_quantity = reserved_quantity - ?`) وسجّل في `stock_audit`.
   - عند تسليم الشحنة (`status === 'delivered'` في `PATCH /api/warehouse/:warehouseId/shipments/:shipmentId/status`): خصم الكميات من `warehouse_inventory.reserved_quantity` وإضافتها تلقائياً إلى `pharmacy_inventory` (مع تسجيل `stock_audit` لكل من المخزن والصيدلية).
   - أضف endpoint اختياري للصيدلي لتأكيد استلام الشحنة `POST /api/pharmacy/:pharmacyId/shipments/:shipmentId/receive` إذا لم تكن قد استُلمت بعد.
4. استكمال endpoints المريض المفقودة:
   - أضف جدول و endpoints اختيارية لسجل البحث (`GET/POST/DELETE /api/patient/search-history`) حتى لا يعتمد على `localStorage`.
5. نظام البريد الإلكتروني للإنتاج:
   - أنشئ خدمة إرسال بريد في `src/utils/mailer.js` تدعم SMTP عبر متغيرات البيئة (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM`) عند توفرها، وتستخدم `data/outbox` كبديل تطويري فقط عندما لا يكون `NODE_ENV=production`. وثّق المتغيرات في `.env.example` وتأكد من عدم تفعيل `DEV_RESET_LINK` في الإنتاج.
6. حدّث ملف `src/docs/openapi.yaml` ليشمل كل التعديلات والإضافات الجديدة.

معايير القبول والتحقق:
- شغّل `npm run check` و `npm test` وتأكد من نجاح كل الاختبارات القائمة + اختبارات جديدة لـ: حساب إجمالي PO وتطبيق الخصومات، تحرير الحجز عند الرفض، زيادة مخزون الصيدلية عند تسليم الشحنة، مراجعة الروشتة، وسجل البحث.
```

---

### Prompt 4 — ربط بوابة المريض بالكامل بالباك إند وإزالة الـ Mock
> **الهدف:** جعل كل صفحات المريض (`/patient/*`) تعمل بالبيانات الحقيقية 100% من DawaLink Backend بدون أي رجوع لـ `mockPatientService` أو `localStorage`.

```text
أنت مهندس Frontend Senior تعمل على: d:\مشروع التخرج\maros
الباك إند يعمل على `NEXT_PUBLIC_API_BASE_URL` (D:\DawaLink-Backend).

افحص أولاً:
- src/lib/api/client.ts
- src/lib/api/services/*.ts
- src/lib/services/patient.ts
- جميع الملفات داخل app/patient/

المطلوب:
1. ترقية `src/lib/api/client.ts` ليتكامل مع `lib/auth/http-session.js`:
   - عند انتهاء صلاحية التوكن (401)، يجب أن يجدد التوكن عبر `refreshSession()` ويعيد المحاولة تلقائياً (كما يفعل `authFetch` في `http-session.js`) بدلاً من فشل الطلب.
2. إكمال طبقة خدمات المريض الحقيقية (`src/lib/services/patient.ts`):
   - استبدل سلة الـ `localStorage` الحالية باستدعاءات حقيقية لـ:
     `GET /api/patient/cart`, `POST /api/patient/cart`, `PATCH /api/patient/cart`, `DELETE /api/patient/cart`.
   - اربط `getSearchHistory / addSearchHistory / deleteSearchHistory / clearSearchHistory` بـ `/api/patient/search-history`.
   - اربط `createOrder` بـ `POST /api/orders` + `POST /api/orders/:id/checkout` مع تمرير `addressId`, `paymentMethod`, `notes` ورفع صورة الروشتة عبر endpoint الرفع الحقيقي في الباك إند.
   - أصلح `getPharmacyDetails` و `getMedicineDetails` و `searchPharmacies` لتستخدم endpoints الباك إند المباشرة (`/api/pharmacies`, `/api/pharmacies/:id`, `/api/pharmacies/:id/inventory`, `/api/search/medicines`) بدون N+1 requests.
   - أزل أي fallback لـ `localStorage` في الوضع `http`.
3. تحديث كل شاشات `app/patient/*` لاستخدام خدمة المريض الحقيقية بدلاً من `mockPatientService`:
   - حدّث: `dashboard/page.jsx`, `medicines/MedicineSearchClient.jsx`, `medicines/[id]/MedicineDetailsClient.jsx`, `medicines/[id]/pharmacies/MedicinePharmaciesClient.jsx`, `pharmacies/PharmaciesClient.jsx`, `pharmacies/[id]/PharmacyDetailsClient.jsx`, `cart/CartClient.jsx`, `checkout/CheckoutClient.jsx`, `orders/OrdersClient.jsx`, `orders/[id]/OrderDetailsClient.jsx`, `addresses/*`, `saved-medicines/*`, `notifications/*`, `prescriptions/*`, `profile/*`, `search-history/*`, `settings/*`.
   - تأكد من أن زر "تصفير البيانات التجريبية" مخفي أو معطل عندما `NEXT_PUBLIC_DATA_MODE=http`.
   - الميزات التي لا توجد لها بيانات حقيقية في الباك إند (مثل التقييمات أو الشات المباشر إن لم تُبنَ في الباك إند) اعرض لها حالة واضحة أو أخفِ الـ placeholder الوهمي.

معايير القبول والتحقق:
- ابحث في `app/patient/` عن أي استيراد لـ `mockPatientService` أو `mockAuthService` وتأكد أن النتيجة = 0.
- شغّل `npm run build` و `npm run lint` بدون أخطاء.
- اختبر يدوياً أو بـ Playwright دورة المريض كاملة: تسجيل دخول -> بحث عن دواء -> إضافة للسلة -> إتمام طلب مع عنوان وروشتة -> متابعة الطلب -> إلغاء/عرض الإشعارات، وتأكد من انعكاس البيانات في قاعدة SQLite في الباك إند.
```

---

### Prompt 5 — ربط بوابة الصيدلي بالكامل وإكمال الصفحات الناقصة
> **الهدف:** إصلاح أخطاء `HttpPharmacistService` و `HttpPatientOrdersService` وبناء الصفحات المفقودة في بوابة الصيدلي وربطها بالباك إند.

```text
أنت مهندس Frontend Senior تعمل على: d:\مشروع التخرج\maros
افحص:
- lib/pharmacist/services/http-pharmacist-service.js
- lib/pharmacist/patient-orders/services/http-patient-orders-service.js
- components/pharmacist/*.jsx
- app/pharmacist/(dashboard)/*
- مسارات الباك إند في D:\DawaLink-Backend\src\routes\ (orders.js, stock.js, returns.js, suppliers.js, warehouses.js, notifications.js)

المطلوب:
1. إصلاح `HttpPharmacistService` (`lib/pharmacist/services/http-pharmacist-service.js`):
   - أصلح `createPurchaseOrder`: مرّر `query` أو جلب المخزون مباشرة من `/api/warehouses/:id/inventory` (أو مرّر بيانات العناصر من السلة)، وأرسل `warehouseId` داخل كل item كما يشترط الباك إند، وقم بعمل `submit` للأمر (`PATCH /api/pharmacy/:pharmacyId/purchase-orders/:orderId` بحالة `submitted`) فور إنشائه ليظهر في قائمة أوامر الشراء.
   - حدّث `getPurchaseOrders` و `getPurchaseOrderById` لاستخدام `totalEgp` والخصومات العائدة من الباك إند.
   - أضف دوال حقيقية للـ: المخزون (`getInventory`, `createInventoryItem`, `updateInventoryItem`, `deleteInventoryItem`, `getStockMovements` عبر `/api/pharmacy/:id/inventory` و `stock-history`)، الموردين (`/api/pharmacy/:id/suppliers`)، الشحنات (`/api/pharmacy/:id/shipments`)، والمرتجعات (`/api/pharmacy/:id/returns`).
   - أضف ربط سلة الشراء بالـ backend أو حسّن تخزينها بشكل موثق مرتبط بـ `pharmacyId` بحيث تحفظ السعر والـ `warehouseId` و `medicineId` بدقة دون الحاجة لاستدعاء `/warehouses/search` بدون query.
2. إصلاح `HttpPatientOrdersService` (`lib/pharmacist/patient-orders/services/http-patient-orders-service.js`):
   - استبدل المسارات غير الموجودة `/pharmacist/patient-orders/*` بمسارات الباك إند الحقيقية:
     - `GET /api/pharmacy/:pharmacyId/orders`
     - `GET /api/pharmacy/:pharmacyId/orders/:orderId`
     - `PATCH /api/pharmacy/:pharmacyId/orders/:orderId` (`preparing`, `fulfilled`, `rejected` مع `reason`)
     - `POST /api/pharmacy/:pharmacyId/orders/:orderId/prescription/review`
     - إشعارات الصيدلية من `/api/pharmacy/:pharmacyId/notifications`
   - استخدم `authFetch` أو `ensureFreshToken` + `Authorization: Bearer ...` في جميع الطلبات.
3. بناء الصفحات المفقودة في `app/pharmacist/(dashboard)/` وربطها بـ `getPharmacistService()`:
   - `/pharmacist/inventory` (إدارة مخزون الصيدلية CRUD + سجل الحركات).
   - `/pharmacist/suppliers` (الموردين/المخازن المفضلة وشروط الدفع).
   - `/pharmacist/shipments` (تتبع الشحنات الواردة من المخازن + تأكيد الاستلام).
   - `/pharmacist/returns` (إنشاء وتتبع طلبات المرتجع للمخازن).
   - حدّث القائمة الجانبية في `components/pharmacist/pharmacist-shell.jsx` لتظهر هذه الصفحات الجديدة.

معايير القبول والتحقق:
- شغّل `npm run build` و `npm run lint`.
- تأكد من عمل دورة طلب المريض عند الصيدلي (استلام الطلب -> مراجعة الروشتة -> تحضير -> تسليم/رفض).
- تأكد من عمل دورة الشراء B2B (بحث مخازن -> إضافة للسلة -> إرسال أمر شراء -> عرض في `/pharmacist/orders` -> استلام شحنة -> زيادة مخزون الصيدلية).
```

---

### Prompt 6 — إكمال بوابتي المخزن (`/warehouse`) والأدمن (`/admin`) وربطهما 100%
> **الهدف:** استبدال كل الـ Stubs في `HttpAdminService` وإضافة الصفحات الناقصة في بوابة المخزن.

```text
أنت مهندس Frontend Senior تعمل على: d:\مشروع التخرج\maros
افحص:
- lib/admin/http-admin-service.js و components/admin/*.jsx و app/admin/(dashboard)/*
- lib/warehouse/http-warehouse-service.js و components/warehouse/*.jsx و app/warehouse/(dashboard)/*
- D:\DawaLink-Backend\src\routes\admin.js, notifications.js, orders.js, returns.js, customers.js, reports.js

المطلوب:
1. إكمال `HttpAdminService` (`lib/admin/http-admin-service.js`) وإزالة جميع الـ stubs:
   - التصنيفات: اربط `getCategories`, `createCategory`, `updateCategory`, `toggleCategory` بـ `/api/admin/categories`.
   - الطلبات: اربط `getOrders` و `getOrder` بـ `GET /api/admin/orders` و `GET /api/admin/orders/:kind/:orderId` (لطلبيات المرضى `patient` والإمداد `supply`).
   - سجل النشاط: اربط `getActivity` بـ `GET /api/admin/activity` مع الفلاتر والترقيم، ونفّذ `exportActivityCsv` على البيانات الحقيقية.
   - الإشعارات: اربط `getNotifications`, `markNotificationAsRead`, `markAllNotificationsAsRead` بـ `/api/admin/notifications`.
   - الإعدادات: اربط `getSettings` و `updateSettings` بـ `GET/PATCH /api/admin/settings`.
2. إكمال الصفحات الناقصة في بوابة المخزن (`app/warehouse/(dashboard)/`) وربطها بـ `HttpWarehouseService` (المجهز بالفعل لهذه الدوال):
   - `/warehouse/shipments` (إنشاء شحنة لطلب جاهز للشحن، متابعة الشحنات، تحديث الحالة إلى shipped/delivered).
   - `/warehouse/returns` (مراجعة طلبات المرتجع من الصيدليات والموافقة/الرفض/الاستلام).
   - `/warehouse/customers` (قائمة الصيدليات العملاء، تفاصيل العميل، تعديل حد الائتمان والتصنيف).
   - `/warehouse/reports` (عرض تقارير المبيعات، المخزون، العملاء، المرتجعات، والشحنات مع إمكانية التصدير CSV).
   - حدّث `components/warehouse/warehouse-shell.jsx` لربط الروابط الجديدة في القائمة الجانبية.
3. تأكد من أن شاشات المخزن والأدمن تعرض رسائل خطأ واضحة بالعربية عند فشل الشبكة أو رفض الصلاحيات دون سقوط صامت إلى Mock data.

معايير القبول والتحقق:
- تأكد من عدم بقاء أي `throw new Error("... not yet supported by backend")` داخل `lib/admin/http-admin-service.js`.
- شغّل `npm run build` و `npm run lint`.
- اختبر إنشاء تصنيف وتحديث إعدادات المنصة ومشاهدة سجل النشاط الحقيقي في `/admin`، واختبر إنشاء شحنة وتسليمها في `/warehouse`.
```

---

### Prompt 7 — إكمال الخرائط، التحديث اللحظي، إعدادات الأمان، وتجهيز البيانات الحقيقية
> **الهدف:** التأكد من عمل الخرائط والموقع الجغرافي، إضافة التحديث التلقائي للإشعارات والطلبات، وتأمين التطبيق لإنتاج حقيقي.

```text
أنت مهندس Full-Stack و Security Engineer تعمل على:
- Frontend: d:\مشروع التخرج\maros
- Backend: D:\DawaLink-Backend

المطلوب:
1. مراجعة وتأكيد عمل الخرائط والموقع الجغرافي:
   - راجع `components/shared/LocationMap.jsx` و `components/patient/PharmacyMap.jsx` و `lib/map-utils.js`.
   - تأكد أن خرائط Leaflet تعمل في كل صفحات المريض (الرئيسية، البحث عن الصيدليات، تفاصيل الصيدلية، اختيار موقع العنوان في AddressFormClient) وتعرض إحداثيات الصيدليات الحقيقية القادمة من الباك إند، مع Fallback نظيف عند رفض إذن GPS أو تعذّر تحميل الـ tiles.
   - أضف إمكانية التقاط الإحداثيات (lat/lng) عبر النقر على الخريطة في نموذج إضافة عنوان المريض وإرسالها للباك إند.
   - تأكد أن الباك إند (`src/routes/public.js` و `warehouses.js`) يحسب المسافات والفرز الجغرافي بدقة، وأن `db/importers/egypt-pharmacies.js` و `egypt-medicines.js` موثقة وجاهزة لتغذية قاعدة البيانات.
2. التحديث اللحظي (Real-time / Smart Polling أو SSE):
   - أضف آلية تحديث خفيفة للإشعارات وحالة الطلبات (عبر Server-Sent Events `GET /api/events` في الباك إند مع fallback بـ polling ذكي كل 15–30 ثانية في الفرونت إند عند فتح صفحة الطلبات أو الشريط العلوي) حتى يرى الصيدلي الطلب الجديد والمريض تحديث حالة طلبه دون عمل Refresh يدوي.
3. تعزيز الأمان لإنتاج حقيقي:
   - أضف `middleware.js` في Next.js (أو توحيد التحقق من الجلسة) لحماية المسارات الخاصة وتوجيه غير المصرح لهم، وتأكد من وجود headers أمنية (CSP, X-Frame-Options, Referrer-Policy) في `next.config.mjs`.
   - في الباك إند (`D:\DawaLink-Backend`): راجع `helmet` و `CORS_ORIGIN` و `express-rate-limit` وتأكد أن `DEV_RESET_LINK` لا يُسمح بتفعيله أبداً عندما `NODE_ENV=production`، وأن `JWT_SECRET` و `SEED_ADMIN_PASSWORD` لهما فحص صارم عند التشغيل، مع إضافة سكريبت نسخ احتياطي آلي لملف SQLite (أو خطة ترحيل لـ PostgreSQL).
   - تأكد أن `GET /api/search/medicines` و `/api/pharmacies/:id/inventory` في الإنتاج لا تعرض أي صفوف `is_demo=1`.

معايير القبول والتحقق:
- فحص يدوي/تلقائي للخرائط في الموبايل والديسكتوب.
- اختبار وصول إشعار فوري للصيدلي عند إنشاء طلب مريض جديد.
- التحقق من عدم تسريب أي مفاتيح سرية في كود الفرونت إند أو Git.
```

---

### Prompt 8 — تجهيز بيانات البداية (Seeds)، الاختبارات الشاملة (Backend + E2E)، وإطلاق الإنتاج
> **الهدف:** اختبار كل رحلات النظام End-to-End على بيانات متكاملة وإصدار تقرير جاهزية الإطلاق.

```text
أنت مهندس QA & DevOps Senior تعمل على المشروعين:
- Frontend: d:\مشروع التخرج\maros
- Backend: D:\DawaLink-Backend

المطلوب:
1. تجهيز بيئة قاعدة البيانات النظيفة (`D:\DawaLink-Backend`):
   - راجع `src/db/seed*.js` وأنشئ سكريبت تجهيز واضح للإنتاج (`db:prepare:prod` بدون بيانات وهمية عشوائية `is_demo=1`) وآخر للتجربة الكاملة (`db:seed:staging` يضم أدوية، صيدليات، مخازن، مخزون حقيقي غير demo، وعروض).
   - تأكد من أن كل الحسابات الأولية (أدمن، صيدلي، مدير مخزن، مريض) تستخدم كلمات مرور قوية في الإنتاج وموثقة لبيئة الاختبار فقط.
2. تحديث وتشغيل اختبارات الباك إند (`D:\DawaLink-Backend\tests`):
   - شغّل `npm test` وتأكد من نجاح كل ملفات الاختبار (`api.test.js`, `auth.test.js`, `google-oauth.test.js`, `importers.test.js`) وأضف اختبارات تغطي كل مسارات Tier 1–4 والإصلاحات الجديدة بنسبة نجاح 100%.
3. تحديث وتشغيل اختبارات Playwright E2E (`d:\مشروع التخرج\maros\tests`):
   - حدّث `tests/patient-journey.spec.js`, `tests/pharmacist-journey.spec.js`, `tests/warehouse-journey.spec.js`, `tests/cross-role.spec.js`, وأضف اختبارات لـ:
     - رحلة الأدمن (`admin-journey.spec.js`).
     - ربط المخزون بين المخزن والصيدلية (طلب شراء -> قبول -> تحضير -> شحن -> تسليم -> زيادة مخزون الصيدلية -> طلب مريض منه).
     - فحص التجاوب (Responsive) على الموبايل والديسكتوب.
   - شغّل الباك إند والفرونت إند معاً (`NEXT_PUBLIC_DATA_MODE=http`) ونفّذ `npx playwright test` بالكامل حتى تنجح كل الاختبارات.
4. التحقق النهائي من البناء والنشر:
   - نفّذ `npm run lint` و `npm run build` في الفرونت إند، و `npm run check` و `npm test` في الباك إند.
   - أعدّ ملف `PRODUCTION_CHECKLIST.md` يشرح خطوات التشغيل والنشر، متغيرات البيئة المطلوبة في `.env` و `.env.local`، وكيفية أخذ نسخ احتياطية لقاعدة البيانات.
```

---

## 4. ملخص المتغيرات المطلوبة في البيئة (`.env.local` و `.env`)

| الملف | المتغير | الغرض | ملاحظة للإنتاج |
| :--- | :--- | :--- | :--- |
| **Frontend** (`.env.local`) | `NEXT_PUBLIC_API_BASE_URL` | رابط الباك إند (مثل `https://api.maro.eg/api`) | إلزامي |
| **Frontend** (`.env.local`) | `NEXT_PUBLIC_PHARMACIST_API_URL` | نفس رابط الـ API | إلزامي |
| **Frontend** (`.env.local`) | `NEXT_PUBLIC_DATA_MODE` | يجب أن يكون `http` دائماً في الإنتاج | إلزامي |
| **Frontend** (`.env.local`) | `NEXT_PUBLIC_APP_URL` | رابط الفرونت إند الكامل | إلزامي |
| **Frontend** (`.env.local`) | `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | لإظهار زر تسجيل الدخول بجوجل | اختياري (إذا استُخدم OAuth) |
| **Frontend** (`.env.local`) | `NEXT_PUBLIC_ENABLE_DEV_TOOLS` | يجب أن يكون `false` في الإنتاج | إلزامي |
| **Backend** (`.env`) | `NODE_ENV` | `production` عند النشر | إلزامي |
| **Backend** (`.env`) | `JWT_SECRET` | سر عشوائي قوي >= 32 حرف | إلزامي |
| **Backend** (`.env`) | `CORS_ORIGIN` | دومين الفرونت إند الإنتاجي فقط | إلزامي |
| **Backend** (`.env`) | `PUBLIC_APP_URL` | رابط الفرونت إند للرجوع بعد Google OAuth | إلزامي لـ Google OAuth |
| **Backend** (`.env`) | `GOOGLE_CLIENT_ID` / `SECRET` / `CALLBACK_URL` | مفاتيح Google OAuth في السيرفر فقط | إلزامي لـ Google OAuth |
| **Backend** (`.env`) | `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` | إرسال رسائل استعادة كلمة المرور والتنبيهات | إلزامي للإنتاج |
| **Backend** (`.env`) | `DEV_RESET_LINK` | **يُحذف أو يُضبط `false` تماماً في الإنتاج** | أمان حرج |
