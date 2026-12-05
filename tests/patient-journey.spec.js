import { expect, test } from "@playwright/test";

/** Start from the exact demo seed for every test. localStorage is cleared on
 *  the app origin before the app hydrates (store applies its safe seeds). */
async function fresh(page) {
  await page.goto("/");
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await expect(page.getByPlaceholder("بتدور على دواء إيه؟")).toBeVisible();
}

const state = (page) => page.evaluate(() => JSON.parse(localStorage.getItem("maros-state-v1") ?? "null"));

/** 1 — search by Arabic brand, open details. */
test("1 - search medicine and open its details", async ({ page }) => {
  await fresh(page);
  await page.goto("/search");
  const input = page.getByPlaceholder("بتدور على دواء إيه؟");
  await input.fill("بنادول");
  await input.press("Enter");
  await expect(page).toHaveURL(/q=/);
  await page.locator('a[href="/medicine/m1"]').first().click();
  await expect(page).toHaveURL(/\/medicine\/m1$/);
  await expect(page.getByRole("heading", { name: "بنادول إكسترا" })).toBeVisible();
  await expect(page.getByText("Paracetamol + Caffeine")).toBeVisible();
});

/** 2 — add to cart, change quantity. */
test("2 - add to cart and change quantity", async ({ page }) => {
  await fresh(page);
  await page.goto("/medicine/m1");
  await page.getByRole("button", { name: /أضف للسلة من/ }).first().click();
  await expect(page.getByText("اتضاف للسلة")).toBeVisible();
  await page.goto("/cart");
  await expect(page.getByText("بنادول إكسترا")).toBeVisible();
  await page.getByRole("button", { name: "زيادة الكمية" }).click();
  await expect.poll(async () => (await state(page))?.cart?.[0]?.qty).toBe(2);
  await page.getByRole("button", { name: "تقليل الكمية" }).click();
  await expect.poll(async () => (await state(page))?.cart?.[0]?.qty).toBe(1);
});

/** 3 — MAX_QTY = 3 is enforced in the UI and in persisted state. */
test("3 - MAX_QTY limit is enforced", async ({ page }) => {
  await fresh(page);
  await page.goto("/medicine/m1");
  await page.getByRole("button", { name: /أضف للسلة من/ }).first().click();
  await page.goto("/cart");
  const plus = page.getByRole("button", { name: "زيادة الكمية" });
  await plus.click();
  await plus.click();
  await expect.poll(async () => (await state(page))?.cart?.[0]?.qty).toBe(3);
  await expect(plus).toBeDisabled();
  await expect(page.getByText(/الحد الأقصى ٣ علب/)).toBeVisible();
});

/** 4 — complete a demo order; prices snapshotted at creation. */
test("4 - complete a demo order with price snapshot", async ({ page }) => {
  await fresh(page);
  await page.goto("/medicine/m1");
  const add = page.getByRole("button", { name: /أضف للسلة من/ }).first();
  await add.click();
  await page.goto("/cart");
  await page.getByRole("button", { name: /متابعة إتمام الطلب/ }).click();
  await expect(page).toHaveURL(/\/checkout$/);
  await page.getByRole("button", { name: /تأكيد الطلب/ }).click();
  await expect(page).toHaveURL(/\/orders\/MR-\d+\?confirmed=true/, { timeout: 20_000 });
  await expect.poll(async () => (await state(page))?.orders?.length).toBe(7);
  const s = await state(page);
  const order = s.orders[0];
  expect(order.status).toBe("received");
  expect(order.prices["p1-m1"]).toBe(72); // demo catalog price at creation
  expect(order.total).toBe(order.subtotal + order.fee);
});

/** 5 — double-click cannot create two orders. */
test("5 - duplicate order submission is prevented", async ({ page }) => {
  await fresh(page);
  await page.goto("/medicine/m1");
  await page.getByRole("button", { name: /أضف للسلة من/ }).first().click();
  await page.goto("/checkout");
  // Wait for the client-side `ready` gate before touching the DOM directly.
  await page.getByRole("button", { name: /تأكيد الطلب/ }).waitFor();
  await page.evaluate(() => {
    const b = Array.from(document.querySelectorAll("button")).find((x) => x.textContent.includes("تأكيد الطلب"));
    b.click();
    b.click();
  });
  await expect(page).toHaveURL(/\/orders\/MR-\d+\?confirmed=true/, { timeout: 20_000 });
  await expect.poll(async () => (await state(page))?.orders?.length).toBe(7);
  const s = await state(page);
  expect(s.orders.length).toBe(7); // 6 demo seeds + exactly one new order
  expect(new Set(s.orders.map((o) => o.id)).size).toBe(7);
});

