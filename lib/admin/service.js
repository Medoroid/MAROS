/**
 * Admin demo service.
 *
 * Monitoring is READ-ONLY over the two existing order repositories:
 *   - maros-pharmacist-v1                (supply / purchase orders)
 *   - maros-pharmacist-patient-orders-v1 (patient orders)
 * Only admin configuration records are mutable. Every mutating method checks
 * lib/admin/permissions.js server-side-style; hiding a button is never the
 * only control.
 */
import { hasPermission, permissionDeniedMessage, PERMISSIONS } from "./permissions";
import { readAdminState, writeAdminState, resetAdminState } from "./repository";
import { ROLE_LABEL, ADMIN_STATUS_LABEL } from "../../components/admin/shared";
import { getRoleSession, ROLE_SCOPES } from "@/lib/auth/role-session";
import { readState as readPharmacistState } from "@/lib/pharmacist/repositories/pharmacist-repository";
import { readPatientOrdersState } from "@/lib/pharmacist/patient-orders/repositories/patient-orders-repository";
import { patients as demoPatients } from "@/lib/pharmacist/patient-orders/mock-data/patients";
import {
  STATUS_LABEL as PATIENT_STATUS_LABEL,
  DECISION_LABEL,
} from "@/lib/pharmacist/patient-orders/utils/patient-order-status";
import { STATUS_LABEL as SUPPLY_STATUS_LABEL } from "@/lib/pharmacist/utils/order-status";
import { medicines as pharmacistMedicines, getMedicine as getPharmacistMedicine } from "@/lib/pharmacist/mock-data/medicines";
import { offers as pharmacistOffers } from "@/lib/pharmacist/mock-data/offers";
import { warehouses as pharmacistWarehouses } from "@/lib/pharmacist/mock-data/warehouses";
import { pharmacies as patientPharmacies, getMedicine as getPatientMedicine } from "@/lib/data";
import { categoryLabel } from "@/lib/pharmacist/mock-data/categories";
import { AVAILABLE_PERMISSIONS } from "./mock-data";

const tick = () => new Promise((resolve) => setTimeout(resolve, 35));
const now = () => new Date().toISOString();
const PAGE_SIZE = 12;

function adminSession() {
  const session = getRoleSession(ROLE_SCOPES.ADMIN);
  if (!session?.email) throw new Error("جلسة الإدارة غير صالحة. سجّل الدخول أولًا.");
  return session;
}

function requirePermission(permission) {
  const session = adminSession();
  if (!hasPermission(session.adminRole, permission)) throw new Error(permissionDeniedMessage(permission));
  return session;
}

function pageParams(filters) {
  const page = Math.max(1, Math.floor(Number(filters.page) || 1));
  const pageSize = Math.min(500, Math.max(1, Math.floor(Number(filters.pageSize) || PAGE_SIZE)));
  return { page, pageSize };
}

function paginate(rows, page, pageSize) {
  const total = rows.length;
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(page, pages);
  return {
    items: rows.slice((safePage - 1) * pageSize, safePage * pageSize),
    total,
    page: safePage,
    pages,
    pageSize,
  };
}

function countBy(rows, key) {
  return rows.reduce((acc, row) => {
    const value = row[key] ?? "unknown";
    acc[value] = (acc[value] ?? 0) + 1;
    return acc;
  }, {});
}

function normalizePharmacyId(id) {
  return id === "pharmacy-demo-1" ? "p1" : id;
}

function pharmacyName(id) {
  if (!id) return "—";
  if (id === "pharmacy-demo-1") return "صيدلية النور — فرع التجربة";
  const normalized = normalizePharmacyId(id);
  return patientPharmacies.find((p) => p.id === normalized)?.name ?? id;
}

function dateOnly(value) {
  return String(value ?? "").slice(0, 10);
}

function monthKey(value) {
  return dateOnly(value).slice(0, 7);
}

function notifyView(state) {
  return state.notifications
    .map((n) => ({ ...n, read: Boolean(state.reads[n.id]) || Boolean(n.read) }))
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
}

function pushAudit(draft, session, { action, actionLabel, entityType, entityId, entityLabel, detail }) {
  draft.activity.unshift({
    id: `ACT-${Date.now()}-${draft.activity.length}`,
    action,
    actionLabel,
    actor: session.email,
    actorName: session.name,
    entityType,
    entityId,
    entityLabel,
    detail,
    at: now(),
    demo: true,
  });
  draft.activity = draft.activity.slice(0, 500);
}

function supplyOrders() {
  return readPharmacistState().orders;
}

function patientOrders() {
  return readPatientOrdersState().orders;
}

function duplicateMeta(medicines) {
  const nameGroups = new Map();
  const ingredientGroups = new Map();
  for (const medicine of medicines) {
    const name = medicine.name?.trim().toLowerCase();
    if (name) nameGroups.set(name, [...(nameGroups.get(name) ?? []), medicine]);
    const ingredient = medicine.activeIngredient?.trim().toLowerCase();
    if (ingredient && ingredient !== "—") {
      ingredientGroups.set(ingredient, [...(ingredientGroups.get(ingredient) ?? []), medicine]);
    }
  }
  const meta = new Map();
  for (const medicine of medicines) {
    const byName = nameGroups.get(medicine.name?.trim().toLowerCase()) ?? [];
    const byIngredient = ingredientGroups.get(medicine.activeIngredient?.trim().toLowerCase()) ?? [];
    meta.set(medicine.id, {
      duplicateName: byName.length > 1,
      duplicateNameOf: byName.filter((m) => m.id !== medicine.id).map((m) => m.nameAr),
      sharedIngredient: byIngredient.length > 1,
      sharedIngredientOf: byIngredient.filter((m) => m.id !== medicine.id).map((m) => m.nameAr),
    });
  }
  return meta;
}

function buildDerivedActivity(supply, patient) {
  const supplyEvents = supply.flatMap((order) =>
    (order.statusHistory ?? []).map((event) => ({
      id: `supply-event-${order.id}-${event.at}-${event.status}`,
      action: "supply_order.status",
      actionLabel: "تحديث حالة طلب توريد",
      actor: event.actor === "warehouse" ? "warehouse@demo.maro" : "system@demo.maro",
      actorName: event.actor === "warehouse" ? "المخزن التجريبي" : "النظام التجريبي",
      entityType: "supply_order",
      entityId: order.id,
      entityLabel: `${order.orderNumber} — ${pharmacyName(order.pharmacyId)}`,
      detail: event.note ?? `الحالة: ${SUPPLY_STATUS_LABEL[event.status] ?? event.status}`,
      at: event.at,
      source: "order",
      demo: true,
    })),
  );
  const patientEvents = patient.flatMap((order) =>
    (order.events ?? []).map((event) => ({
      id: `patient-event-${order.id}-${event.id}`,
      action: "patient_order.event",
      actionLabel: "حدث طلب مريض",
      actor: "pharmacy@demo.example",
      actorName: "الصيدلية التجريبية",
      entityType: "patient_order",
      entityId: order.id,
      entityLabel: order.orderNumber,
      detail: event.note ?? "حدث في مسار طلب المريض",
      at: event.at,
      source: "order",
      demo: true,
    })),
  );
  return [...supplyEvents, ...patientEvents];
}

function buildActivity(state, supply, patient) {
  const retention = Math.max(7, Math.min(3650, Number(state.settings.activityRetentionDays) || 180));
  const cutoff = Date.now() - retention * 86400000;
  return [...state.activity, ...buildDerivedActivity(supply, patient)]
    .filter((entry) => Date.parse(entry.at) >= cutoff)
    .sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
}

