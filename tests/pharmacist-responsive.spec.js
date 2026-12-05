import { test, expect } from "@playwright/test";

const viewports = [
  { name: "mobile 390", viewport: { width: 390, height: 844 } },
  { name: "tablet 768", viewport: { width: 768, height: 1024 } },
  { name: "desktop 1440", viewport: { width: 1440, height: 900 } },
];

for (const vp of viewports) {
  test.describe(`pharmacist responsive — ${vp.name}`, () => {
    test.use({ viewport: vp.viewport });

    test("core screens stay within the viewport and navigation is reachable", async ({ page }) => {
      await page.goto("/pharmacist/login");
      await page.evaluate(() => localStorage.removeItem("maros-pharmacist-v1"));
      await page.reload();
      await page.getByRole("button", { name: "تعبئة بيانات العرض التجريبي" }).click();
      await page.getByRole("button", { name: "تسجيل الدخول", exact: true }).click();
      await expect(page).toHaveURL(/\/pharmacist\/dashboard/);

      if (vp.viewport.width < 768) {
        await expect(page.getByRole("button", { name: "فتح القائمة" })).toBeVisible();
        await page.getByRole("button", { name: "فتح القائمة" }).click();
        await expect(page.getByRole("link", { name: "مقارنة الأسعار" })).toBeVisible();
        await page.getByRole("button", { name: "إغلاق القائمة" }).click();
      }

      for (const path of [
        "/pharmacist/dashboard",
        "/pharmacist/medicines",
        "/pharmacist/medicines/m1",
        "/pharmacist/compare",
        "/pharmacist/purchase-cart",
        "/pharmacist/orders",
        "/pharmacist/warehouses",
        "/pharmacist/profile",
        "/pharmacist/notifications",
      ]) {
        await page.goto(path);
        await expect(page.getByText("وضع تجريبي — بيانات وهمية").filter({ visible: true }).first()).toBeVisible();
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        expect(overflow, `horizontal overflow on ${path}`).toBeLessThanOrEqual(1);
      }
    });
  });
}