/** 6 — open order details from the orders list. */
test("6 - open seeded order details", async ({ page }) => {
  await fresh(page);
  await page.goto("/orders");
  await expect(page.getByText("MR-482915")).toBeVisible();
  await page.locator('a[href="/orders/MR-482915"]').click();
  await expect(page).toHaveURL(/\/orders\/MR-482915$/);
  await expect(page.getByText("الطلب خرج للتوصيل").first()).toBeVisible();
  await expect(page.getByText(/الدفع: كاش عند الاستلام/)).toBeVisible();
});

/** 7 — favorites add/remove with store sync. */
test("7 - add and remove a favorite", async ({ page }) => {
  await fresh(page);
  await page.goto("/medicine/m11"); // not in the demo favorites seed
  await page.getByRole("button", { name: "إضافة إلى المفضلة" }).click();
  await expect(page.getByRole("button", { name: "إزالة من المفضلة" })).toBeVisible();
  await page.goto("/favorites");
  await expect(page.getByText("فولتارين إمولجِل")).toBeVisible();
  await page.goto("/medicine/m11");
  await page.getByRole("button", { name: "إزالة من المفضلة" }).click();
  await page.goto("/favorites");
  await expect(page.getByText("فولتارين إمولجِل")).toHaveCount(0);
});

/** 8 — address add, edit, delete with confirmation. */
test("8 - add, edit and delete an address", async ({ page }) => {
  await fresh(page);
  await page.goto("/addresses/edit");
  await page.getByLabel("الشارع والمنطقة").fill("شارع الاختبار ١٢");
  await page.getByLabel("رقم العمارة").fill("5");
  await page.getByLabel("رقم الموبايل للتواصل").fill("01000000009");
  await page.getByRole("button", { name: "حفظ العنوان" }).click();
  await expect(page).toHaveURL(/\/addresses$/);
  await expect(page.getByText("شارع الاختبار ١٢").first()).toBeVisible();

  let card = page.locator("li").filter({ hasText: "شارع الاختبار ١٢" });
  await card.locator('a[aria-label="تعديل العنوان"]').click();
  await page.getByLabel("الشارع والمنطقة").fill("شارع معدل ٧");
  await page.getByRole("button", { name: "حفظ العنوان" }).click();
  await expect(page.getByText("شارع معدل ٧").first()).toBeVisible();

  card = page.locator("li").filter({ hasText: "شارع معدل ٧" });
  await card.locator('button[aria-label="حذف العنوان"]').click();
  await card.getByRole("button", { name: "تأكيد الحذف" }).click();
  await expect(page.getByText("شارع معدل ٧")).toHaveCount(0);
});

/** 9 — prescription route shows local-only disclaimer and rejects no file. */
test("9 - prescription details and local-only selection", async ({ page }) => {
  await fresh(page);
  await page.goto("/orders/MR-482916");
  await expect(page.getByText("في انتظار مراجعة الروشتة").first()).toBeVisible();
  await page.getByRole("link", { name: "ارفع الروشتة" }).click();
  await expect(page).toHaveURL(/\/prescription\/MR-482916$/);
  await expect(page.getByText(/الصورة بتفضل على جهازك فقط/)).toBeVisible();
  const submit = page.getByRole("button", { name: "إرسال للمراجعة" });
  await expect(submit).toBeDisabled();
  await page.locator('input[type="file"]').setInputFiles({
    name: "rx.png",
    mimeType: "image/png",
    buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8AAAwAB/AF+gX8AAAAASUVORK5CYII=", "base64"),
  });
  await submit.click();
  await expect(page).toHaveURL(/\/orders\/MR-482916$/);
  await expect
    .poll(async () => (await state(page))?.orders?.find((o) => o.id === "MR-482916")?.rxUploaded)
    .toBe(true);
});

/** 10 — notifications are derived and marked as read. */
test("10 - notifications are read and marked as seen", async ({ page }) => {
  await fresh(page);
  await page.goto("/notifications");
  await expect(page.getByText("مفيش إشعارات", { exact: true })).toHaveCount(0);
  await expect(page.getByText("(تحديث جديد)").first()).toBeVisible();
  await expect(page.getByText("(تحديث جديد)").first()).toHaveCount(0, { timeout: 5000 });
  await expect.poll(async () => Object.keys((await state(page))?.seen ?? {}).length).toBe(6);
});