function syncAdminNotifications() {
  const state = readAdminState();
  const pendingUsers = state.users.filter((u) => u.status === "pending").length;
  const pendingPharmacies = state.pharmacies.filter((p) => p.status === "pending").length;
  const pendingWarehouses = state.warehouses.filter((w) => w.status === "pending").length;
  const lowOffers = pharmacistOffers.filter((o) => o.availability === "low_stock").length;
  const outOffers = pharmacistOffers.filter((o) => o.availability === "out_of_stock").length;
  const desired = [];

  if (pendingUsers) {
    desired.push({
      id: "AN-DYN-users",
      type: "user_pending",
      title: "حسابات بانتظار المراجعة",
      body: `${pendingUsers} حساب تجريبي بحالة قيد الانتظار.`,
      href: "/admin/users?status=pending",
    });
  }
  if (pendingPharmacies) {
    desired.push({
      id: "AN-DYN-pharmacies",
      type: "pharmacy_pending",
      title: "صيدليات بانتظار الاعتماد",
      body: `${pendingPharmacies} صيدلية تجريبية بحالة قيد الانتظار.`,
      href: "/admin/pharmacies?status=pending",
    });
  }
  if (pendingWarehouses) {
    desired.push({
      id: "AN-DYN-warehouses",
      type: "warehouse_pending",
      title: "مخازن بانتظار الاعتماد",
      body: `${pendingWarehouses} مخزن تجريبي بحالة قيد الانتظار.`,
      href: "/admin/warehouses?status=pending",
    });
  }
  if (lowOffers + outOffers > 0) {
    desired.push({
      id: "AN-DYN-stock",
      type: "stock",
      title: "تنبيهات مخزون في عروض التوريد",
      body: `${lowOffers} عرض منخفض و${outOffers} عرض غير متوفر.`,
      href: "/admin/medicines",
    });
  }

  const existing = new Set(state.notifications.map((n) => n.id));
  const additions = desired.filter((n) => !existing.has(n.id));
  if (!additions.length) return state;
  return writeAdminState((draft) => {
    draft.notifications = [
      ...additions.map((n) => ({ ...n, createdAt: now(), read: false, demo: true })),
      ...draft.notifications,
    ];
    return draft;
  });
}

function dashboardMetrics(state) {
  const supply = supplyOrders();
  const patient = patientOrders();
  const supplyStatus = countBy(supply, "status");
  const patientStatus = countBy(patient, "status");
  const roles = countBy(state.users, "role");
  const duplicateCount = [...duplicateMeta(pharmacistMedicines).values()]
    .filter((m) => m.duplicateName || m.sharedIngredient).length;

  return {
    totalUsers: state.users.length,
    activeUsers: state.users.filter((u) => u.status === "active").length,
    pendingUsers: state.users.filter((u) => u.status === "pending").length,
    suspendedUsers: state.users.filter((u) => u.status === "suspended").length,
    totalPatients: roles.patient ?? 0,
    totalPharmacists: roles.pharmacist ?? 0,
    totalWarehouseUsers: roles.warehouse ?? 0,
    totalAdmins: roles.admin ?? 0,
    totalPharmacies: state.pharmacies.length,
    activePharmacies: state.pharmacies.filter((p) => p.status === "active").length,
    pendingPharmacies: state.pharmacies.filter((p) => p.status === "pending").length,
    totalWarehouses: state.warehouses.length,
    activeWarehouses: state.warehouses.filter((w) => w.status === "active").length,
    pendingWarehouses: state.warehouses.filter((w) => w.status === "pending").length,
    totalMedicines: pharmacistMedicines.length,
    duplicateMedicines: duplicateCount,
    unavailableMedicines: new Set(
      pharmacistOffers.filter((o) => o.availability === "out_of_stock").map((o) => o.medicineId),
    ).size,
    lowStockOffers: pharmacistOffers.filter((o) => o.availability === "low_stock").length,
    outOfStockOffers: pharmacistOffers.filter((o) => o.availability === "out_of_stock").length,
    totalPatientOrders: patient.length,
    pendingPatientOrders: patient.filter((o) => o.pharmacyDecision === "pending").length,
    totalSupplyOrders: supply.length,
    pendingSupplyOrders: supply.filter((o) => ["pending", "under_review"].includes(o.status)).length,
    completedPatientOrders: patientStatus.delivered ?? 0,
    completedSupplyOrders: supplyStatus.completed ?? 0,
    rejectedPatientOrders: patient.filter((o) => o.pharmacyDecision === "rejected").length,
    rejectedSupplyOrders: supplyStatus.rejected ?? 0,
    patientOrderValue: patient.reduce((sum, o) => sum + o.total, 0),
    supplyOrderValue: supply.reduce((sum, o) => sum + o.total, 0),
    totalOrderValue:
      patient.reduce((sum, o) => sum + o.total, 0) +
      supply.reduce((sum, o) => sum + o.total, 0),
    activeCategories: state.categories.filter((c) => c.isActive).length,
    totalCategories: state.categories.length,
  };
}

function monthSeries() {
  const today = new Date();
  const keys = [];
  for (let i = 5; i >= 0; i -= 1) {
    const date = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - i, 1));
    keys.push(date.toISOString().slice(0, 7));
  }
  return keys;
}

function enrichSupplyOrder(order, state) {
  if (!order) return null;
  const warehouse =
    pharmacistWarehouses.find((w) => w.id === order.warehouseId) ??
    state.warehouses.find((w) => w.id === order.warehouseId);
  return {
    ...order,
    kind: "supply",
    kindLabel: "طلب توريد",
    statusLabel: SUPPLY_STATUS_LABEL[order.status] ?? order.status,
    pharmacy: { id: normalizePharmacyId(order.pharmacyId), name: pharmacyName(order.pharmacyId) },
    warehouse: { id: order.warehouseId, name: warehouse?.nameAr ?? order.warehouseId },
    items: (order.items ?? []).map((item) => ({
      ...item,
      medicine:
        getPharmacistMedicine(item.medicineId) ??
        { id: item.medicineId, nameAr: item.medicineId, name: item.medicineId, strength: "—" },
    })),
    itemCount: order.items?.length ?? 0,
    totalQuantity: (order.items ?? []).reduce((sum, item) => sum + item.quantity, 0),
  };
}

function enrichPatientOrder(order) {
  if (!order) return null;
  const patient =
    demoPatients.find((p) => p.id === order.patientId) ??
    { id: order.patientId, name: "مريض تجريبي", phone: "—" };
  return {
    ...order,
    kind: "patient",
    kindLabel: "طلب مريض",
    statusLabel: PATIENT_STATUS_LABEL[order.status] ?? order.status,
    decisionLabel: DECISION_LABEL[order.pharmacyDecision] ?? order.pharmacyDecision,
    patient,
    pharmacy: { id: order.pharmacyId, name: pharmacyName(order.pharmacyId) },
    lines: (order.lines ?? []).map((line) => {
      const medicineId = line.offerId.replace(/^p\d+-/, "");
      const medicine = getPatientMedicine(medicineId);
      const unitPrice = order.prices?.[line.offerId] ?? 0;
      return {
        ...line,
        medicineId,
        medicine: medicine ?? { id: medicineId, nameAr: medicineId, name: medicineId, strength: "—" },
        unitPrice,
        lineTotal: unitPrice * line.qty,
      };
    }),
    itemCount: order.lines?.length ?? 0,
    totalQuantity: (order.lines ?? []).reduce((sum, line) => sum + line.qty, 0),
  };
}

