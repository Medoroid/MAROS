import { test, expect } from "@playwright/test";

/** Pharmacist demo E2E. Mirrors the patient suite style: production server,
 *  ar-EG locale, fresh demo state at the start of every test. */

async function resetDemo(page) {
  await page.goto("/pharmacist/login");
  await page.evaluate(() => {
    localStorage.removeItem("maros-pharmacist-v1");
    localStorage.removeItem("maros-pharmacist-token");
  });
  await page.reload();
}

async function login(page) {
  await page.goto("/pharmacist/login");
  await page.waitForLoadState("networkidle");
  
  await page.getByRole("textbox", { name: "البريد الإلكتروني" }).fill("pharmacist@demo.maro");
  await page.getByRole("textbox", { name: "كلمة المرور" }).fill("demo1234");
  
  // Listen for console errors
  page.on("console", msg => {
    if (msg.type() === "error") console.log("Console error:", msg.text());
  });
  page.on("pageerror", err => console.log("Page error:", err.message));
  
  // Listen for network requests
  page.on("request", req => {
    if (req.url().includes("localhost:5050")) console.log("API Request:", req.method(), req.url());
  });
  page.on("response", res => {
    if (res.url().includes("localhost:5050")) console.log("API Response:", res.status(), res.url());
  });
  
  await page.getByRole("button", { name: "تسجيل الدخول", exact: true }).click();
  
  // Wait for navigation or check for error
  try {
    await page.waitForURL(/\/pharmacist\/dashboard/, { timeout: 30000 });
  } catch (e) {
    // Check what went wrong
    const bodyText = await page.locator("body").textContent();
    console.log("Page content after login attempt:", bodyText.substring(0, 2000));
    
    // Check localStorage for token
    const token = await page.evaluate(() => localStorage.getItem("maros-pharmacist-token"));
    console.log("Token in localStorage:", token ? "present" : "missing");
    
    throw e;
  }
}

/** Some seeded offers are out of stock, so always pick the first ENABLED add button. */
async function addFirstEnabledOffer(page) {
  await page.locator("button:not([disabled])").filter({ hasText: "إضافة" }).first().click();
}

async function addFirstOfferAndGoToReview(page) {
  await page.goto("/pharmacist/medicines/m2");
  await expect(page.getByRole("heading", { name: "بروفين" })).toBeVisible();
  await addFirstEnabledOffer(page);
  await page.goto("/pharmacist/purchase-cart/review");
}

test.beforeEach(async ({ page }) => {
  await resetDemo(page);
});

test("unauthorized visitors see the access state instead of the dashboard", async ({ page }) => {
  await page.goto("/pharmacist/dashboard");
  await expect(page.getByRole("heading", { name: "هذه المساحة تتطلب دخول الصيدلي" })).toBeVisible();
  await expect(page.getByRole("link", { name: "دخول الصيدلي" })).toBeVisible();
});

test("demo login opens the dashboard with data-derived metrics", async ({ page }) => {
  await login(page);
  await expect(page.getByRole("heading", { name: "لوحة تحكم الصيدلي" })).toBeVisible();
  await expect(page.getByText("إجمالي طلبات التوريد")).toBeVisible();
  await expect(page.getByText("أدوية متاحة في المخازن")).toBeVisible();
  await expect(page.getByText("وضع تجريبي — بيانات وهمية").first()).toBeVisible();
});

test("forgot password screen is demonstration-only", async ({ page }) => {
  await page.goto("/pharmacist/forgot-password");
  await page.getByLabel("البريد الإلكتروني").fill("demo@pharmacy.example");
  await page.getByRole("button", { name: "متابعة (تجريبي)" }).click();
  await expect(page.getByText(/لا يوجد إرسال بريد فعلي/)).toBeVisible();
});

test("medicine search by Arabic name and by ingredient", async ({ page }) => {
  await login(page);
  await page.goto("/pharmacist/medicines");
  await page.getByRole("textbox", { name: "بحث بالاسم أو المادة الفعالة" }).fill("بانادول");
  await page.getByRole("button", { name: "بحث", exact: true }).click();
  await expect(page.getByRole("link", { name: /بانادول/ }).first()).toBeVisible();

  await page.getByRole("textbox", { name: "بحث بالاسم أو المادة الفعالة" }).fill("Paracetamol");
  await page.getByRole("button", { name: "بحث", exact: true }).click();
  await expect(page.getByRole("link", { name: /PANADOL|بانادول/ }).first()).toBeVisible();
});

test("category filter and no-results empty state", async ({ page }) => {
  await login(page);
  await page.goto("/pharmacist/medicines");
  await page.getByLabel("الفئة").selectOption("pain");
  await page.getByRole("button", { name: "بحث", exact: true }).click();
  await expect(page.getByText(/دواءً مطابقًا/)).toBeVisible();

  await page.getByRole("textbox", { name: "بحث بالاسم أو المادة الفعالة" }).fill("اسم غير موجود تماما");
  await page.getByRole("button", { name: "بحث", exact: true }).click();
  await expect(page.getByRole("heading", { name: "لا توجد نتائج مطابقة" })).toBeVisible();
  await page.getByRole("button", { name: /مسح المرشّحات/ }).first().click();
  await expect(page.getByRole("link", { name: "بنادول إكسترا" }).first()).toBeVisible();
});