/* ---------- extra states required by the brief ---------- */

test("empty states across cart, favorites, orders and notifications", async ({ page }) => {
  await fresh(page);
  await page.evaluate(() => {
    localStorage.setItem(
      "maros-state-v1",
      JSON.stringify({ cart: [], addresses: [], selectedAddressId: null, orders: [], favorites: [], seen: {} }),
    );
  });
  for (const [route, text] of [
    ["/cart", "السلة فاضية"],
    ["/favorites", "مفيش أدوية في المفضلة"],
    ["/orders", "لسه معملتش طلبات"],
    ["/notifications", "مفيش إشعارات"], // exact match below avoids "مفيش إشعارات Push"
  ]) {
    await page.goto(route);
    await expect(page.getByText(text, { exact: true }).first()).toBeVisible();
  }
});

test("invalid ids and missing data are handled honestly", async ({ page }) => {
  await fresh(page);
  await page.goto("/medicine/not-a-real-id");
  await expect(page.getByText("الصفحة دي مش موجودة")).toBeVisible();
  await page.goto("/orders/MR-000000");
  await expect(page.getByText("الطلب ده مش موجود")).toBeVisible();
  await page.goto("/prescription/MR-000000");
  await expect(page.getByText("الطلب ده مش موجود")).toBeVisible();
  await page.goto("/medicine/m30"); // demo medicine with NO offers
  await expect(page.getByText("مفيش عروض متاحة دلوقتي")).toBeVisible();
  await page.goto("/search?q=zzzz-not-a-medicine");
  await expect(page.getByText("مفيش عروض متاحة دلوقتي")).toBeVisible();
});

test("refresh persistence keeps cart and favorites", async ({ page }) => {
  await fresh(page);
  await page.goto("/medicine/m2");
  await page.getByRole("button", { name: /أضف للسلة من/ }).first().click();
  await page.getByRole("button", { name: "إضافة إلى المفضلة" }).click();
  await page.reload();
  await expect(page.getByText("اتضاف للسلة")).toHaveCount(0);
  await expect.poll(async () => (await state(page))?.cart?.[0]?.offerId).toMatch(/^p\d+-m2$/);
  const s = await state(page);
  expect(s.favorites).toContain("m2");
  await page.goto("/cart");
  await expect(page.getByText("بروفين")).toBeVisible();
});

test("navigation and demo disclosure are reachable", async ({ page }) => {
  await fresh(page);
  await expect(page.locator('header a[href="/account"]')).toBeVisible();
  await page.locator('header a[href="/search"]').click();
  await expect(page).toHaveURL(/\/search$/);
  await page.locator('header a[href="/orders"]').click();
  await expect(page).toHaveURL(/\/orders$/);
  await page.locator('header a[href="/account"]').click();
  await expect(page.getByText("عن النسخة التجريبية (Demo)")).toBeVisible();
  await expect(page.getByText(/مفيش Backend متصل حاليًا/)).toBeVisible();
  await expect(page.getByText("إعادة ضبط بيانات العرض").first()).toBeVisible();
});

test("demo reset restores the seeded dataset", async ({ page }) => {
  await fresh(page);
  await page.goto("/medicine/m2");
  await page.getByRole("button", { name: /أضف للسلة من/ }).first().click();
  expect((await state(page)).cart.length).toBe(1);
  await page.goto("/account");
  await page.getByRole("button", { name: /إعادة ضبط بيانات العرض التجريبي/ }).click();
  await page.getByRole("button", { name: "تأكيد الإعادة" }).click();
  await expect(page).toHaveURL(/\/account$/);
  await expect.poll(async () => (await state(page))?.cart?.length).toBe(0);
  await expect.poll(async () => (await state(page))?.orders?.length).toBe(6);
});

test("pharmacy conflict dialog is accessible", async ({ page }) => {
  await fresh(page);
  await page.goto("/medicine/m1");
  await page.getByRole("button", { name: /أضف للسلة من صيدلية النور/ }).first().click();
  await page.goto("/medicine/m2");
  await page.getByRole("button", { name: /أضف للسلة من صيدلية الشفاء/ }).first().click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveAttribute("aria-modal", "true");
  await expect(dialog.getByRole("heading", { name: "السلة فيها طلب من صيدلية تانية" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect.poll(async () => (await state(page))?.cart?.[0]?.offerId).toBe("p1-m1"); // kept original cart
});