function filterOrders(rows, filters) {
  const q = String(filters.q ?? "").trim().toLowerCase();
  let result = rows;
  if (q) {
    result = result.filter((row) =>
      [
        row.orderNumber,
        row.pharmacy?.name,
        row.patient?.name,
        row.statusLabel,
        ...(row.items ?? []).map((item) => item.medicine?.nameAr ?? ""),
        ...(row.lines ?? []).map((line) => line.medicine?.nameAr ?? ""),
      ]
        .join(" ")
        .toLowerCase()
        .includes(q),
    );
  }
  if (filters.status) result = result.filter((row) => row.status === filters.status);
  if (filters.dateFrom) result = result.filter((row) => dateOnly(row.createdAt) >= filters.dateFrom);
  if (filters.dateTo) result = result.filter((row) => dateOnly(row.createdAt) <= filters.dateTo);
  return result;
}

function csvEscape(value) {
  return `"${String(value ?? "").replace(/"/g, '""')}"`;
}

export class MockAdminService {
  async getSession() {
    await tick();
    return getRoleSession(ROLE_SCOPES.ADMIN);
  }

  async getDashboard() {
    await tick();
    requirePermission(PERMISSIONS.DASHBOARD_VIEW);
    const state = syncAdminNotifications();
    const rawSupply = supplyOrders();
    const rawPatient = patientOrders();
    const supply = rawSupply.map((order) => enrichSupplyOrder(order, state));
    const patient = rawPatient.map(enrichPatientOrder);
    const metrics = dashboardMetrics(state);
    const months = monthSeries();
    const roleCounts = countBy(state.users, "role");
    const supplyStatus = countBy(supply, "status");
    const patientStatus = countBy(patient, "status");

    const warehouseStats = new Map();
    for (const order of supply) {
      const current = warehouseStats.get(order.warehouseId) ?? {
        warehouseId: order.warehouseId,
        name: order.warehouse?.name ?? order.warehouseId,
        orders: 0,
        value: 0,
      };
      current.orders += 1;
      current.value += order.total;
      warehouseStats.set(order.warehouseId, current);
    }

    return {
      metrics,
      settingsNotice: state.settings.platformNotice,
      charts: {
        months,
        userRegistrations: months.map((month) => ({
          month,
          value: state.users.filter((u) => monthKey(u.createdAt) === month).length,
        })),
        ordersByMonth: months.map((month) => ({
          month,
          patient: patient.filter((o) => monthKey(o.createdAt) === month).length,
          supply: supply.filter((o) => monthKey(o.createdAt) === month).length,
        })),
        supplyStatus: Object.entries(supplyStatus).map(([status, value]) => ({
          status,
          label: SUPPLY_STATUS_LABEL[status] ?? status,
          value,
        })),
        patientStatus: Object.entries(patientStatus).map(([status, value]) => ({
          status,
          label: PATIENT_STATUS_LABEL[status] ?? status,
          value,
        })),
        roles: [
          { label: "مرضى", value: roleCounts.patient ?? 0 },
          { label: "صيادلة", value: roleCounts.pharmacist ?? 0 },
          { label: "مخازن", value: roleCounts.warehouse ?? 0 },
          { label: "إدارة", value: roleCounts.admin ?? 0 },
        ],
        topWarehouses: [...warehouseStats.values()]
          .sort((a, b) => b.value - a.value)
          .slice(0, 5),
        pharmaciesByStatus: [
          { label: "نشطة", value: state.pharmacies.filter((p) => p.status === "active").length },
          { label: "قيد الانتظار", value: state.pharmacies.filter((p) => p.status === "pending").length },
          { label: "معلّقة", value: state.pharmacies.filter((p) => p.status === "suspended").length },
        ],
      },
      latestSupplyOrders: [...supply]
        .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
        .slice(0, 5),
      latestPatientOrders: [...patient]
        .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
        .slice(0, 5),
      alerts: [
        {
          key: "pending-users",
          label: "حسابات بانتظار المراجعة",
          value: metrics.pendingUsers,
          href: "/admin/users?status=pending",
        },
        {
          key: "pending-pharmacies",
          label: "صيدليات بانتظار الاعتماد",
          value: metrics.pendingPharmacies,
          href: "/admin/pharmacies?status=pending",
        },
        {
          key: "pending-warehouses",
          label: "مخازن بانتظار الاعتماد",
          value: metrics.pendingWarehouses,
          href: "/admin/warehouses?status=pending",
        },
        {
          key: "duplicates",
          label: "أدوية تحتاج مراجعة",
          value: metrics.duplicateMedicines,
          href: "/admin/medicines?duplicates=all",
        },
      ],
      recentActivity: buildActivity(state, rawSupply, rawPatient).slice(0, 7),
    };
  }

  async getUsers(filters = {}) {
    await tick();
    requirePermission(PERMISSIONS.USERS_VIEW);
    const state = readAdminState();
    const q = String(filters.q ?? "").trim().toLowerCase();
    let rows = state.users;
    if (q) rows = rows.filter((u) => [u.name, u.email, u.phone, u.linkedLabel].join(" ").toLowerCase().includes(q));
    if (filters.role) rows = rows.filter((u) => u.role === filters.role);
    if (filters.status) rows = rows.filter((u) => u.status === filters.status);
    rows = [...rows].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
    const { page, pageSize } = pageParams(filters);
    return {
      ...paginate(rows, page, pageSize),
      counts: { all: state.users.length, ...countBy(state.users, "status") },
      roles: { all: state.users.length, ...countBy(state.users, "role") },
    };
  }

  async getUser(id) {
    await tick();
    requirePermission(PERMISSIONS.USERS_VIEW);
    const state = readAdminState();
    const user = state.users.find((u) => u.id === id || u.email === id);
    if (!user) return null;

    const supply = supplyOrders();
    const patient = patientOrders();
    let linked = null;
    let relatedPatient = [];
    let relatedSupply = [];

    if (user.role === "patient") {
      relatedPatient = patient.filter((o) => o.patientId === user.linkedId).map(enrichPatientOrder);
    }
    if (user.pharmacyId) {
      relatedPatient = patient
        .filter((o) => normalizePharmacyId(o.pharmacyId) === user.pharmacyId)
        .map(enrichPatientOrder);
      relatedSupply = supply
        .filter((o) => normalizePharmacyId(o.pharmacyId) === user.pharmacyId)
        .map((o) => enrichSupplyOrder(o, state));
      linked = state.pharmacies.find((p) => p.id === user.pharmacyId) ?? null;
    }
    if (user.warehouseId) {
      relatedSupply = supply
        .filter((o) => o.warehouseId === user.warehouseId)
        .map((o) => enrichSupplyOrder(o, state));
      linked = state.warehouses.find((w) => w.id === user.warehouseId) ?? null;
    }

    return {
      user,
      linked,
      orders: { patient: relatedPatient, supply: relatedSupply },
      stats: {
        patientOrders: relatedPatient.length,
        supplyOrders: relatedSupply.length,
        patientValue: relatedPatient.reduce((sum, o) => sum + o.total, 0),
        supplyValue: relatedSupply.reduce((sum, o) => sum + o.total, 0),
      },
      activity: buildActivity(state, supply, patient)
        .filter((entry) => entry.actor === user.email || entry.entityId === user.linkedId)
        .slice(0, 5),
    };
  }

