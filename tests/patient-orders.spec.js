import { test, expect } from "@playwright/test";

/**
 * Workflow A — Pharmacist patient-orders E2E.
 * Production server, ar-EG, fresh local demo state per test.
 * The patient-orders namespace is intentionally separate from warehouse orders.
 *
 * TODO(Phase 4): This legacy suite drives the pharmacist demo localStorage namespace
 * (`maros-pharmacist-v1` / `maros-pharmacist-patient-orders-v1`) and seeded `MR-*` IDs.
 * It is marked `test.fixme` until the pharmacist patient-orders portal is migrated to
 * DawaLink-Backend in Phase 5; the real HTTP patient journey lives in `patient-portal.spec.js`.
 */

const SUPPLY_KEY = "maros-pharmacist-v1";
const PATIENT_KEY = "maros-pharmacist-patient-orders-v1";

async function resetDemo(page) {
  await page.goto("/pharmacist/login");
  await page.evaluate(
    ([supply, patient]) => {
      localStorage.removeItem(supply);
      localStorage.removeItem(patient);
    },
    [SUPPLY_KEY, PATIENT_KEY],
  );
  await page.reload();
}

async function login(page) {
  await page.getByRole("button", { name: "تعبئة بيانات العرض التجريبي" }).click();
  await page.getByRole("button", { name: "تسجيل الدخول", exact: true }).click();
  await expect(page).toHaveURL(/\/pharmacist\/dashboard/);
}

async function openList(page) {
  await page.goto("/pharmacist/patient-orders");
  await expect(page.locator("h1")).toContainText("طلبات المرضى الواردة");
  await expect(page.getByTestId("patient-order-row").first()).toBeVisible();
}

async function openOrder(page, id) {
  await page.goto("/pharmacist/patient-orders/" + id);
  await expect(page.locator("h1")).toContainText(id);
}

async function goToNotifications(page) {
  await page.goto("/pharmacist/notifications");
  await expect(page.locator("h1")).toContainText("إشعارات الصيدلي");
}

test.beforeEach(async ({ page }) => {
  await resetDemo(page);
});

test.fixme("summary metrics reflect the seeded patient-orders dataset", async ({ page }) => {
  await login(page);
  await openList(page);

  const expected = {
    total: 20,
    newOrders: 8,
    awaitingRx: 2,
    accepted: 10,
    preparing: 3,
    out: 2,
    delivered: 3,
    rejected: 2,
  };
  for (const [metric, value] of Object.entries(expected)) {
    await expect(page.locator(`[data-metric="${metric}"]`)).toHaveAttribute("data-value", String(value));
  }

  await expect(page.getByTestId("patient-order-row")).toHaveCount(8);
  await expect(page.getByText(/عرض ٨ من ٢٠ طلبًا/)).toBeVisible();
});

test.fixme("search by order number and by patient name, with a real empty state", async ({ page }) => {
  await login(page);
  await openList(page);
  const search = page.getByRole("searchbox", { name: "بحث برقم الطلب أو اسم المريض" });

  await search.fill("MR-5001");
  await expect(page.getByTestId("patient-order-row")).toHaveCount(1);
  await expect(page.getByTestId("patient-order-row")).toHaveAttribute("data-order-id", "MR-5001");

  await search.fill("سارة");
  await expect(page.getByTestId("patient-order-row")).toHaveCount(2);
  for (const row of await page.getByTestId("patient-order-row").all()) {
    await expect(row).toContainText("سارة");
  }

  await search.fill("اسم غير موجود في العينة");
  await expect(page.getByRole("heading", { name: "لا توجد طلبات مطابقة" })).toBeVisible();
  await page.getByRole("button", { name: /مسح المرشحات/ }).click();
  await expect(page.getByTestId("patient-order-row")).toHaveCount(8);
});

