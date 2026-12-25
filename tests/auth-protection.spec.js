import { expect, test } from "@playwright/test";

test.describe("patient portal route protection (proxy.ts)", () => {
  test("unauthenticated /patient/orders redirects to /login?next=...", async ({ page, context }) => {
    await context.clearCookies();
    await page.goto("/patient/orders");
    await expect(page).toHaveURL(/\/login\?next=/);
    const url = new URL(page.url());
    expect(url.pathname).toBe("/login");
    expect(url.searchParams.get("next")).toBe("/patient/orders");
  });

  test("protected path with query string is preserved in next", async ({ page, context }) => {
    await context.clearCookies();
    await page.goto("/patient/medicines?q=paracetamol");
    await expect(page).toHaveURL(/\/login\?next=/);
    const url = new URL(page.url());
    expect(url.searchParams.get("next")).toBe("/patient/medicines?q=paracetamol");
  });

  test("invalid session cookie is rejected", async ({ page, context }) => {
    await context.clearCookies();
    await context.addCookies([
      {
        name: "maros-session",
        value: "not-a-valid-session",
        url: "http://127.0.0.1:3210",
      },
    ]);
    await page.goto("/patient/orders");
    await expect(page).toHaveURL(/\/login\?next=/);
  });

  test("non-patient session cookie is redirected away from patient routes", async ({ page, context }) => {
    await context.clearCookies();
    const payload = Buffer.from(
      JSON.stringify({ v: 1, role: "pharmacist", exp: Math.floor(Date.now() / 1000) + 3600 }),
      "utf8",
    ).toString("base64url");
    await context.addCookies([
      {
        name: "maros-session",
        value: payload,
        url: "http://127.0.0.1:3210",
      },
    ]);
    await page.goto("/patient/orders");
    await expect(page).toHaveURL(/\/login\?next=/);
  });
});