  async updateUserStatus(id, status) {
    await tick();
    const session = requirePermission(PERMISSIONS.USERS_UPDATE);
    if (!["active", "pending", "suspended"].includes(status)) throw new Error("حالة المستخدم غير صالحة.");
    const state = readAdminState();
    const user = state.users.find((u) => u.id === id);
    if (!user) throw new Error("المستخدم غير موجود.");
    if (user.role === "admin") throw new Error("لا يمكن تغيير حالة حسابات الإدارة من هذا العرض التجريبي.");
    if (user.email === session.email) throw new Error("لا يمكنك تغيير حالة حسابك الحالي.");
    if (user.status === status) throw new Error("الحالة الجديدة مطابقة للحالة الحالية.");

    return writeAdminState((draft) => {
      const target = draft.users.find((u) => u.id === id);
      const previous = target.status;
      target.status = status;
      pushAudit(draft, session, {
        action: "user.status",
        actionLabel: "تحديث حالة مستخدم",
        entityType: "user",
        entityId: target.id,
        entityLabel: target.name,
        detail: `تغيير الحالة من ${previous} إلى ${status} (بيانات تجريبية).`,
      });
      return draft;
    }).users.find((u) => u.id === id);
  }

  async getPharmacies(filters = {}) {
    await tick();
    requirePermission(PERMISSIONS.PHARMACIES_VIEW);
    const state = readAdminState();
    const supply = supplyOrders();
    const patient = patientOrders();
    const q = String(filters.q ?? "").trim().toLowerCase();
    let rows = state.pharmacies.map((pharmacy) => ({
      ...pharmacy,
      usersCount: state.users.filter((u) => u.pharmacyId === pharmacy.id).length,
      patientOrders: patient.filter((o) => normalizePharmacyId(o.pharmacyId) === pharmacy.id).length,
      supplyOrders: supply.filter((o) => normalizePharmacyId(o.pharmacyId) === pharmacy.id).length,
    }));
    if (q) {
      rows = rows.filter((p) =>
        [p.name, p.area, p.ownerName, p.licenseNumber, p.email].join(" ").toLowerCase().includes(q),
      );
    }
    if (filters.status) rows = rows.filter((p) => p.status === filters.status);
    rows = [...rows].sort((a, b) => a.name.localeCompare(b.name, "ar"));
    const { page, pageSize } = pageParams(filters);
    return {
      ...paginate(rows, page, pageSize),
      counts: { all: state.pharmacies.length, ...countBy(state.pharmacies, "status") },
    };
  }

  async getPharmacy(id) {
    await tick();
    requirePermission(PERMISSIONS.PHARMACIES_VIEW);
    const state = readAdminState();
    const pharmacy = state.pharmacies.find((p) => p.id === id);
    if (!pharmacy) return null;
    const supply = supplyOrders();
    const patient = patientOrders();
    const pOrders = patient
      .filter((o) => normalizePharmacyId(o.pharmacyId) === id)
      .map(enrichPatientOrder);
    const sOrders = supply
      .filter((o) => normalizePharmacyId(o.pharmacyId) === id)
      .map((o) => enrichSupplyOrder(o, state));
    return {
      pharmacy,
      users: state.users.filter((u) => u.pharmacyId === id),
      orders: { patient: pOrders, supply: sOrders },
      stats: {
        patientOrders: pOrders.length,
        supplyOrders: sOrders.length,
        value: [...pOrders, ...sOrders].reduce((sum, o) => sum + o.total, 0),
      },
      activity: buildActivity(state, supply, patient)
        .filter((entry) => entry.entityId === id || entry.actor.includes("pharmacy"))
        .slice(0, 6),
    };
  }

  async updatePharmacyStatus(id, status) {
    await tick();
    const session = requirePermission(PERMISSIONS.PHARMACIES_UPDATE);
    if (!["active", "pending", "suspended"].includes(status)) throw new Error("حالة الصيدلية غير صالحة.");
    const state = readAdminState();
    const pharmacy = state.pharmacies.find((p) => p.id === id);
    if (!pharmacy) throw new Error("الصيدلية غير موجودة.");
    if (pharmacy.status === status) throw new Error("الحالة الجديدة مطابقة للحالة الحالية.");

    return writeAdminState((draft) => {
      const target = draft.pharmacies.find((p) => p.id === id);
      const previous = target.status;
      target.status = status;
      target.updatedAt = now();
      pushAudit(draft, session, {
        action: "pharmacy.status",
        actionLabel: "تحديث حالة صيدلية",
        entityType: "pharmacy",
        entityId: target.id,
        entityLabel: target.name,
        detail: `تغيير الحالة من ${previous} إلى ${status} (بيانات تجريبية).`,
      });
      return draft;
    }).pharmacies.find((p) => p.id === id);
  }

  async getWarehouses(filters = {}) {
    await tick();
    requirePermission(PERMISSIONS.WAREHOUSES_VIEW);
    const state = readAdminState();
    const supply = supplyOrders();
    const q = String(filters.q ?? "").trim().toLowerCase();
    let rows = state.warehouses.map((warehouse) => ({
      ...warehouse,
      usersCount: state.users.filter((u) => u.warehouseId === warehouse.id).length,
      supplyOrders: supply.filter((o) => o.warehouseId === warehouse.id).length,
      supplyOrderValue: supply
        .filter((o) => o.warehouseId === warehouse.id)
        .reduce((sum, o) => sum + o.total, 0),
    }));
    if (q) {
      rows = rows.filter((w) =>
        [w.name, w.nameAr, w.area, w.ownerName, w.licenseNumber, w.email]
          .join(" ")
          .toLowerCase()
          .includes(q),
      );
    }
    if (filters.status) rows = rows.filter((w) => w.status === filters.status);
    rows = [...rows].sort((a, b) => a.nameAr.localeCompare(b.nameAr, "ar"));
    const { page, pageSize } = pageParams(filters);
    return {
      ...paginate(rows, page, pageSize),
      counts: { all: state.warehouses.length, ...countBy(state.warehouses, "status") },
    };
  }

  async getWarehouse(id) {
    await tick();
    requirePermission(PERMISSIONS.WAREHOUSES_VIEW);
    const state = readAdminState();
    const warehouse = state.warehouses.find((w) => w.id === id);
    if (!warehouse) return null;
    const supply = supplyOrders();
    const patient = patientOrders();
    const sOrders = supply.filter((o) => o.warehouseId === id).map((o) => enrichSupplyOrder(o, state));
    return {
      warehouse,
      users: state.users.filter((u) => u.warehouseId === id),
      orders: { supply: sOrders },
      offers: pharmacistOffers.filter((o) => o.warehouseId === id).length,
      stats: {
        supplyOrders: sOrders.length,
        value: sOrders.reduce((sum, o) => sum + o.total, 0),
      },
      activity: buildActivity(state, supply, patient)
        .filter((entry) => entry.entityId === id)
        .slice(0, 6),
    };
  }

  async updateWarehouseStatus(id, status) {
    await tick();
    const session = requirePermission(PERMISSIONS.WAREHOUSES_UPDATE);
    if (!["active", "pending", "suspended"].includes(status)) throw new Error("حالة المخزن غير صالحة.");
    const state = readAdminState();
    const warehouse = state.warehouses.find((w) => w.id === id);
    if (!warehouse) throw new Error("المخزن غير موجود.");
    if (warehouse.status === status) throw new Error("الحالة الجديدة مطابقة للحالة الحالية.");

    return writeAdminState((draft) => {
      const target = draft.warehouses.find((w) => w.id === id);
      const previous = target.status;
      target.status = status;
      target.updatedAt = now();
      pushAudit(draft, session, {
        action: "warehouse.status",
        actionLabel: "تحديث حالة مخزن",
        entityType: "warehouse",
        entityId: target.id,
        entityLabel: target.nameAr,
        detail: `تغيير الحالة من ${previous} إلى ${status} (بيانات تجريبية).`,
      });
      return draft;
    }).warehouses.find((w) => w.id === id);
  }

