import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";

/**
 * Phase 4 — real HTTP patient journey.
 * Every mutation goes through DawaLink-Backend and is verified in SQLite.
 * Run with NEXT_PUBLIC_DATA_MODE=http and the backend on :5050.
 */
const BACKEND_ROOT = process.env.MAROS_BACKEND_ROOT || "D:/DawaLink-Backend";
const DB_PATH = process.env.MAROS_BACKEND_DB || path.join(BACKEND_ROOT, "data/dawalink.sqlite");
const API = process.env.MAROS_API_URL || "http://127.0.0.1:5050/api";
const PATIENT_ID = 6;

function openDb() {
  const backendRequire = createRequire(path.join(BACKEND_ROOT, "package.json"));
  const Database = backendRequire("better-sqlite3");
  return new Database(DB_PATH, { readonly: true });
}

function queryOne(sql, ...params) {
  const db = openDb();
  try {
    return db.prepare(sql).get(...params) || null;
  } finally {
    db.close();
  }
}

function queryAll(sql, ...params) {
  const db = openDb();
  try {
    return db.prepare(sql).all(...params);
  } finally {
    db.close();
  }
}

async function loginPatient(page) {
  await page.goto("/auth/patient/login");
  await page.getByRole("button", { name: "ملء البيانات التجريبية" }).click();
  await page.getByRole("button", { name: "دخول البوابة" }).click();
  await expect(page).toHaveURL(/\/patient\/dashboard/);
}

// Minimal valid 1x1 PNG for multipart prescription upload.
const PNG_1X1 = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/6ZgAAAAASUVORK5CYII=",
  "base64",
);

test("patient portal guards private routes", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => localStorage.clear());
  await page.goto("/patient/orders");
  await expect(page).toHaveURL(/\/login\?next=/);
});

async function patientHeaders(request) {
  const res = await request.post(`${API}/auth/login`, {
    data: { email: "patient@demo.maro", password: "demo1234" },
  });
  expect(res.ok()).toBeTruthy();
  return { Authorization: `Bearer ${(await res.json()).token}` };
}

test("patient browses real catalog, checks out, tracks and cancels with SQLite persistence", async ({ page, request }) => {
  const headers = await patientHeaders(request);
  // Deterministic starting state (independent of earlier runs).
  await request.delete(`${API}/patient/cart`, { headers });
  const existingAddresses = await request.get(`${API}/patient/addresses`, { headers });
  for (const address of (await existingAddresses.json()).items || []) {
    if (address.street === "شارع النيل — المعادي") {
      await request.delete(`${API}/patient/addresses/${address.id}`, { headers });
    }
  }

  await page.goto("/");
  await page.evaluate(() => localStorage.clear());
  await loginPatient(page);

  // Search against /api/search/medicines (no N+1) and persist search history.
  await page.goto("/patient/medicines");
  const searchBox = page.getByRole("searchbox", { name: "البحث عن دواء" });
  await searchBox.fill("1 2 3 إكسترا");
  await searchBox.press("Enter");
  await expect(page.getByRole("heading", { name: "1 2 3 إكسترا" })).toBeVisible();

  const historyRow = queryOne(
    "SELECT id,query,user_id,results_count FROM search_history WHERE user_id=? AND query=? ORDER BY id DESC",
    PATIENT_ID,
    "1 2 3 إكسترا",
  );
  expect(historyRow, "search query saved in SQLite").not.toBeNull();
  expect(historyRow.results_count).toBeGreaterThan(0);

  await expect(page).toHaveURL(/\/patient\/medicines\?q=/);
  await page.getByRole("link", { name: "عرض التفاصيل والمقارنة الكاملة" }).first().click();
  await expect(page).toHaveURL(/\/patient\/medicines\/\d+$/);
  const medicineId = Number(page.url().split("/").pop());
  expect(medicineId).toBeGreaterThan(0);

  // Add a real numeric pharmacy/medicine offer to the server-side cart.
  await page.getByRole("button", { name: /أضف للسلة/ }).first().click();
  await expect(page).toHaveURL(/\/patient\/cart$/);
  await expect(page.getByText("1 2 3 إكسترا").first()).toBeVisible();
  expect(queryOne("SELECT * FROM cart_items WHERE user_id=?", PATIENT_ID), "cart row persisted").not.toBeNull();

  // Create a delivery address (server-side).
  await page.goto("/patient/addresses/new");
  await page.getByRole("textbox", { name: "الشارع/المنطقة" }).fill("شارع النيل — المعادي");
  await page.getByRole("textbox", { name: "المبنى" }).fill("12");
  await page.getByRole("textbox", { name: "هاتف الاستلام" }).fill("01012345678");
  await page.getByRole("checkbox", { name: /تعيين كعنوان افتراضي/ }).check();
  await page.getByRole("button", { name: "إضافة العنوان" }).click();
  await expect(page).toHaveURL(/\/patient\/addresses$/);
  await expect(page.getByText("شارع النيل — المعادي")).toBeVisible();

  // Checkout: POST /api/orders (draft) then POST /api/orders/:id/checkout.
  await page.goto("/patient/cart");
  await page.getByRole("button", { name: /متابعة الطلب/ }).click();
  await expect(page).toHaveURL(/\/patient\/checkout$/);
  await expect(page.getByText("شارع النيل — المعادي")).toBeVisible();
  await page.getByRole("button", { name: "تأكيد الطلب" }).click();
  await expect(page).toHaveURL(/\/patient\/orders\/\d+\?created=1/, { timeout: 20_000 });

  const orderNumber = (await page.locator("h1").first().textContent())?.trim();
  expect(orderNumber).toMatch(/^ORD-\d+$/);
  const orderId = Number(orderNumber.replace("ORD-", ""));
  const orderRow = queryOne("SELECT id,patient_id,pharmacy_id,status,total_egp,address_id,payment_method FROM orders WHERE id=?", orderId);
  expect(orderRow).not.toBeNull();
  expect(orderRow.patient_id).toBe(PATIENT_ID);
  expect(orderRow.status).toBe("placed");
  expect(orderRow.total_egp).toBeGreaterThan(0);
  expect(orderRow.address_id).toBeGreaterThan(0);
  expect(orderRow.payment_method).toBe("cash");
  expect(queryAll("SELECT * FROM order_items WHERE order_id=?", orderId).length).toBe(1);
  expect(queryOne("SELECT * FROM cart_items WHERE user_id=?", PATIENT_ID)).toBeNull();
  expect(queryAll("SELECT * FROM stock_audit WHERE location_type='pharmacy' AND location_id=? AND medicine_id=?", orderRow.pharmacy_id, medicineId).length).toBeGreaterThan(0);
  expect(queryOne("SELECT * FROM notifications WHERE recipient_type='pharmacy' AND json_extract(data,'$.orderId')=?", orderId)).not.toBeNull();

  // Order list and details reflect the persisted order.
  await expect(page.getByText("شارع النيل — المعادي")).toBeVisible();
  await expect(page.getByText("1 2 3 إكسترا").first()).toBeVisible();
  await page.goto("/patient/orders");
  await expect(page.getByText(orderNumber)).toBeVisible();
  await page.goto(`/patient/orders/${orderId}`);
  await expect(page.getByRole("heading", { level: 1, name: orderNumber })).toBeVisible();
  await expect(page.getByRole("button", { name: "إلغاء الطلب" })).toBeVisible();

  // Cancel releases stock and writes an audit entry.
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "إلغاء الطلب" }).click();
  await expect(page.getByText("ملغي", { exact: true }).first()).toBeVisible();
  expect(queryOne("SELECT status FROM orders WHERE id=?", orderId).status).toBe("cancelled");
  expect(queryAll("SELECT * FROM stock_audit WHERE location_type='pharmacy' AND location_id=? AND medicine_id=?", orderRow.pharmacy_id, medicineId).length).toBeGreaterThanOrEqual(2);

  // Search history screen reads from SQLite.
  await page.goto("/patient/search-history");
  await expect(page.getByText("1 2 3 إكسترا").first()).toBeVisible();

  // Patient notifications are backed by the notifications table.
  await page.goto("/patient/notifications");
  await expect(page.getByRole("heading", { level: 1, name: /الإشعارات/ })).toBeVisible();
  expect(queryAll("SELECT * FROM notifications WHERE recipient_type='patient' AND user_id=?", PATIENT_ID).length).toBeGreaterThan(0);
});

