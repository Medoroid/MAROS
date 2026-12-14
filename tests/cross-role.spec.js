import { test, expect } from "@playwright/test";

/** Cross-role integration: warehouse decision reaches pharmacist + admin. */

const KEYS = [
  "maros-pharmacist-v1",
  "maros-pharmacist-patient-orders-v1",
  "maros-warehouse-v2",
  "maros-admin-v1",
  "maros-auth-v1",
  "maros-role-session-v1:warehouse",
  "maros-role-session-v1:admin",
];

async function resetDemo(page) {
  await page.goto("/warehouse/login");
  await page.evaluate((keys) => keys.forEach((key) => localStorage.removeItem(key)), KEYS);
  await page.reload();
}

async function loginWarehouse(page) {
  await page.getByRole("button", { name: "تعبئة بيانات العرض التجريبي" }).click();
  await page.getByRole("button", { name: "تسجيل الدخول", exact: true }).click();
  await expect(page).toHaveURL(/\/warehouse\/dashboard/);
}

async function loginPharmacist(page) {
  await page.goto("/pharmacist/login");
  await page.getByRole("button", { name: "تعبئة بيانات العرض التجريبي" }).click();
  await page.getByRole("button", { name: "تسجيل الدخول", exact: true }).click();
  await expect(page).toHaveURL(/\/pharmacist\/dashboard/);
}

async function loginAdmin(page) {
  await page.goto("/admin/login");
  await page.getByRole("button", { name: "تعبئة بيانات العرض التجريبي" }).click();
  await page.getByRole("button", { name: "تسجيل الدخول", exact: true }).click();
  await expect(page).toHaveURL(/\/admin\/dashboard/);
}

test.beforeEach(async ({ page }) => {
  await resetDemo(page);
});

test("warehouse → pharmacist → admin share one supply order without model leakage", async ({ page }) => {
  await loginWarehouse(page);

  // Role scopes are isolated: a warehouse session does not unlock admin.
  await page.goto("/admin/dashboard");
  await expect(page.getByRole("heading", { name: "هذه المساحة تتطلب دخول إدارة المنصة" })).toBeVisible();

  // Warehouse accepts an existing under-review purchase order.
  await page.goto("/warehouse/orders/PO-4814");
  await page.getByRole("button", { name: "قبول الطلب" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "تأكيد" }).click();
  await expect(page.getByText(/تم تحديث الطلب إلى «مقبول»/)).toBeVisible();

  const shared = await page.evaluate(() => {
    const state = JSON.parse(localStorage.getItem("maros-pharmacist-v1"));
    const order = state.orders.find((row) => row.orderNumber === "PO-4814");
    return {
      status: order.status,
      historyStatuses: order.statusHistory.map((event) => event.status),
      notification: state.notifications.find((item) => item.title.includes("PO-4814")),
      warehouseUser: order.warehouseDecision?.warehouseId,
    };
  });
  expect(shared.status).toBe("accepted");
  expect(shared.warehouseUser).toBe("w1");
  expect(shared.historyStatuses.at(-1)).toBe("accepted");
  expect(shared.notification?.type).toBe("order_accepted");

  // The pharmacist portal reads the same record and the decision notification.
  await loginPharmacist(page);
  await page.goto("/pharmacist/orders/PO-4814");
  await expect(page.getByRole("heading", { name: "تفاصيل الطلب PO-4814" })).toBeVisible();
  await expect(page.getByText("مقبول", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("تم قبول الطلب في المحاكاة التجريبية.").first()).toBeVisible();

  await page.goto("/pharmacist/notifications");
  await expect(page.getByText("تم قبول الطلب PO-4814").first()).toBeVisible();

  // Admin monitors the same supply order but has no decision action.
  await loginAdmin(page);
  await page.goto("/admin/orders?tab=supply&q=PO-4814");
  await expect(page.getByText("PO-4814").first()).toBeVisible();
  await expect(page.getByRole("button", { name: "قبول الطلب" })).toHaveCount(0);
  await expect(page.getByText(/طلبًا مطابقًا/)).toBeVisible();

  // The patient-orders repository is still independent.
  await page.goto("/admin/orders?tab=patient");
  await expect(page.getByRole("columnheader", { name: "قرار الصيدلية" })).toBeVisible();
  await expect(page.getByText("PO-4814")).toHaveCount(0);
});