  async getCatalog(filters = {}) {
    await tick();
    requirePermission(PERMISSIONS.CATALOG_VIEW);
    const q = String(filters.q ?? "").trim().toLowerCase();
    const meta = duplicateMeta(pharmacistMedicines);
    let rows = pharmacistMedicines.map((medicine) => {
      const offers = pharmacistOffers.filter((o) => o.medicineId === medicine.id);
      const prices = offers.map((o) => o.price);
      return {
        ...medicine,
        categoryLabel: categoryLabel(medicine.category),
        offers: offers.length,
        warehouses: new Set(offers.map((o) => o.warehouseId)).size,
        minPrice: prices.length ? Math.min(...prices) : null,
        maxPrice: prices.length ? Math.max(...prices) : null,
        totalAvailable: offers.reduce((sum, o) => sum + o.availableQuantity, 0),
        lowOffers: offers.filter((o) => o.availability === "low_stock").length,
        outOffers: offers.filter((o) => o.availability === "out_of_stock").length,
        ...meta.get(medicine.id),
      };
    });
    if (q) {
      rows = rows.filter((m) =>
        [m.name, m.nameAr, m.activeIngredient, m.id, m.categoryLabel]
          .join(" ")
          .toLowerCase()
          .includes(q),
      );
    }
    if (filters.category) rows = rows.filter((m) => m.category === filters.category);
    if (filters.duplicates === "all") rows = rows.filter((m) => m.duplicateName || m.sharedIngredient);
    if (filters.duplicates === "shared") rows = rows.filter((m) => m.sharedIngredient);
    rows = [...rows].sort((a, b) => a.nameAr.localeCompare(b.nameAr, "ar"));
    const { page, pageSize } = pageParams(filters);
    return {
      ...paginate(rows, page, pageSize),
      counts: {
        all: pharmacistMedicines.length,
        duplicates: [...meta.values()].filter((m) => m.duplicateName || m.sharedIngredient).length,
        unavailable: new Set(
          pharmacistOffers.filter((o) => o.availability === "out_of_stock").map((o) => o.medicineId),
        ).size,
      },
    };
  }

  async getMedicine(id) {
    await tick();
    requirePermission(PERMISSIONS.CATALOG_VIEW);
    const medicine = getPharmacistMedicine(id);
    if (!medicine) return null;
    const meta = duplicateMeta(pharmacistMedicines).get(medicine.id);
    const offers = pharmacistOffers
      .filter((o) => o.medicineId === medicine.id)
      .map((o) => ({
        ...o,
        warehouse:
          pharmacistWarehouses.find((w) => w.id === o.warehouseId) ??
          { id: o.warehouseId, nameAr: o.warehouseId },
      }));
    const supply = supplyOrders();
    const related = supply.filter((o) => o.items?.some((i) => i.medicineId === medicine.id));
    return {
      medicine: { ...medicine, categoryLabel: categoryLabel(medicine.category), ...meta },
      offers,
      stats: {
        offers: offers.length,
        warehouses: new Set(offers.map((o) => o.warehouseId)).size,
        minPrice: offers.length ? Math.min(...offers.map((o) => o.price)) : null,
        maxPrice: offers.length ? Math.max(...offers.map((o) => o.price)) : null,
        lowOffers: offers.filter((o) => o.availability === "low_stock").length,
        outOffers: offers.filter((o) => o.availability === "out_of_stock").length,
        requestedQuantity: related.reduce(
          (sum, order) =>
            sum +
            order.items
              .filter((item) => item.medicineId === medicine.id)
              .reduce((itemSum, item) => itemSum + item.quantity, 0),
          0,
        ),
        orders: related.length,
      },
      relatedSupplyOrders: related.map((o) => ({
        id: o.id,
        orderNumber: o.orderNumber,
        status: o.status,
        statusLabel: SUPPLY_STATUS_LABEL[o.status] ?? o.status,
        total: o.total,
        createdAt: o.createdAt,
        warehouse: pharmacistWarehouses.find((w) => w.id === o.warehouseId)?.nameAr ?? o.warehouseId,
      })),
    };
  }

  async getCategories() {
    await tick();
    requirePermission(PERMISSIONS.CATEGORIES_VIEW);
    const state = readAdminState();
    return state.categories.map((category) => ({
      ...category,
      medicineCount: pharmacistMedicines.filter((m) => m.category === category.id).length,
    }));
  }

  async createCategory(payload) {
    await tick();
    const session = requirePermission(PERMISSIONS.CATEGORIES_MANAGE);
    const label = String(payload.label ?? "").trim();
    const labelEn = String(payload.labelEn ?? "").trim();
    if (!label) throw new Error("اسم التصنيف مطلوب.");
    if (!labelEn) throw new Error("الاسم الإنجليزي مطلوب.");
    const state = readAdminState();
    if (
      state.categories.some(
        (c) =>
          c.label.trim().toLowerCase() === label.toLowerCase() ||
          c.labelEn.trim().toLowerCase() === labelEn.toLowerCase(),
      )
    ) {
      throw new Error("التصنيف موجود بالفعل.");
    }
    const id = `cat-${Date.now()}`;
    return writeAdminState((draft) => {
      draft.categories.push({
        id,
        label,
        labelEn,
        description: String(payload.description ?? "").trim(),
        isActive: true,
        createdAt: now(),
        updatedAt: now(),
        isDemo: true,
      });
      pushAudit(draft, session, {
        action: "category.create",
        actionLabel: "إضافة تصنيف",
        entityType: "category",
        entityId: id,
        entityLabel: label,
        detail: "إنشاء تصنيف تجريبي جديد.",
      });
      return draft;
    }).categories.find((c) => c.id === id);
  }

  async updateCategory(id, payload) {
    await tick();
    const session = requirePermission(PERMISSIONS.CATEGORIES_MANAGE);
    const label = String(payload.label ?? "").trim();
    const labelEn = String(payload.labelEn ?? "").trim();
    if (!label || !labelEn) throw new Error("الاسم العربي والإنجليزي مطلوبان.");
    const state = readAdminState();
    if (!state.categories.some((c) => c.id === id)) throw new Error("التصنيف غير موجود.");
    if (
      state.categories.some(
        (c) =>
          c.id !== id &&
          (c.label.trim().toLowerCase() === label.toLowerCase() ||
            c.labelEn.trim().toLowerCase() === labelEn.toLowerCase()),
      )
    ) {
      throw new Error("اسم التصنيف مستخدم بالفعل.");
    }
    return writeAdminState((draft) => {
      const target = draft.categories.find((c) => c.id === id);
      target.label = label;
      target.labelEn = labelEn;
      target.description = String(payload.description ?? "").trim();
      target.updatedAt = now();
      pushAudit(draft, session, {
        action: "category.update",
        actionLabel: "تعديل تصنيف",
        entityType: "category",
        entityId: id,
        entityLabel: label,
        detail: "تحديث بيانات تصنيف تجريبي.",
      });
      return draft;
    }).categories.find((c) => c.id === id);
  }