test.fixme("quick filters and advanced filters narrow the dataset without inventing statuses", async ({ page }) => {
  await login(page);
  await openList(page);

  await page.getByRole("button", { name: /^جديدة/ }).click();
  await expect(page.getByTestId("patient-order-row")).toHaveCount(8);
  for (const row of await page.getByTestId("patient-order-row").all()) {
    await expect(row.locator('[data-testid="decision-badge"]')).toHaveAttribute("data-value", "pending");
  }

  await page.getByRole("button", { name: /^كل الطلبات/ }).click();
  await page.getByLabel("حالة التنفيذ").selectOption("preparing");
  await expect(page.getByTestId("patient-order-row")).toHaveCount(3);
  for (const row of await page.getByTestId("patient-order-row").all()) {
    await expect(row.locator('[data-testid="status-badge"]')).toHaveAttribute("data-value", "preparing");
  }

  await page.getByRole("combobox", { name: "حالة التنفيذ", exact: true }).selectOption("");
  await page.getByRole("combobox", { name: "مراجعة الروشتة", exact: true }).selectOption("pending");
  await expect(page.getByTestId("patient-order-row")).toHaveCount(3);

  await page.getByRole("combobox", { name: "مراجعة الروشتة", exact: true }).selectOption("");
  await page.getByRole("combobox", { name: "الروشتة", exact: true }).selectOption("false");
  for (const row of await page.getByTestId("patient-order-row").all()) {
    await expect(row).toContainText("لا تحتاج");
  }
});

test.fixme("sorting and load-more pagination are deterministic", async ({ page }) => {
  await login(page);
  await openList(page);
  const rows = page.getByTestId("patient-order-row");

  await expect(rows.first()).toHaveAttribute("data-order-id", "MR-5020");

  await page.getByLabel("ترتيب النتائج").selectOption("date_asc");
  await expect(rows.first()).toHaveAttribute("data-order-id", "MR-5001");

  await page.getByLabel("ترتيب النتائج").selectOption("total_desc");
  await expect(rows.first()).toBeVisible();

  await page.getByLabel("ترتيب النتائج").selectOption("date_desc");
  await page.getByRole("button", { name: /عرض المزيد/ }).click();
  await expect(rows).toHaveCount(16);
  await page.getByRole("button", { name: /عرض المزيد/ }).click();
  await expect(rows).toHaveCount(20);
  await expect(page.getByRole("button", { name: /عرض المزيد/ })).toHaveCount(0);
});

test.fixme("details page shows patient, items, price snapshots and a complete timeline", async ({ page }) => {
  await login(page);
  await openOrder(page, "MR-5009");

  await expect(page.getByRole("heading", { name: "بيانات المريض والتوصيل" })).toBeVisible();
  await expect(page.getByText("يوسف رشاد (تجريبي)")).toBeVisible();
  await expect(page.getByTestId("order-item")).toHaveCount(3);

  let lineSum = 0;
  for (const item of await page.getByTestId("order-item").all()) {
    const unit = Number(await item.getAttribute("data-unit-price"));
    const qty = Number(await item.getAttribute("data-qty"));
    const line = Number(await item.getAttribute("data-value"));
    expect(line).toBe(unit * qty);
    await expect(item).toHaveAttribute("data-offer-id", /^p1-/);
    lineSum += line;
  }
  const subtotal = Number(await page.getByTestId("order-subtotal").getAttribute("data-value"));
  const fee = Number(await page.getByTestId("order-fee").getAttribute("data-value"));
  const total = Number(await page.getByTestId("order-total").getAttribute("data-value"));
  expect(subtotal).toBe(lineSum);
  expect(total).toBe(subtotal + fee);

  await expect(page.getByTestId("timeline-event")).not.toHaveCount(0);
  await expect(page.getByText("سجل الطلب الزمني")).toBeVisible();
  await expect(page.getByTestId("decision-badge").first()).toHaveAttribute("data-value", "pending");

  await page.reload();
  await expect(page.getByTestId("order-total")).toHaveAttribute("data-value", String(total));
  await expect(page.getByTestId("order-item")).toHaveCount(3);
});

