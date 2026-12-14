import { expect, test } from "@playwright/test";

async function loginPatient(page) {
  await page.goto("/auth/patient/login");
  await page.getByRole("button", { name: "ملء البيانات التجريبية" }).click();
  await page.getByRole("button", { name: "دخول البوابة" }).click();
  await expect(page).toHaveURL(/\/patient\/dashboard/);
}

test("patient portal guards private routes", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => localStorage.clear());
  await page.goto("/patient/orders");
  await expect(page).toHaveURL(/\/auth\/patient\/login\?next=/);
});

test("patient creates an order that reaches the pharmacist incoming queue", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => localStorage.clear());
  await loginPatient(page);

  await page.goto("/patient/medicines/m1");
  await page.getByRole("button", { name: /أضف للسلة/ }).first().click();
  await expect(page).toHaveURL(/\/patient\/cart$/);
  await page.getByRole("button", { name: /متابعة الطلب/ }).click();
  await expect(page).toHaveURL(/\/patient\/checkout$/);
  await page.getByRole("button", { name: "تأكيد الطلب" }).click();
  await expect(page).toHaveURL(/\/patient\/orders\/ORD-/, { timeout: 20_000 });

  const orderNumber = (await page.locator("h1").first().textContent())?.trim();
  expect(orderNumber).toMatch(/^ORD-/);

  await page.goto("/pharmacist/login");
  await page.getByRole("button", { name: "تعبئة بيانات العرض التجريبي" }).click();
  await page.getByRole("button", { name: "تسجيل الدخول" }).click();
  await expect(page).toHaveURL(/\/pharmacist\/dashboard/);
  await page.goto("/pharmacist/patient-orders");
  await expect(page.getByText(orderNumber).first()).toBeVisible();
});
