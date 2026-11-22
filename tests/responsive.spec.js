import { expect, test } from "@playwright/test";

const VIEWPORTS = [
  { name: "mobile-390", width: 390, height: 844 },
  { name: "tablet-768", width: 768, height: 1024 },
  { name: "desktop-1440", width: 1440, height: 900 },
];

const PAGES = [
  { name: "home", url: "/" },
  { name: "search", url: "/search?q=%D8%A8%D9%86%D8%A7%D8%AF%D9%88%D9%84" },
  { name: "medicine", url: "/medicine/m1" },
  { name: "cart", url: "/cart" },
  { name: "orders", url: "/orders" },
  { name: "account", url: "/account" },
];

/** Responsive layout: no horizontal overflow at any supported viewport, and
 *  full-page screenshots for the main screens on mobile and desktop. */
for (const vp of VIEWPORTS) {
  test(`responsive layout at ${vp.name}`, async ({ page }) => {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await page.goto("/");
    await page.evaluate(() => localStorage.clear());
    await page.reload();

    for (const p of PAGES) {
      await page.goto(p.url);
      await expect(page.locator("main h1:visible, main h2:visible").first()).toBeVisible();
      const overflow = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      }));
      expect(overflow.scrollWidth, `${p.name} @ ${vp.name}`).toBeLessThanOrEqual(overflow.innerWidth + 1);
      if (vp.name !== "tablet-768" || ["home", "search"].includes(p.name)) {
        await page.screenshot({
          path: `artifacts/screenshots/${p.name}-${vp.name}.png`,
          fullPage: true,
          animations: "disabled",
        });
      }
    }
  });
}

test("mobile bottom navigation stays usable", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const nav = page.locator("nav.fixed.bottom-0");
  await expect(nav).toBeVisible();
  await nav.locator('a[href="/cart"]').click();
  await expect(page).toHaveURL(/\/cart$/);
  await expect(page.getByText("السلة فاضية")).toBeVisible();
});