  async toggleCategory(id) {
    await tick();
    const session = requirePermission(PERMISSIONS.CATEGORIES_MANAGE);
    const state = readAdminState();
    if (!state.categories.some((c) => c.id === id)) throw new Error("التصنيف غير موجود.");
    return writeAdminState((draft) => {
      const target = draft.categories.find((c) => c.id === id);
      target.isActive = !target.isActive;
      target.updatedAt = now();
      pushAudit(draft, session, {
        action: "category.status",
        actionLabel: target.isActive ? "تفعيل تصنيف" : "تعطيل تصنيف",
        entityType: "category",
        entityId: target.id,
        entityLabel: target.label,
        detail: target.isActive ? "تفعيل تصنيف تجريبي." : "تعطيل تصنيف تجريبي (بيانات عرض).",
      });
      return draft;
    }).categories.find((c) => c.id === id);
  }

  async getOrders({ kind = "supply", ...filters } = {}) {
    await tick();
    requirePermission(PERMISSIONS.ORDERS_VIEW);
    const state = readAdminState();
    const { page, pageSize } = pageParams(filters);

    if (kind === "patient") {
      const all = patientOrders()
        .map(enrichPatientOrder)
        .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
      const rows = filterOrders(all, filters);
      return {
        kind,
        ...paginate(rows, page, pageSize),
        counts: {
          all: all.length,
          ...countBy(all, "status"),
          pendingDecision: all.filter((o) => o.pharmacyDecision === "pending").length,
        },
        totalValue: all.reduce((sum, o) => sum + o.total, 0),
        statusOptions: Object.entries(PATIENT_STATUS_LABEL).map(([value, label]) => ({ value, label })),
      };
    }

    const all = supplyOrders()
      .map((o) => enrichSupplyOrder(o, state))
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
    const rows = filterOrders(all, filters);
    return {
      kind: "supply",
      ...paginate(rows, page, pageSize),
      counts: {
        all: all.length,
        ...countBy(all, "status"),
        pendingDecision: all.filter((o) => ["pending", "under_review"].includes(o.status)).length,
      },
      totalValue: all.reduce((sum, o) => sum + o.total, 0),
      statusOptions: Object.entries(SUPPLY_STATUS_LABEL).map(([value, label]) => ({ value, label })),
    };
  }

  async getOrder(kind, id) {
    await tick();
    requirePermission(PERMISSIONS.ORDERS_VIEW);
    const state = readAdminState();
    if (kind === "patient") {
      return enrichPatientOrder(patientOrders().find((o) => o.id === id || o.orderNumber === id));
    }
    return enrichSupplyOrder(
      supplyOrders().find((o) => o.id === id || o.orderNumber === id),
      state,
    );
  }

  async getActivity(filters = {}) {
    await tick();
    requirePermission(PERMISSIONS.ACTIVITY_VIEW);
    const state = readAdminState();
    const full = buildActivity(state, supplyOrders(), patientOrders());
    let rows = full;
    const q = String(filters.q ?? "").trim().toLowerCase();
    if (q) {
      rows = rows.filter((entry) =>
        [entry.actionLabel, entry.actorName, entry.actor, entry.entityLabel, entry.detail]
          .join(" ")
          .toLowerCase()
          .includes(q),
      );
    }
    if (filters.entityType) rows = rows.filter((entry) => entry.entityType === filters.entityType);
    if (filters.action) rows = rows.filter((entry) => entry.action === filters.action);
    if (filters.dateFrom) rows = rows.filter((entry) => dateOnly(entry.at) >= filters.dateFrom);
    if (filters.dateTo) rows = rows.filter((entry) => dateOnly(entry.at) <= filters.dateTo);
    rows = [...rows].sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
    const { page, pageSize } = pageParams(filters);
    return {
      ...paginate(rows, page, pageSize),
      retentionDays: state.settings.activityRetentionDays,
      actions: [...new Map(full.map((entry) => [entry.action, { action: entry.action, label: entry.actionLabel }])).values()],
      entityTypes: [...new Set(full.map((entry) => entry.entityType))],
      counts: { all: full.length },
    };
  }

  async exportActivityCsv(filters = {}) {
    await tick();
    const session = requirePermission(PERMISSIONS.ACTIVITY_EXPORT);
    const result = await this.getActivity({ ...filters, page: 1, pageSize: 500 });
    const header = ["ID", "التاريخ", "الإجراء", "المستخدم", "الكيان", "رقم الكيان", "التفاصيل"];
    const lines = result.items.map((entry) =>
      [
        entry.id,
        new Date(entry.at).toISOString(),
        entry.actionLabel,
        entry.actorName,
        entry.entityType,
        entry.entityId,
        entry.detail,
      ]
        .map(csvEscape)
        .join(","),
    );
    return {
      filename: `maros-admin-activity-${session.adminRole}.csv`,
      content: `\uFEFF${[header.map(csvEscape).join(","), ...lines].join("\r\n")}`,
    };
  }

  async getNotifications(filters = {}) {
    await tick();
    requirePermission(PERMISSIONS.NOTIFICATIONS_VIEW);
    const state = syncAdminNotifications();
    const all = notifyView(state);
    let rows = all;
    const q = String(filters.q ?? "").trim().toLowerCase();
    if (filters.type) rows = rows.filter((n) => n.type === filters.type);
    if (filters.unread === "true" || filters.unread === true) rows = rows.filter((n) => !n.read);
    if (q) rows = rows.filter((n) => [n.title, n.body].join(" ").toLowerCase().includes(q));
    return {
      items: rows,
      total: rows.length,
      unread: rows.filter((n) => !n.read).length,
      counts: { all: all.length, ...countBy(all, "type") },
    };
  }

  async markNotificationAsRead(id) {
    await tick();
    requirePermission(PERMISSIONS.NOTIFICATIONS_VIEW);
    writeAdminState((draft) => {
      draft.reads[id] = true;
      return draft;
    });
  }

  async markAllNotificationsAsRead() {
    await tick();
    requirePermission(PERMISSIONS.NOTIFICATIONS_VIEW);
    writeAdminState((draft) => {
      draft.notifications.forEach((n) => {
        draft.reads[n.id] = true;
      });
      return draft;
    });
  }

  async getSettings() {
    await tick();
    requirePermission(PERMISSIONS.SETTINGS_VIEW);
    return readAdminState().settings;
  }