test.fixme("prescription preview and demo review unblock acceptance", async ({ page }) => {
  await login(page);
  await openOrder(page, "MR-5019");

  await page.getByRole("button", { name: "معاينة الروشتة" }).click();
  const preview = page.getByRole("dialog");
  await expect(preview.locator("h2")).toHaveText("معاينة الروشتة التجريبية");
  await expect(preview.getByRole("img", { name: /معاينة روشتة تجريبية/ })).toBeVisible();
  await preview.getByRole("button", { name: "إغلاق المعاينة" }).click();
  await expect(preview).toHaveCount(0);

  await page.getByRole("button", { name: "اعتماد الروشتة (تجريبي)" }).click();
  const approve = page.getByRole("dialog");
  await expect(approve.locator("h2")).toHaveText("اعتماد الروشتة (تجريبي)");
  await approve.getByRole("button", { name: "تأكيد الاعتماد" }).click();
  await expect(page.getByText(/تم اعتماد الروشتة تجريبيًا/)).toBeVisible();
  await expect(page.getByTestId("review-badge").first()).toHaveAttribute("data-value", "approved");

  await page.getByRole("button", { name: "قبول الطلب" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "تأكيد القبول" }).click();
  await expect(page.getByTestId("decision-badge").first()).toHaveAttribute("data-value", "accepted");
  await expect(page.getByTestId("status-badge").first()).toHaveAttribute("data-value", "received");

  await page.reload();
  await expect(page.getByTestId("review-badge").first()).toHaveAttribute("data-value", "approved");
  await expect(page.getByTestId("decision-badge").first()).toHaveAttribute("data-value", "accepted");
});

test.fixme("accepting an order unlocks the permitted fulfillment chain and persists", async ({ page }) => {
  await login(page);
  await openOrder(page, "MR-5001");

  await expect(page.getByTestId("decision-badge").first()).toHaveAttribute("data-value", "pending");
  await page.getByRole("button", { name: "قبول الطلب" }).click();
  const accept = page.getByRole("dialog");
  await expect(accept.locator("h2")).toHaveText("تأكيد قبول الطلب");
  await accept.getByRole("button", { name: "تأكيد القبول" }).click();
  await expect(page.getByText("تم قبول الطلب تجريبيًا.", { exact: true })).toBeVisible();

  await expect(page.getByTestId("decision-badge").first()).toHaveAttribute("data-value", "accepted");
  await expect(page.getByTestId("status-badge").first()).toHaveAttribute("data-value", "received");
  await expect(page.getByRole("button", { name: "قبول الطلب" })).toHaveCount(0);

  const steps = [
    ["preparing", "الصيدلية بتجهز الطلب"],
    ["out", "الطلب خرج للتوصيل"],
    ["delivered", "تم تسليم الطلب"],
  ];
  for (const [value, label] of steps) {
    const move = page.getByRole("button", { name: "تحريك إلى: " + label });
    await expect(move).toBeVisible();
    await move.click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.locator("h2")).toHaveText("تأكيد تغيير حالة التنفيذ");
    await dialog.getByRole("button", { name: "تأكيد تغيير الحالة" }).click();
    await expect(page.getByTestId("status-badge").first()).toHaveAttribute("data-value", value);
  }

  await expect(page.getByRole("button", { name: /تحريك إلى/ })).toHaveCount(0);
  await expect(page.getByText("الطلب مكتمل ولا توجد حالات تالية.")).toBeVisible();
  await expect(page.getByTestId("timeline-event")).toHaveCount(5);

  await page.reload();
  await expect(page.getByTestId("decision-badge").first()).toHaveAttribute("data-value", "accepted");
  await expect(page.getByTestId("status-badge").first()).toHaveAttribute("data-value", "delivered");
  await expect(page.getByText("الطلب مكتمل ولا توجد حالات تالية.")).toBeVisible();
});

