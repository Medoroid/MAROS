import { test, expect } from "@playwright/test";

/** Responsive checks for the two new portals at the required widths. */

const viewports = [
  { name: "mobile 390", viewport: { width: 390, height: 844 } },
  { name: "tablet 768", viewport: { width: 768, height: 1024 } },
  { name: "desktop 1440", viewport: { width: 1440, height: 900 } },
];

const WAREHOUSE_PAGES = [
  "/warehouse/dashboard",
  "/warehouse/orders",
  "/warehouse/medicines",
  "/warehouse/inventory",
  "/warehouse/offers",
  "/warehouse/notifications",
  "/warehouse/profile",
  "/warehouse/settings",
];

const ADMIN_PAGES = [
  "/admin/dashboard",
  "/admin/users",
  "/admin/pharmacies",
  "/admin/warehouses",
  "/admin/medicines",
  "/admin/orders",
  "/admin/categories",
  "/admin/activity",
  "/admin/settings",
];

async function assertNoOverflow(page, label) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow, `horizontal overflow on ${label}`).toBeLessThanOrEqual(1);
}

for (const vp of viewports) {
  test.describe(`new portals responsive — ${vp.name}`, () => {
    test.use({ viewport: vp.viewport });

    test("warehouse and admin screens stay within the viewport", async ({ page }) => {
      await page.goto("/warehouse/login");
      await page.evaluate(() => {
        localStorage.removeItem("maros-pharmacist-v1");
        localStorage.removeItem("maros-warehouse-v2");
        localStorage.removeItem("maros-admin-v1");
        localStorage.removeItem("maros-role-session-v1:warehouse");
        localStorage.removeItem("maros-role-session-v1:admin");
      });
      await page.reload();
      await page.getByRole("button", { name: "تعبئة بيانات العرض التجريبي" }).click();
      await page.getByRole("button", { name: "تسجيل الدخول", exact: true }).click();
      await expect(page).toHaveURL(/\/warehouse\/dashboard/);

      if (vp.viewport.width < 768) {
        await expect(page.getByRole("button", { name: "فتح القائمة" })).toBeVisible();
        await page.getByRole("button", { name: "فتح القائمة" }).click();
        await expect(page.getByRole("navigation", { name: "تنقل الجوال" }).getByRole("link", { name: "طلبات الشراء" })).toBeVisible();
        await page.getByRole("button", { name: "إغلاق القائمة" }).click();
      }

      for (const path of WAREHOUSE_PAGES) {
        await page.goto(path);
        await expect(page.locator("main h1:visible").first()).toBeVisible();
        await assertNoOverflow(page, path);
      }

      await page.goto("/admin/login");
      await page.getByRole("button", { name: "تعبئة بيانات العرض التجريبي" }).click();
      await page.getByRole("button", { name: "تسجيل الدخول", exact: true }).click();
      await expect(page).toHaveURL(/\/admin\/dashboard/);

      if (vp.viewport.width < 768) {
        await expect(page.getByRole("button", { name: "فتح القائمة" })).toBeVisible();
        await page.getByRole("button", { name: "فتح القائمة" }).click();
        await expect(page.getByRole("navigation", { name: "تنقل الجوال" }).getByRole("link", { name: "المستخدمون" })).toBeVisible();
        await page.getByRole("button", { name: "إغلاق القائمة" }).click();
      }

      for (const path of ADMIN_PAGES) {
        await page.goto(path);
        await expect(page.locator("main h1:visible").first()).toBeVisible();
        await assertNoOverflow(page, path);
      }
    });
  });
}
