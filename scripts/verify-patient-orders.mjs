/**
 * Read-only runtime check for the patient-orders domain, dataset and mock service.
 * It does not start Next.js and writes nothing to disk. Run with:
 *   node scripts/verify-patient-orders.mjs
 */
import { register } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const loader = `
import { existsSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const root = ${JSON.stringify(root)};
export async function resolve(specifier, context, nextResolve) {
  let target = null;
  if (specifier.startsWith("@/")) target = path.join(root, specifier.slice(2));
  else if (specifier.startsWith(".")) target = path.resolve(path.dirname(fileURLToPath(context.parentURL)), specifier);
  if (!target) return nextResolve(specifier, context);
  const candidates = [target, target + ".js", target + ".jsx", path.join(target, "index.js"), path.join(target, "index.jsx")];
  for (const candidate of candidates) {
    if (existsSync(candidate) && statSync(candidate).isFile()) {
      return { url: pathToFileURL(candidate).href, shortCircuit: true };
    }
  }
  return nextResolve(specifier, context);
}
`;
register("data:text/javascript;base64," + Buffer.from(loader).toString("base64"), import.meta.url);

const memory = new Map();
globalThis.window = {
  localStorage: {
    getItem: (key) => (memory.has(key) ? memory.get(key) : null),
    setItem: (key, value) => memory.set(key, String(value)),
    removeItem: (key) => memory.delete(key),
  },
};

const checks = [];
function check(label, condition, details = "") {
  if (!condition) throw new Error("FAIL: " + label + (details ? " — " + details : ""));
  checks.push(label);
}
const equal = (label, actual, expected) =>
  check(label, actual === expected, "expected " + expected + ", got " + actual);

const { patientOrderDatasetErrors, patientOrders, patients } = await import(
  "../lib/pharmacist/patient-orders/mock-data/index.js"
);
equal("dataset integrity", patientOrderDatasetErrors.length, 0);
if (patientOrderDatasetErrors.length) console.error(patientOrderDatasetErrors);
equal("seeded orders", patientOrders.length, 20);
equal("seeded patients", patients.length, 15);

const { MockPatientOrdersService } = await import(
  "../lib/pharmacist/patient-orders/services/mock-patient-orders-service.js"
);
const service = new MockPatientOrdersService();

const summary = await service.getPatientOrderSummary();
const expectedSummary = {
  total: 20,
  newOrders: 8,
  awaitingRx: 2,
  accepted: 10,
  preparing: 3,
  out: 2,
  delivered: 3,
  rejected: 2,
};
for (const [key, value] of Object.entries(expectedSummary)) equal("summary " + key, summary[key], value);

const all = await service.getPatientOrders({ sort: "date_desc" });
equal("list length", all.length, 20);
equal("newest order first", all[0].id, "MR-5020");
equal("detail lookup by id", (await service.getPatientOrderById("MR-5009"))?.id, "MR-5009");
equal("detail lookup by number", (await service.getPatientOrderById("MR-5019"))?.id, "MR-5019");
equal("unknown id", await service.getPatientOrderById("MR-9999"), null);
equal("review pending filter", (await service.getPatientOrders({ review: "pending" })).length, 3);
equal("no-rx filter", (await service.getPatientOrders({ rx: "false" })).length,
  all.filter((o) => !o.requiresPrescription).length);
equal("search by name", (await service.getPatientOrders({ q: "سارة" })).length, 2);
equal("search miss", (await service.getPatientOrders({ q: "اسم غير موجود" })).length, 0);

const accepted = await service.acceptPatientOrder("MR-5001");
equal("accept decision", accepted.pharmacyDecision, "accepted");
equal("accept moves awaiting-free order", accepted.status, "received");
const duplicate = await service.getPatientOrderNotifications();
equal("single accept notification",
  duplicate.filter((n) => n.orderId === "MR-5001" && n.type === "accepted").length, 1);
let duplicateBlocked = false;
try {
  await service.acceptPatientOrder("MR-5001");
} catch {
  duplicateBlocked = true;
}
check("second accept rejected", duplicateBlocked);
check("accept did not duplicate history", accepted.events.filter((e) => e.note.includes("تم قبول الطلب")).length === 1);

let next = await service.updatePatientOrderStatus("MR-5001", "preparing");
equal("transition received to preparing", next.status, "preparing");
next = await service.updatePatientOrderStatus("MR-5001", "out");
equal("transition preparing to out", next.status, "out");
next = await service.updatePatientOrderStatus("MR-5001", "delivered");
equal("transition out to delivered", next.status, "delivered");
let terminalBlocked = false;
try {
  await service.updatePatientOrderStatus("MR-5001", "preparing");
} catch {
  terminalBlocked = true;
}
check("delivered is terminal", terminalBlocked);
equal("five events after accept and three transitions", next.events.length, 5);

const noReasonBlocked = await service.rejectPatientOrder("MR-5009", "   ").then(
  () => false,
  () => true,
);
check("order rejection requires reason", noReasonBlocked);
const rejected = await service.rejectPatientOrder("MR-5009", "سبب اختبار");
equal("reject decision", rejected.pharmacyDecision, "rejected");
check("rejected order has no transitions", (await service.updatePatientOrderStatus("MR-5009", "preparing").then(() => true, () => false)) === false);

await service.resetPatientOrdersDemo();
const rxRejected = await service.reviewPrescription("MR-5019", "rejected", "صورة غير واضحة");
equal("rx reject review", rxRejected.prescriptionReview, "rejected");
check("rejected rx blocks accept", await service.acceptPatientOrder("MR-5019").then(() => false, () => true));
const rxApproved = await service.reviewPrescription("MR-5019", "approved");
equal("rx approve review", rxApproved.prescriptionReview, "approved");
const acceptedAfterRx = await service.acceptPatientOrder("MR-5019");
equal("accept after rx approval", acceptedAfterRx.status, "received");

const notifications = await service.getPatientOrderNotifications();
await service.markPatientNotificationAsRead(notifications[0].id);
const afterRead = await service.getPatientOrderNotifications();
check("mark one notification read", afterRead.find((n) => n.id === notifications[0].id)?.read === true);
await service.markAllPatientNotificationsAsRead();
check("mark all notifications read", (await service.getPatientOrderNotifications()).every((n) => n.read));

console.log("PASS — " + checks.length + " runtime checks");
console.log(checks.map((label) => "  ✓ " + label).join("\n"));