test.fixme("rejecting requires a reason, blocks further transitions and persists", async ({ page }) => {
  await login(page);
  await openOrder(page, "MR-5009");

  await page.getByRole("button", { name: "رفض الطلب" }).click();
  const reject = page.getByRole("dialog");
  const confirm = reject.getByRole("button", { name: "تأكيد الرفض" });
  await expect(reject.locator("h2")).toHaveText("رفض طلب المريض");
  await expect(confirm).toBeDisabled();
  await reject.getByLabel("سبب رفض الطلب").fill("سبب اختبار: صنف غير متاح");
  await expect(confirm).toBeEnabled();
  await confirm.click();

  await expect(page.getByText("تم رفض الطلب تجريبيًا.", { exact: true })).toBeVisible();
  await expect(page.getByTestId("decision-badge").first()).toHaveAttribute("data-value", "rejected");
  await expect(page.getByText(/الطلب مرفوض. السبب: سبب اختبار: صنف غير متاح/)).toBeVisible();
  await expect(page.getByRole("button", { name: "قبول الطلب" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /تحريك إلى/ })).toHaveCount(0);
  await expect(page.getByTestId("timeline-event").last()).toContainText("قرار الصيدلية: رفض");

  await page.reload();
  await expect(page.getByTestId("decision-badge").first()).toHaveAttribute("data-value", "rejected");
  await expect(page.getByText(/الطلب مرفوض. السبب: سبب اختبار: صنف غير متاح/)).toBeVisible();
});

test.fixme("blocked orders expose honest reasons instead of non-functional actions", async ({ page }) => {
  await login(page);

  await openOrder(page, "MR-5002");
  await expect(page.getByText(/اعتماد الروشتة شرط لقبول هذا الطلب/)).toBeVisible();
  await expect(page.getByRole("button", { name: "قبول الطلب" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "اعتماد الروشتة (تجريبي)" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "رفض الطلب" })).toBeVisible();

  await openOrder(page, "MR-5004");
  await expect(page.getByTestId("review-badge").first()).toHaveAttribute("data-value", "rejected");
  await expect(page.getByText(/سبب رفض الروشتة/)).toBeVisible();
  await expect(page.getByRole("button", { name: "قبول الطلب" })).toHaveCount(0);

  await openOrder(page, "MR-5008");
  await expect(page.getByTestId("status-badge").first()).toHaveAttribute("data-value", "delivered");
  await expect(page.getByRole("button", { name: /تحريك إلى/ })).toHaveCount(0);
  await expect(page.getByText("الطلب مكتمل ولا توجد حالات تالية.")).toBeVisible();

  await openOrder(page, "MR-5011");
  await expect(page.getByTestId("decision-badge").first()).toHaveAttribute("data-value", "rejected");
  await expect(page.getByRole("button", { name: "قبول الطلب" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "رفض الطلب" })).toHaveCount(0);
});

test.fixme("patient notifications are separated, linked to details and individually readable", async ({ page }) => {
  await login(page);
  await openOrder(page, "MR-5001");
  await page.getByRole("button", { name: "قبول الطلب" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "تأكيد القبول" }).click();
  await expect(page.getByText("تم قبول الطلب تجريبيًا.", { exact: true })).toBeVisible();

  await goToNotifications(page);
  await page.getByRole("button", { name: /^طلبات المرضى/ }).click();
  await expect(page.getByText(/MR-5001.*مقبول تجريبيًا/)).toBeVisible();

  const acceptedNote = page
    .locator("li")
    .filter({ hasText: "MR-5001" })
    .filter({ hasText: "مقبول تجريبيًا" })
    .first();
  const detailLink = acceptedNote.getByRole("link", { name: "عرض طلب المريض" });
  await expect(detailLink).toHaveAttribute("href", "/pharmacist/patient-orders/MR-5001");
  await detailLink.click();
  await expect(page).toHaveURL(/\/pharmacist\/patient-orders\/MR-5001$/);
  await expect(page.getByRole("heading", { level: 1, name: /MR-5001/ })).toBeVisible();

  await goToNotifications(page);
  await page.getByRole("button", { name: /^طلبات المرضى/ }).click();
  await page.getByRole("button", { name: "تعليم كمقروء" }).first().click();
  await expect(page.getByText("تم تعليم الإشعار كمقروء.", { exact: true })).toBeVisible();
});