  async updateSettings(payload) {
    await tick();
    const session = requirePermission(PERMISSIONS.SETTINGS_MANAGE);
    const platformName = String(payload.platformName ?? "").trim();
    const supportEmail = String(payload.supportEmail ?? "").trim();
    const platformNotice = String(payload.platformNotice ?? "").trim();
    const days = Number(payload.activityRetentionDays);
    if (!platformName) throw new Error("اسم المنصة مطلوب.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(supportEmail)) throw new Error("بريد الدعم غير صالح.");
    if (!Number.isInteger(days) || days < 7 || days > 3650) {
      throw new Error("مدة الاحتفاظ يجب أن تكون بين 7 و3650 يومًا.");
    }
    if (platformNotice.length > 500) throw new Error("الملاحظة أطول من الحد المسموح.");
    return writeAdminState((draft) => {
      draft.settings = {
        ...draft.settings,
        platformName,
        supportEmail,
        platformNotice,
        activityRetentionDays: days,
        updatedAt: now(),
      };
      pushAudit(draft, session, {
        action: "settings.update",
        actionLabel: "تحديث إعدادات المنصة",
        entityType: "settings",
        entityId: "platform",
        entityLabel: "إعدادات المنصة",
        detail: "تحديث إعدادات تجريبية (متاح لمدير المنصة الأعلى).",
      });
      return draft;
    }).settings;
  }

  async resetAdminDemo() {
    await tick();
    requirePermission(PERMISSIONS.SETTINGS_MANAGE);
    resetAdminState();
  }

  // ============================================================================
  // Roles
  // ============================================================================

  async getAvailablePermissions() {
    await tick();
    return AVAILABLE_PERMISSIONS;
  }

  async getRoles() {
    await tick();
    const state = readAdminState();
    const userCounts = countBy(state.users, "adminRole");
    return state.roles.map((role) => ({
      ...role,
      userCount: userCounts[role.id] ?? 0,
    }));
  }

  async createRole(payload) {
    await tick();
    const session = requirePermission(PERMISSIONS.ROLES_MANAGE);
    const name = String(payload.name ?? "").trim();
    const description = String(payload.description ?? "").trim();
    const permissionIds = Array.isArray(payload.permissionIds) ? payload.permissionIds : [];
    if (!name) throw new Error("اسم الدور مطلوب.");
    if (!permissionIds.length) throw new Error("يجب اختيار صلاحية واحدة على الأقل.");
    const state = readAdminState();
    if (state.roles.some((r) => r.name.trim().toLowerCase() === name.toLowerCase())) {
      throw new Error("الدور موجود بالفعل.");
    }
    const id = `role-${Date.now()}`;
    return writeAdminState((draft) => {
      draft.roles.push({
        id,
        name,
        nameAr: name,
        description,
        permissionIds,
        userCount: 0,
        isSystem: false,
        createdAt: now(),
        updatedAt: now(),
        isDemo: true,
      });
      pushAudit(draft, session, {
        action: "role.create",
        actionLabel: "إضافة دور",
        entityType: "role",
        entityId: id,
        entityLabel: name,
        detail: "إنشاء دور إداري تجريبي جديد.",
      });
      return draft;
    }).roles.find((r) => r.id === id);
  }

  async updateRolePermissions(roleId, permissionIds) {
    await tick();
    const session = requirePermission(PERMISSIONS.ROLES_MANAGE);
    const state = readAdminState();
    const role = state.roles.find((r) => r.id === roleId);
    if (!role) throw new Error("الدور غير موجود.");
    if (role.isSystem) throw new Error("لا يمكن تعديل الصلاحيات لنظام دور محمي.");
    if (!Array.isArray(permissionIds) || !permissionIds.length) {
      throw new Error("يجب اختيار صلاحية واحدة على الأقل.");
    }
    return writeAdminState((draft) => {
      const target = draft.roles.find((r) => r.id === roleId);
      target.permissionIds = permissionIds;
      target.updatedAt = now();
      pushAudit(draft, session, {
        action: "role.update",
        actionLabel: "تعديل صلاحيات دور",
        entityType: "role",
        entityId: target.id,
        entityLabel: target.name,
        detail: "تحديث صلاحيات دور إداري تجريبي.",
      });
      return draft;
    }).roles.find((r) => r.id === roleId);
  }

  async deleteRole(roleId) {
    await tick();
    const session = requirePermission(PERMISSIONS.ROLES_MANAGE);
    const state = readAdminState();
    const role = state.roles.find((r) => r.id === roleId);
    if (!role) throw new Error("الدور غير موجود.");
    if (role.isSystem) throw new Error("لا يمكن حذف دور النظام المحمي.");
    const usersWithRole = state.users.filter((u) => u.adminRole === role.id.replace("role-", ""));
    if (usersWithRole.length) {
      throw new Error("لا يمكن حذف دور مرتبط بمستخدمين.");
    }
    return writeAdminState((draft) => {
      draft.roles = draft.roles.filter((r) => r.id !== roleId);
      pushAudit(draft, session, {
        action: "role.delete",
        actionLabel: "حذف دور",
        entityType: "role",
        entityId: roleId,
        entityLabel: role.name,
        detail: "حذف دور إداري تجريبي.",
      });
      return draft;
    });
  }

  // ============================================================================
  // Approvals
  // ============================================================================

  async getPendingPharmacies() {
    await tick();
    const state = readAdminState();
    return state.pharmacies.filter((p) => p.status === "pending").map((p) => ({
      ...p,
      documents: ["ترخيص مزاولة", "سجل تجاري", "بطاقة ضريبية"],
    }));
  }

  async getPendingWarehouses() {
    await tick();
    const state = readAdminState();
    return state.warehouses.filter((w) => w.status === "pending").map((w) => ({
      ...w,
      documents: ["رخصة مخزن", "بطاقة ضريبية", "عقد إيجار"],
    }));
  }

  async approvePharmacy(id) {
    await tick();
    const session = requirePermission(PERMISSIONS.PHARMACIES_APPROVE);
    const state = readAdminState();
    const pharmacy = state.pharmacies.find((p) => p.id === id);
    if (!pharmacy) throw new Error("الصيدلية غير موجودة.");
    if (pharmacy.status !== "pending") throw new Error("الصيدلية ليست قيد الانتظار.");
    return writeAdminState((draft) => {
      const target = draft.pharmacies.find((p) => p.id === id);
      target.status = "active";
      target.updatedAt = now();
      pushAudit(draft, session, {
        action: "pharmacy.approve",
        actionLabel: "اعتماد صيدلية",
        entityType: "pharmacy",
        entityId: target.id,
        entityLabel: target.name,
        detail: "اعتماد صيدلية تجريبية بعد مراجعة المستندات.",
      });
      return draft;
    }).pharmacies.find((p) => p.id === id);
  }

  async rejectPharmacy(id, reason) {
    await tick();
    const session = requirePermission(PERMISSIONS.PHARMACIES_APPROVE);
    const state = readAdminState();
    const pharmacy = state.pharmacies.find((p) => p.id === id);
    if (!pharmacy) throw new Error("الصيدلية غير موجودة.");
    if (pharmacy.status !== "pending") throw new Error("الصيدلية ليست قيد الانتظار.");
    return writeAdminState((draft) => {
      const target = draft.pharmacies.find((p) => p.id === id);
      target.status = "rejected";
      target.updatedAt = now();
      pushAudit(draft, session, {
        action: "pharmacy.reject",
        actionLabel: "رفض صيدلية",
        entityType: "pharmacy",
        entityId: target.id,
        entityLabel: target.name,
        detail: `رفض الاعتماد: ${reason ?? "بدون سبب"} (بيانات تجريبية).`,
      });
      return draft;
    }).pharmacies.find((p) => p.id === id);
  }

  async approveWarehouse(id) {
    await tick();
    const session = requirePermission(PERMISSIONS.WAREHOUSES_APPROVE);
    const state = readAdminState();
    const warehouse = state.warehouses.find((w) => w.id === id);
    if (!warehouse) throw new Error("المخزن غير موجود.");
    if (warehouse.status !== "pending") throw new Error("المخزن ليس قيد الانتظار.");
    return writeAdminState((draft) => {
      const target = draft.warehouses.find((w) => w.id === id);
      target.status = "active";
      target.updatedAt = now();
      pushAudit(draft, session, {
        action: "warehouse.approve",
        actionLabel: "اعتماد مخزن",
        entityType: "warehouse",
        entityId: target.id,
        entityLabel: target.nameAr,
        detail: "اعتماد مخزن تجريبي بعد مراجعة المستندات.",
      });
      return draft;
    }).warehouses.find((w) => w.id === id);
  }

  async rejectWarehouse(id, reason) {
    await tick();
    const session = requirePermission(PERMISSIONS.WAREHOUSES_APPROVE);
    const state = readAdminState();
    const warehouse = state.warehouses.find((w) => w.id === id);
    if (!warehouse) throw new Error("المخزن غير موجود.");
    if (warehouse.status !== "pending") throw new Error("المخزن ليس قيد الانتظار.");
    return writeAdminState((draft) => {
      const target = draft.warehouses.find((w) => w.id === id);
      target.status = "rejected";
      target.updatedAt = now();
      pushAudit(draft, session, {
        action: "warehouse.reject",
        actionLabel: "رفض مخزن",
        entityType: "warehouse",
        entityId: target.id,
        entityLabel: target.nameAr,
        detail: `رفض الاعتماد: ${reason ?? "بدون سبب"} (بيانات تجريبية).`,
      });
      return draft;
    }).warehouses.find((w) => w.id === id);
  }

  // ============================================================================
  // Platform Offers
  // ============================================================================

  async getPlatformOffers(filters = {}) {
    await tick();
    const state = readAdminState();
    const q = String(filters.q ?? "").trim().toLowerCase();
    let rows = state.platformOffers;
    if (q) {
      rows = rows.filter((o) => [o.title, o.titleAr, o.description].join(" ").toLowerCase().includes(q));
    }
    if (filters.status) rows = rows.filter((o) => o.status === filters.status);
    rows = [...rows].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
    return rows;
  }

  async getPlatformOfferById(id) {
    await tick();
    const state = readAdminState();
    return state.platformOffers.find((o) => o.id === id) ?? null;
  }

  async createPlatformOffer(payload) {
    await tick();
    const session = requirePermission(PERMISSIONS.PLATFORM_OFFERS_MANAGE);
    const title = String(payload.title ?? "").trim();
    const titleAr = String(payload.titleAr ?? title).trim();
    const type = payload.type;
    const value = Number(payload.value);
    const minOrderValue = Number(payload.minOrderValue ?? 0);
    const maxDiscount = payload.maxDiscount ? Number(payload.maxDiscount) : null;
    const startDate = payload.startDate;
    const endDate = payload.endDate;
    const status = payload.status || "draft";
    if (!title) throw new Error("اسم العرض مطلوب.");
    if (!type) throw new Error("نوع العرض مطلوب.");
    if (!Number.isFinite(value) || value <= 0) throw new Error("قيمة العرض يجب أن تكون أكبر من صفر.");
    if (!startDate || !endDate) throw new Error("تاريخ البداية والنهاية مطلوبان.");
    const state = readAdminState();
    const id = `off-platform-${Date.now()}`;
    return writeAdminState((draft) => {
      draft.platformOffers.push({
        id,
        title,
        titleAr,
        type,
        value,
        minOrderValue,
        maxDiscount,
        startDate,
        endDate,
        status,
        usageCount: 0,
        usageLimit: Number(payload.usageLimit ?? 0) || null,
        applicableTo: payload.applicableTo || "all",
        medicineIds: Array.isArray(payload.medicineIds) ? payload.medicineIds : [],
        pharmacyIds: Array.isArray(payload.pharmacyIds) ? payload.pharmacyIds : [],
        warehouseIds: Array.isArray(payload.warehouseIds) ? payload.warehouseIds : [],
        categoryIds: Array.isArray(payload.categoryIds) ? payload.categoryIds : [],
        description: String(payload.description ?? "").trim(),
        createdAt: now(),
        updatedAt: now(),
        isDemo: true,
      });
      pushAudit(draft, session, {
        action: "platform.offer.create",
        actionLabel: "إضافة عرض منصة",
        entityType: "platform_offer",
        entityId: id,
        entityLabel: title,
        detail: "إنشاء عرض منصة تجريبي جديد.",
      });
      return draft;
    }).platformOffers.find((o) => o.id === id);
  }

  async togglePlatformOffer(id) {
    await tick();
    const session = requirePermission(PERMISSIONS.PLATFORM_OFFERS_MANAGE);
    const state = readAdminState();
    const offer = state.platformOffers.find((o) => o.id === id);
    if (!offer) throw new Error("العرض غير موجود.");
    const next = offer.status === "active" ? "expired" : "active";
    return writeAdminState((draft) => {
      const target = draft.platformOffers.find((o) => o.id === id);
      target.status = next;
      target.updatedAt = now();
      pushAudit(draft, session, {
        action: "platform.offer.toggle",
        actionLabel: "تفعيل/تعطيل عرض منصة",
        entityType: "platform_offer",
        entityId: target.id,
        entityLabel: target.title,
        detail: `تغيير حالة العرض إلى ${next} (بيانات تجريبية).`,
      });
      return draft;
    }).platformOffers.find((o) => o.id === id);
  }

  async deletePlatformOffer(id) {
    await tick();
    const session = requirePermission(PERMISSIONS.PLATFORM_OFFERS_MANAGE);
    const state = readAdminState();
    const offer = state.platformOffers.find((o) => o.id === id);
    if (!offer) throw new Error("العرض غير موجود.");
    return writeAdminState((draft) => {
      draft.platformOffers = draft.platformOffers.filter((o) => o.id !== id);
      pushAudit(draft, session, {
        action: "platform.offer.delete",
        actionLabel: "حذف عرض منصة",
        entityType: "platform_offer",
        entityId: id,
        entityLabel: offer.title,
        detail: "حذف عرض منصة تجريبي.",
      });
      return draft;
    });
  }

  // ============================================================================
  // Analytics
  // ============================================================================

  async getAnalytics() {
    await tick();
    const state = readAdminState();
    const supply = supplyOrders();
    const patient = patientOrders();
    const usersByRole = countBy(state.users, "role");
    const pharmaciesByStatus = countBy(state.pharmacies, "status");
    const warehousesByStatus = countBy(state.warehouses, "status");

    const months = monthSeries();
    const ordersByMonth = months.map((month) => ({
      month,
      patient: patient.filter((o) => monthKey(o.createdAt) === month).length,
      supply: supply.filter((o) => monthKey(o.createdAt) === month).length,
    }));

    const patientOrderValue = patient.reduce((sum, o) => sum + o.total, 0);
    const supplyOrderValue = supply.reduce((sum, o) => sum + o.total, 0);

    const topPharmacies = [...state.pharmacies]
      .sort((a, b) => b.userCount - a.userCount)
      .slice(0, 10)
      .map((p) => ({
        name: p.name,
        orders: p.usersCount || 0,
        status: p.status,
      }));

    const topWarehouses = [...state.warehouses]
      .sort((a, b) => b.usersCount - a.usersCount)
      .slice(0, 10)
      .map((w) => ({
        name: w.nameAr || w.name,
        orders: w.usersCount || 0,
        status: w.status,
      }));

    const usersByMonth = months.map((month) => ({
      month,
      count: state.users.filter((u) => monthKey(u.createdAt) === month).length,
    }));

    return {
      metrics: {
        totalOrders: patient.length + supply.length,
        totalSales: patientOrderValue + supplyOrderValue,
        activeUsers: state.users.filter((u) => u.status === "active").length,
        approvedPharmacies: state.pharmacies.filter((p) => p.status === "active").length,
        pendingPharmacies: state.pharmacies.filter((p) => p.status === "pending").length,
        activeWarehouses: state.warehouses.filter((w) => w.status === "active").length,
      },
      charts: {
        months,
        ordersByMonth,
        usersByMonth,
      },
      tables: {
        topPharmacies,
        topWarehouses,
        usersByRole: Object.entries(usersByRole).map(([role, count]) => ({
          role: ROLE_LABEL[role] ?? role,
          count,
        })),
        pharmaciesByStatus: Object.entries(pharmaciesByStatus).map(([status, count]) => ({
          status: ADMIN_STATUS_LABEL[status] ?? status,
          count,
        })),
        warehousesByStatus: Object.entries(warehousesByStatus).map(([status, count]) => ({
          status: ADMIN_STATUS_LABEL[status] ?? status,
          count,
        })),
      },
    };
  }
}
