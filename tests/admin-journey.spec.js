import { test, expect } from "@playwright/test";

/** Admin / Super Admin E2E: separate login, permission split, read-only orders. */

const KEYS = [
  "maros-pharmacist-v1",
  "maros-pharmacist-patient-orders-v1",
  "maros-warehouse-v2",
  "maros-admin-v1",
  "maros-role-session-v1:warehouse",
  "maros-role-session-v1:admin",
];

async function resetDemo(page) {
  await page.goto("/admin/login");
  await page.evaluate((keys) => keys.forEach((key) => localStorage.removeItem(key)), KEYS);
  await page.reload();
}

async function loginAdmin(page) {
  await page.getByRole("button", { name: "تعبئة بيانات العرض التجريبي" }).click();
  await page.getByRole("button", { name: "تسجيل الدخول", exact: true }).click();
  await expect(page).toHaveURL(/\/admin\/dashboard/);
}

async function loginSuperAdmin(page) {
  await page.getByRole("button", { name: /Super Admin/ }).click();
  await page.getByRole("button", { name: "تسجيل الدخول", exact: true }).click();
  await expect(page).toHaveURL(/\/admin\/dashboard/);
}

test.beforeEach(async ({ page }) => {
  await resetDemo(page);
});

test("unauthorized visitors see the admin access state", async ({ page }) => {
  await page.goto("/admin/dashboard");
  await expect(page.getByRole("heading", { name: "هذه المساحة تتطلب دخول إدارة المنصة" })).toBeVisible();
  await expect(page.getByRole("link", { name: "تسجيل الدخول" })).toBeVisible();
});

test("admin dashboard uses derived data and keeps order models separate", async ({ page }) => {
  await loginAdmin(page);
  await expect(page.getByRole("heading", { name: "لوحة المنصة" })).toBeVisible();
  await expect(page.getByText("إجمالي المستخدمين", { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: /طلبات المرضى/ }).first()).toBeVisible();
  await expect(page.getByRole("link", { name: /طلبات التوريد/ }).first()).toBeVisible();
  await expect(page.getByRole("heading", { name: "حالات طلبات التوريد", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "حالات طلبات المرضى", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "أحدث طلبات التوريد", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "أحدث طلبات المرضى", exact: true })).toBeVisible();

  await page.goto("/admin/orders?tab=patient");
  await expect(page.getByRole("tab", { name: /طلبات المرضى/ })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("columnheader", { name: "قرار الصيدلية" })).toBeVisible();

  await page.getByRole("tab", { name: /طلبات التوريد/ }).click();
  await expect(page.getByRole("tab", { name: /طلبات التوريد/ })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("columnheader", { name: "المخزن" })).toBeVisible();
  await expect(page.getByRole("button", { name: "قبول الطلب" })).toHaveCount(0);
});

test("admin interface switches to English LTR and back", async ({ page }) => {
  await loginAdmin(page);
  await page.getByRole("button", { name: "التبديل إلى الإنجليزية" }).click();
  await expect(page.getByRole("heading", { name: "Platform dashboard" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Switch to Arabic" })).toBeVisible();
  const dir = await page.locator("[dir='ltr']").first().getAttribute("dir");
  expect(dir).toBe("ltr");
  await page.getByRole("button", { name: "Switch to Arabic" }).click();
  await expect(page.getByRole("heading", { name: "لوحة المنصة" })).toBeVisible();
});

test("admin can update a user status, with a required audit trail", async ({ page }) => {
  await loginAdmin(page);
  await page.goto("/admin/users/USR-PAT-011");
  await expect(page.getByText("قيد الانتظار").first()).toBeVisible();

  await page.getByLabel("تغيير الحالة").selectOption("active");
  await page.getByRole("button", { name: "تحديث" }).click();
  await expect(page.getByText("حُدّثت حالة المستخدم التجريبي.")).toBeVisible();

  const state = await page.evaluate(() => {
    const admin = JSON.parse(localStorage.getItem("maros-admin-v1"));
    return {
      status: admin.users.find((user) => user.id === "USR-PAT-011")?.status,
      audit: admin.activity.find((entry) => entry.action === "user.status" && entry.entityId === "USR-PAT-011"),
    };
  });
  expect(state.status).toBe("active");
  expect(state.audit?.actor).toBe("admin@demo.maro");
});

test("admin sees settings read-only and sensitive export disabled", async ({ page }) => {
  await loginAdmin(page);

  await page.goto("/admin/settings");
  await expect(page.getByRole("heading", { name: "إعدادات المنصة" })).toBeVisible();
  await expect(page.getByText("قراءة فقط لدورك الحالي")).toBeVisible();
  await expect(page.getByLabel("اسم المنصة")).toBeDisabled();
  await expect(page.getByRole("button", { name: "حفظ الإعدادات" })).toHaveCount(0);

  await page.goto("/admin/activity");
  await expect(page.getByRole("heading", { name: "سجل النشاط" })).toBeVisible();
  await expect(page.getByText(/دورك الحالي يرى السجل فقط/)).toBeVisible();
  await expect(page.getByRole("button", { name: /تصدير CSV/ })).toBeDisabled();
});

test("super admin can save settings and export activity", async ({ page }) => {
  await page.goto("/admin/login");
  await loginSuperAdmin(page);

  await page.goto("/admin/settings");
  await expect(page.getByLabel("اسم المنصة")).toBeEnabled();
  await expect(page.getByRole("button", { name: "حفظ الإعدادات" })).toBeVisible();
  await page.getByLabel("اسم المنصة").fill("MAROS — إعداد اختبار E2E");
  await page.getByRole("button", { name: "حفظ الإعدادات" }).click();
  await expect(page.getByText("حُفظت إعدادات المنصة التجريبية.")).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("اسم المنصة")).toHaveValue("MAROS — إعداد اختبار E2E");

  await page.goto("/admin/activity");
  const exportButton = page.getByRole("button", { name: /تصدير CSV/ });
  await expect(exportButton).toBeEnabled();
  const downloadPromise = page.waitForEvent("download");
  await exportButton.click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/maros-admin-activity-super_admin\.csv/);

  // Even with the UI still enabled, the service checks the persisted role and rejects.
  await expect(exportButton).toBeEnabled();
  await page.evaluate(() => {
    const key = "maros-role-session-v1:admin";
    const raw = JSON.parse(localStorage.getItem(key));
    raw.session.adminRole = "admin";
    localStorage.setItem(key, JSON.stringify(raw));
  });
  await exportButton.click();
  await expect(page.getByText("تصدير سجل النشاط متاح لمدير المنصة الأعلى فقط.")).toBeVisible();
});

test("admin can create and disable an admin category", async ({ page }) => {
  await loginAdmin(page);
  await page.goto("/admin/categories");
  await expect(page.getByRole("heading", { name: "التصنيفات", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "تصنيف جديد" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByLabel("الاسم العربي *").fill("تصنيف اختبار E2E");
  await page.getByLabel("الاسم الإنجليزي *").fill("E2E test category");
  await page.getByLabel("الوصف").fill("تصنيف تجريبي أنشأه اختبار آلي.");
  await page.getByRole("dialog").getByRole("button", { name: "إضافة" }).click();
  await expect(page.getByText("أُضيف التصنيف.")).toBeVisible();

  const row = page.getByRole("row").filter({ hasText: "تصنيف اختبار E2E" });
  await expect(row).toBeVisible();
  await row.getByRole("button", { name: "تعطيل" }).click();
  await expect(page.getByText("عُطّل التصنيف.")).toBeVisible();
  await expect(row.getByText("غير نشط")).toBeVisible();
});