test("pharmacist prescription rejection followed by protected patient Rx re-upload", async ({ request, page }) => {
  // Reject prescription on a seeded Rx order (order 9 belongs to patient 6, pharmacy 4).
  const pharmacist = await request.post(`${API}/auth/login`, {
    data: { email: "pharmacist@demo.maro", password: "demo1234" },
  });
  expect(pharmacist.ok()).toBeTruthy();
  const pharmacistToken = (await pharmacist.json()).token;
  const review = await request.post(`${API}/pharmacy/4/orders/9/prescription/review`, {
    headers: { Authorization: `Bearer ${pharmacistToken}` },
    data: { decision: "rejected", reason: "صورة غير واضحة — اختبار Phase 4" },
  });
  expect(review.ok()).toBeTruthy();
  expect((await review.json()).prescriptionStatus).toBe("rejected");

  await page.goto("/");
  await page.evaluate(() => localStorage.clear());
  await loginPatient(page);

  // Protected image endpoint denies unauthenticated access.
  const unauthImage = await request.get(`${API}/orders/9/prescription/image`);
  expect(unauthImage.status()).toBe(401);

  await page.goto("/patient/orders/9");
  await expect(page.getByText("سبب رفض الروشتة: صورة غير واضحة — اختبار Phase 4")).toBeVisible();
  const fileInput = page.locator('input[type="file"]');
  await expect(fileInput).toHaveCount(1);
  await fileInput.setInputFiles({
    name: "prescription.png",
    mimeType: "image/png",
    buffer: PNG_1X1,
  });
  await expect(page.getByAltText("روشتة الطلب")).toBeVisible({ timeout: 20_000 });
  await page.getByRole("button", { name: "رفع صورة" }).or(page.getByRole("button", { name: "استبدال الصورة" })).first().waitFor();

  const rxOrder = queryOne("SELECT rx_uploaded,rx_image_url,rx_file_key,rx_mime_type,prescription_status,prescription_rejection_reason FROM orders WHERE id=9");
  expect(rxOrder.rx_uploaded).toBe(1);
  expect(rxOrder.rx_image_url).toBe("/api/orders/9/prescription/image");
  expect(rxOrder.rx_file_key).toBeTruthy();
  expect(rxOrder.rx_mime_type).toBe("image/png");
  expect(rxOrder.prescription_status).toBe("pending");
  expect(rxOrder.prescription_rejection_reason).toBeNull();
  const storedFile = path.join(BACKEND_ROOT, "data/uploads/prescriptions", rxOrder.rx_file_key);
  expect(fs.existsSync(storedFile), "prescription file stored on disk").toBe(true);
});
