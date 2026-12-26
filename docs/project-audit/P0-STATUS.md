# حالة إصلاحات P0

## التحقق

- `npm run lint` نجح برمز 0.
- `npm test` (Vitest) نجح: **6 ملفات / 50 اختبارًا**.
- `npm run build` نجح برمز 0، وولّد Next 90 صفحة ثابتة أثناء البناء.
- `npx next start -p 3212` وصل إلى Ready دون خطأ preview-props واستجاب `/patient/orders/1` بـ `HTTP 200`.
- `npm run test:e2e` نُفّذ بالكامل ضد خادم الإنتاج (`127.0.0.1:3210`) وخادم الباك إند (`127.0.0.1:5050` — `NEXT_PUBLIC_DATA_MODE=http`) لـ **80 اختبارًا في 12 ملفًا**: **23 نجح · 14 متخطّى (`fixme`) · 43 فشل** (تفاصيل كل ملف في `docs/TESTING.md`).
- الفحص الحي بالمتصفح (Chromium) على `127.0.0.1:3210`: نجحت رحلة المريض الكاملة في `tests/patient-portal.spec.js` (3/3) وحماية المسارات في `tests/auth-protection.spec.js` (4/4)، وتم تأكيد نظافة الـ DOM (`nestedA=0`, `nestedBtn=0`, `leakedAsChild=0`) وخلو `console`/`pageerror` من الأخطاء، وعمل `?addToCart=` مرة واحدة دون تكرار عند التحديث، والتنقل بلوحة المفاتيح (`Enter`/`Escape`).

## البنود

| البند | الحالة |
|---|---|
| P0-1 | ✅ أضيف حد Suspense لصفحة الطلب. نجح البناء (`exit 0`) وعمل `/patient/orders/1` و`/patient/orders/9` مباشرة في الإنتاج. |
| P0-2 | ✅ مُررت دالة الإضافة إلى صف العرض مع منع النقر المتزامن وحد الكمية 3 وإشعار النتيجة، وتم التحقق من عمل «أضف للسلة» فعليًا في المتصفح وتخزين العنصر في الباك إند. |
| P0-3 | ✅ تُطابق معلمة `?addToCart=` العرض أو الصيدلية، وتضيف العنصر مرة واحدة (`count=1`) ثم تزيل المعلمات من الرابط، ولا تكرر الإضافة عند التحديث أو إعادة الفتح. |
| P0-4 | ✅ تستخدم صور بوابة المريض اسم الدواء الممرر مع رجوع إلى بيانات الديمو والمعرفات القديمة. |
| P0-5 | ✅ معالجة المعرفات غير الموجودة تمنع انهيار الصورة، وتم التحقق من تحميل `/patient/dashboard` نظيفًا بعد تسجيل الدخول دون أخطاء `console`. |
| P0-6 | ✅ دُعم `asChild` وأُزيل تداخل `<a>`/`<a>` و`<button>`/`<button>`، وتم التحقق حيًا في المتصفح (`0` تداخل، `0` تسرب `asChild`، `0` أخطاء hydration، وعمل `Enter`/`Escape`). |
| P0-7 | ✅ ثبتت رحلة المريض الكاملة من تسجيل الدخول والبحث والإضافة للسلة وإتمام الطلب وإلغائه وتوثيق الأثر في SQLite (`orders`, `order_items`, `cart_items`, `stock_audit`, `notifications`) عبر `tests/patient-portal.spec.js`. |
| P0-8 | ✅ تم تشغيل المجموعة الكاملة `npm run test:e2e` (80 اختبارًا) وتوثيق نتائج كل ملف وأسباب الفشل (اختبارات الديمو القديمة `mock` وتحويل `/` إلى `/patient/dashboard`) في `docs/TESTING.md`. |
| P0-9 | ✅ حُدّثت `docs/TESTING.md` و`reports/25-final-delivery-report-ar.md` و`ROUTE-MAP.md` و`P0-STATUS.md` وفق النتائج الفعلية. |

## ملاحظات مهمة حول فشل بعض اختبارات P0-8

- اختبارات بوابة المريض الجديدة وحماية المسارات (`patient-portal.spec.js` 3/3، `auth-protection.spec.js` 4/4) وخرائط بوابة المريض (3/4) و`warehouse-journey.spec.js` (4/4) و`pharmacist-responsive.spec.js` (3/3) نجحت على خادم الإنتاج.
- الفشل في `patient-journey.spec.js` (16)، `cross-role.spec.js` (1)، `admin-journey.spec.js` (6)، `pharmacist-journey.spec.js` (12)، `role-responsive.spec.js` (3)، واختبارات `/` في `maps-final.spec.js` (3) و`responsive.spec.js` (1) ناتج عن كونها اختبارات ديمو قديمة مصممة لوضع `mock` (`localStorage`) أو لواجهة `/` قبل تحويلها إلى `/patient/dashboard`؛ وسيُستكمل ترحيلها في P1 وPhase 5/6.

## الملفات المحدّثة في هذه الجلسة

- `docs/TESTING.md` — توثيق نتائج تشغيل `npm run test:e2e` الكامل (80 اختبارًا) والفحص الحي بالمتصفح.
- `docs/project-audit/P0-STATUS.md` — تحديث حالة P0-1..P0-9 بالتحقق الحي والتشغيلي.

## رسالة commit مقترحة

`fix(frontend): phase 1 - close and verify patient P0 blockers`