test.fixme("prescription rejection requires a reason and blocks order acceptance", async ({ page }) => {
  await login(page);
  await openOrder(page, "MR-5019");

  await page.getByRole("button", { name: "رفض الروشتة" }).click();
  const dialog = page.getByRole("dialog");
  const confirm = dialog.getByRole("button", { name: "تأكيد رفض الروشتة" });
  await expect(dialog.locator("h2")).toHaveText("رفض الروشتة");
  await expect(confirm).toBeDisabled();
  await dialog.getByLabel("سبب رفض الروشتة").fill("صورة غير واضحة — اختبار");
  await expect(confirm).toBeEnabled();
  await confirm.click();
  await expect(dialog).toHaveCount(0);

  await expect(page.getByTestId("review-badge").first()).toHaveAttribute("data-value", "rejected");
  await expect(page.getByText(/سبب رفض الروشتة: صورة غير واضحة/)).toBeVisible();
  await expect(page.getByRole("button", { name: "قبول الطلب" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "رفض الطلب" })).toBeVisible();

  await page.reload();
  await expect(page.getByTestId("review-badge").first()).toHaveAttribute("data-value", "rejected");
  await expect(page.getByText(/صورة غير واضحة — اختبار/)).toBeVisible();
});

test.fixme("a single accept action creates exactly one decision and notification", async ({ page }) => {
  await login(page);
  await openOrder(page, "MR-5001");
  await page.getByRole("button", { name: "قبول الطلب" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "تأكيد القبول" }).click();
  await expect(page.getByTestId("decision-badge").first()).toHaveAttribute("data-value", "accepted");

  const countAccepted = () =>
    page.evaluate((key) => {
      const state = JSON.parse(localStorage.getItem(key) ?? "{}");
      return (state.notifications ?? []).filter((n) => n.orderId === "MR-5001" && n.type === "accepted").length;
    }, PATIENT_KEY);

  await expect.poll(countAccepted).toBe(1);
  await expect(page.getByRole("button", { name: "قبول الطلب" })).toHaveCount(0);
  await page.reload();
  await expect.poll(countAccepted).toBe(1);
});

test.fixme("an unknown order id renders a recoverable not-found state", async ({ page }) => {
  await login(page);
  await page.goto("/pharmacist/patient-orders/MR-9999");
  await expect(page.getByRole("heading", { name: "الطلب غير موجود" })).toBeVisible();
  await page.getByRole("link", { name: "العودة إلى طلبات المرضى" }).click();
  await expect(page).toHaveURL(/\/pharmacist\/patient-orders$/);
  await expect(page.getByTestId("patient-order-row").first()).toBeVisible();
});

test.fixme("list and details have no page-level horizontal overflow at 390, 768 and 1440", async ({ page }) => {
  await login(page);
  const viewports = [
    { width: 390, height: 844 },
    { width: 768, height: 1024 },
    { width: 1440, height: 900 },
  ];

  for (const viewport of viewports) {
    await page.setViewportSize(viewport);
    await openList(page);
    let overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow, "list overflow at " + viewport.width).toBeLessThanOrEqual(1);

    await openOrder(page, "MR-5019");
    overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow, "details overflow at " + viewport.width).toBeLessThanOrEqual(1);

    await expect(page.getByRole("button", { name: "معاينة الروشتة" })).toBeVisible();
  }
});