test("medicine details shows offers and adds one to the purchase cart", async ({ page }) => {
  await login(page);
  await page.goto("/pharmacist/medicines/m2");
  await expect(page.getByRole("heading", { name: "عروض المخازن" })).toBeVisible();
  await expect(page.getByText("المادة الفعالة")).toBeVisible();
  await addFirstEnabledOffer(page);
  await expect(page.getByText(/أُضيف/)).toBeVisible();
  await page.goto("/pharmacist/purchase-cart");
  await expect(page.getByRole("heading", { name: "أصناف الطلب (١)" })).toBeVisible();
});

test("price comparison selects a medicine, flags best price and adds an offer", async ({ page }) => {
  await login(page);
  await page.goto("/pharmacist/compare");
  await page.getByRole("combobox", { name: "الدواء" }).selectOption("m2");
  await expect(page.getByText(/أقل سعر متاح/)).toBeVisible();
  await expect(page.getByText(/أعلى كمية معروضة/)).toBeVisible();
  await addFirstEnabledOffer(page);
  await expect(page.getByText(/أُضيف العرض/)).toBeVisible();
});

test("invalid quantity is rejected and cart state survives refresh", async ({ page }) => {
  await login(page);
  await page.goto("/pharmacist/medicines/m2");
  await addFirstEnabledOffer(page);
  await page.goto("/pharmacist/purchase-cart");
  const qty = page.getByRole("spinbutton", { name: /كمية/ }).first();
  const original = await qty.inputValue();
  await qty.fill("9999");
  await expect(page.getByText(/الكمية المتاحة/)).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { name: "أصناف الطلب (١)" })).toBeVisible();
  await expect(page.getByRole("spinbutton", { name: /كمية/ }).first()).toHaveValue(original);
});

test("purchase order creation, success screen and status simulation", async ({ page }) => {
  await login(page);
  await addFirstOfferAndGoToReview(page);
  await page.getByLabel(/ملاحظة داخلية/).fill("ملاحظة اختبار");
  await page.getByRole("button", { name: "تأكيد وإنشاء الطلب" }).click();
  await expect(page).toHaveURL(/\/pharmacist\/order-success\//);
  const orderNumber = (await page.locator("p.font-brand.tabular").textContent()).trim();

  await page.goto("/pharmacist/orders");
  await expect(page.getByRole("link", { name: orderNumber })).toBeVisible();
  await page.getByRole("link", { name: orderNumber }).click();
  await expect(page.getByRole("heading", { name: `تفاصيل الطلب ${orderNumber}` })).toBeVisible();
  await expect(page.getByText("ملاحظة اختبار")).toBeVisible();

  await page.getByRole("button", { name: "تحت المراجعة" }).click();
  await page.getByRole("button", { name: "تأكيد", exact: true }).click();
  await expect(page.getByText("تم تحديث الحالة")).toBeVisible();
});

test("double submit cannot create two purchase orders", async ({ page }) => {
  await login(page);
  await addFirstOfferAndGoToReview(page);
  const submit = page.getByRole("button", { name: "تأكيد وإنشاء الطلب" });
  await Promise.all([submit.click(), submit.click().catch(() => {})]);
  await expect(page).toHaveURL(/\/pharmacist\/order-success\//);
  const count = await page.evaluate(() => JSON.parse(localStorage.getItem("maros-pharmacist-v1")).orders.length);
  expect(count).toBe(19); // 18 seeded + exactly one created
});

test("order filtering by status and warehouse", async ({ page }) => {
  await login(page);
  await page.goto("/pharmacist/orders");
  await page.getByLabel("الحالة").selectOption("accepted");
  await expect(page.getByText("الطلبات (٢)")).toBeVisible();
  await page.getByLabel("المخزن").selectOption("w1");
  await expect(page.getByText("لا توجد طلبات مطابقة")).toBeVisible();
});

test("notifications are derived, read and persisted", async ({ page }) => {
  await login(page);
  await page.goto("/pharmacist/notifications");
  await expect(page.getByText("تم إنشاء طلب توريد جديد")).toBeVisible();
  await page.getByRole("button", { name: "تعليم الكل كمقروء" }).click();
  const unread = await page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem("maros-pharmacist-v1")).reads).length);
  expect(unread).toBeGreaterThanOrEqual(5);
});

test("pharmacy profile edits persist locally", async ({ page }) => {
  await login(page);
  await page.goto("/pharmacist/profile");
  const name = page.getByLabel("اسم الصيدلية");
  await name.fill("صيدلية الاختبار التجريبي");
  await page.getByRole("button", { name: /حفظ التغييرات محليًا/ }).click();
  await expect(page.getByText("حُفظت بيانات الصيدلية محليًا")).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("اسم الصيدلية")).toHaveValue("صيدلية الاختبار التجريبي");
});

test("warehouse directory and details use the shared offer data", async ({ page }) => {
  await login(page);
  await page.goto("/pharmacist/warehouses");
  await expect(page.getByRole("heading", { name: "دليل المخازن" })).toBeVisible();
  await page.getByRole("link", { name: "التفاصيل" }).first().click();
  await expect(page.getByRole("heading", { name: "عروض المخازن" }).or(page.getByText(/العروض \(/))).toBeVisible();
});
