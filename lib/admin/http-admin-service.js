/**
 * Real-API adapter for Admin portal using DawaLink Backend.
 * Uses the same backend API base URL with JWT authentication.
 */

const API_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "";
const DATA_MODE = process.env.NEXT_PUBLIC_DATA_MODE ?? "mock";

// Token storage
const TOKEN_KEY = "maros-admin-token";

function getToken() {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_KEY);
}

function setToken(token) {
  if (typeof window !== "undefined") {
    localStorage.setItem(TOKEN_KEY, token);
  }
}

function clearToken() {
  if (typeof window !== "undefined") {
    localStorage.removeItem(TOKEN_KEY);
  }
}

async function request(path, options = {}) {
  const token = getToken();
  const headers = {
    "Content-Type": "application/json",
    ...(options.headers ?? {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_URL.replace(/\/$/, "")}${path}`, {
    credentials: "include",
    headers,
    ...options,
  });

  if (!response.ok) {
    let errorMessage = `API request failed (${response.status})`;
    try {
      const errorData = await response.json();
      errorMessage = errorData.message || errorMessage;
    } catch {
      // Ignore JSON parse errors
    }
    throw new Error(errorMessage);
  }

  if (response.status === 204) {
    return null;
  }

  return response.json();
}

const notMapped = (name) => () => {
  throw new Error(`HttpAdminService.${name} needs a real endpoint mapping.`);
};

export class HttpAdminService {
  // ============================================================================
  // Authentication
  // ============================================================================

  async getSession() {
    try {
      return await request("/auth/me");
    } catch {
      return null;
    }
  }

  async login(email, password) {
    const response = await request("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    if (response.token) {
      setToken(response.token);
    }
    return response.user || response;
  }

  async logout() {
    await request("/auth/logout", { method: "POST" }).catch(() => {});
    clearToken();
  }

  // ============================================================================
  // Dashboard
  // ============================================================================

  async getDashboard() {
    const response = await request("/admin/dashboard");
    return {
      metrics: {
        totalUsers: response.patients + response.pharmacists + response.warehouseManagers,
        activeUsers: response.patients + response.pharmacists + response.warehouseManagers,
        pendingUsers: 0,
        suspendedUsers: 0,
        totalPatients: response.patients,
        totalPharmacists: response.pharmacists,
        totalWarehouseUsers: response.warehouseManagers,
        totalAdmins: 0,
        totalPharmacies: response.activePharmacies + 0,
        activePharmacies: response.activePharmacies,
        pendingPharmacies: 0,
        totalWarehouses: response.activeWarehouses + 0,
        activeWarehouses: response.activeWarehouses,
        pendingWarehouses: 0,
        totalMedicines: response.activeMedicines,
        duplicateMedicines: 0,
        unavailableMedicines: 0,
        lowStockOffers: 0,
        outOfStockOffers: response.syntheticPharmacyInventoryLines + response.syntheticWarehouseInventoryLines,
        totalPatientOrders: 0,
        pendingPatientOrders: 0,
        totalSupplyOrders: 0,
        pendingSupplyOrders: 0,
        completedPatientOrders: 0,
        completedSupplyOrders: 0,
        rejectedPatientOrders: 0,
        rejectedSupplyOrders: 0,
        patientOrderValue: 0,
        supplyOrderValue: 0,
        totalOrderValue: 0,
        activeCategories: 0,
        totalCategories: 0,
      },
      settingsNotice: "",
      charts: {
        months: [],
        userRegistrations: [],
        ordersByMonth: [],
        supplyStatus: [],
        patientStatus: [],
        roles: [],
        topWarehouses: [],
        pharmaciesByStatus: [],
      },
      latestSupplyOrders: [],
      latestPatientOrders: [],
      alerts: [],
      recentActivity: [],
    };
  }

  // ============================================================================
  // User Management
  // ============================================================================

  async getUsers(filters = {}) {
    const response = await request("/admin/users");
    const { q, role, status, page = 1, pageSize = 12 } = filters;
    let rows = response.items || [];

    if (q) {
      const query = q.toLowerCase();
      rows = rows.filter(u => [u.fullName, u.email, u.phone].join(" ").toLowerCase().includes(query));
    }
    if (role) rows = rows.filter(u => u.role === role);
    if (status) rows = rows.filter(u => (u.isActive ? "active" : "suspended") === status);

    rows.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));

    const total = rows.length;
    const pages = Math.max(1, Math.ceil(total / pageSize));
    const safePage = Math.min(page, pages);
    const items = rows.slice((safePage - 1) * pageSize, safePage * pageSize).map(u => ({
      id: String(u.id),
      name: u.fullName,
      email: u.email,
      phone: u.phone,
      role: u.role,
      status: u.isActive ? "active" : "suspended",
      createdAt: u.createdAt,
      linkedLabel: u.role === "pharmacist" ? u.pharmacies?.[0]?.name : u.role === "warehouse_manager" ? u.warehouses?.[0]?.name : "",
    }));

    return {
      items,
      total,
      page: safePage,
      pages,
      pageSize,
      counts: { all: total, active: rows.filter(u => u.isActive).length, suspended: rows.filter(u => !u.isActive).length },
      roles: { all: total, ...rows.reduce((acc, u) => { acc[u.role] = (acc[u.role] || 0) + 1; return acc; }, {}) },
    };
  }

  async getUser(id) {
    const response = await request("/admin/users");
    const user = (response.items || []).find(u => String(u.id) === String(id) || u.email === id);
    if (!user) return null;

    return {
      user: {
        id: String(user.id),
        name: user.fullName,
        email: user.email,
        phone: user.phone,
        role: user.role,
        status: user.isActive ? "active" : "suspended",
        createdAt: user.createdAt,
        linkedId: "",
        pharmacyId: user.pharmacies?.[0]?.id,
        warehouseId: user.warehouses?.[0]?.id,
      },
      linked: null,
      orders: { patient: [], supply: [] },
      stats: { patientOrders: 0, supplyOrders: 0, patientValue: 0, supplyValue: 0 },
      activity: [],
    };
  }

  async updateUserStatus(id, status) {
    await request(`/admin/users/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ isActive: status === "active" }),
    });
    return { id, status };
  }

  // ============================================================================
  // Pharmacy Management
  // ============================================================================

  async getPharmacies(filters = {}) {
    const response = await request("/admin/pharmacies");
    const { q, status, page = 1, pageSize = 12 } = filters;
    let rows = response.items || [];

    if (q) {
      const query = q.toLowerCase();
      rows = rows.filter(p => [p.name, p.city, p.address].join(" ").toLowerCase().includes(query));
    }
    if (status) rows = rows.filter(p => (p.is_active ? "active" : "suspended") === status);

    rows.sort((a, b) => a.name.localeCompare(b.name, "ar"));

    const total = rows.length;
    const pages = Math.max(1, Math.ceil(total / pageSize));
    const safePage = Math.min(page, pages);
    const items = rows.slice((safePage - 1) * pageSize, safePage * pageSize).map(p => ({
      id: String(p.id),
      name: p.name,
      nameAr: p.name,
      area: p.city,
      ownerName: "",
      licenseNumber: "",
      email: "",
      status: p.is_active ? "active" : "suspended",
      usersCount: 0,
      patientOrders: 0,
      supplyOrders: 0,
    }));

    return {
      items,
      total,
      page: safePage,
      pages,
      pageSize,
      counts: { all: total, active: rows.filter(p => p.is_active).length, suspended: rows.filter(p => !p.is_active).length },
    };
  }

  async getPharmacy(id) {
    const response = await request(`/admin/pharmacies`);
    const pharmacy = (response.items || []).find(p => String(p.id) === String(id));
    if (!pharmacy) return null;

    return {
      pharmacy: {
        id: String(pharmacy.id),
        name: pharmacy.name,
        nameAr: pharmacy.name,
        area: pharmacy.city,
        ownerName: "",
        licenseNumber: "",
        email: "",
        status: pharmacy.is_active ? "active" : "suspended",
      },
      users: [],
      orders: { patient: [], supply: [] },
      stats: { patientOrders: 0, supplyOrders: 0, value: 0 },
      activity: [],
    };
  }

  async updatePharmacyStatus(id, status) {
    await request(`/admin/pharmacies/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ isActive: status === "active" }),
    });
    return { id, status };
  }

  // ============================================================================
  // Warehouse Management
  // ============================================================================

  async getWarehouses(filters = {}) {
    const response = await request("/admin/warehouses");
    const { q, status, page = 1, pageSize = 12 } = filters;
    let rows = response.items || [];

    if (q) {
      const query = q.toLowerCase();
      rows = rows.filter(w => [w.name, w.nameAr, w.city, w.address].join(" ").toLowerCase().includes(query));
    }
    if (status) rows = rows.filter(w => (w.is_active ? "active" : "suspended") === status);

    rows.sort((a, b) => (a.nameAr || a.name).localeCompare(b.nameAr || b.name, "ar"));

    const total = rows.length;
    const pages = Math.max(1, Math.ceil(total / pageSize));
    const safePage = Math.min(page, pages);
    const items = rows.slice((safePage - 1) * pageSize, safePage * pageSize).map(w => ({
      id: String(w.id),
      name: w.nameAr || w.name,
      nameAr: w.nameAr || w.name,
      area: w.city,
      ownerName: "",
      licenseNumber: "",
      email: "",
      status: w.is_active ? "active" : "suspended",
      usersCount: 0,
      supplyOrders: 0,
      supplyOrderValue: 0,
    }));

    return {
      items,
      total,
      page: safePage,
      pages,
      pageSize,
      counts: { all: total, active: rows.filter(w => w.is_active).length, suspended: rows.filter(w => !w.is_active).length },
    };
  }

  async getWarehouse(id) {
    const response = await request("/admin/warehouses");
    const warehouse = (response.items || []).find(w => String(w.id) === String(id));
    if (!warehouse) return null;

    return {
      warehouse: {
        id: String(warehouse.id),
        name: warehouse.nameAr || warehouse.name,
        nameAr: warehouse.nameAr || warehouse.name,
        area: warehouse.city,
        ownerName: "",
        licenseNumber: "",
        email: "",
        status: warehouse.is_active ? "active" : "suspended",
      },
      users: [],
      orders: { supply: [] },
      offers: 0,
      stats: { supplyOrders: 0, value: 0 },
      activity: [],
    };
  }

  async updateWarehouseStatus(id, status) {
    await request(`/admin/warehouses/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ isActive: status === "active" }),
    });
    return { id, status };
  }

  // ============================================================================
  // Medicine Catalog
  // ============================================================================

  async getCatalog(filters = {}) {
    const { q, category, duplicates, page = 1, pageSize = 12 } = filters;
    const params = new URLSearchParams();
    if (q) params.set("search", q);
    params.set("page", page.toString());
    params.set("limit", pageSize.toString());

    const response = await request(`/admin/medicines?${params.toString()}`);
    let rows = (response.items || []).map(m => ({
      id: String(m.id),
      name: m.name_en,
      nameAr: m.name_ar,
      activeIngredient: m.generic_name || "",
      strength: m.strength || "",
      form: m.dosage_form || "أقراص",
      category: "other",
      categoryLabel: "",
      offers: 0,
      warehouses: 0,
      minPrice: 0,
      maxPrice: 0,
      totalAvailable: 0,
      lowOffers: 0,
      outOffers: 0,
      duplicateName: false,
      duplicateNameOf: [],
      sharedIngredient: false,
      sharedIngredientOf: [],
    }));

    if (duplicates === "all") {
      rows = rows.filter(m => m.duplicateName || m.sharedIngredient);
    } else if (duplicates === "shared") {
      rows = rows.filter(m => m.sharedIngredient);
    }

    rows.sort((a, b) => a.nameAr.localeCompare(b.nameAr, "ar"));

    const total = rows.length;
    const pages = Math.max(1, Math.ceil(total / pageSize));
    const safePage = Math.min(page, pages);
    const items = rows.slice((safePage - 1) * pageSize, safePage * pageSize);

    return {
      items,
      total,
      page: safePage,
      pages,
      pageSize,
      counts: { all: total, duplicates: 0, unavailable: 0 },
    };
  }

  async getMedicine(id) {
    const response = await request(`/admin/medicines/${id}`);
    return {
      medicine: {
        id: String(response.id),
        name: response.name_en,
        nameAr: response.name_ar,
        activeIngredient: response.generic_name || "",
        strength: response.strength || "",
        form: response.dosage_form || "أقراص",
        category: "other",
        categoryLabel: "",
        duplicateName: false,
        duplicateNameOf: [],
        sharedIngredient: false,
        sharedIngredientOf: [],
      },
      offers: [],
      stats: { offers: 0, warehouses: 0, minPrice: 0, maxPrice: 0, lowOffers: 0, outOffers: 0, requestedQuantity: 0, orders: 0 },
      relatedSupplyOrders: [],
    };
  }

  async getCategories() {
    return [
      { id: "pain", label: "مسكنات وخافض حرارة", labelEn: "Pain & Fever", medicineCount: 0, isActive: true },
      { id: "cold", label: "برد وحساسية", labelEn: "Cold & Allergy", medicineCount: 0, isActive: true },
      { id: "stomach", label: "معدة وهضم", labelEn: "Stomach & Digestion", medicineCount: 0, isActive: true },
      { id: "heart", label: "قلب وضغط", labelEn: "Heart & Blood Pressure", medicineCount: 0, isActive: true },
      { id: "antibiotic", label: "مضادات حيوية", labelEn: "Antibiotics", medicineCount: 0, isActive: true },
      { id: "vitamins", label: "فيتامينات ومكملات", labelEn: "Vitamins & Supplements", medicineCount: 0, isActive: true },
      { id: "mental", label: "صحة نفسية", labelEn: "Mental Health", medicineCount: 0, isActive: true },
      { id: "diabetes", label: "سكري", labelEn: "Diabetes", medicineCount: 0, isActive: true },
      { id: "dermatology", label: "جلدية", labelEn: "Dermatology", medicineCount: 0, isActive: true },
      { id: "eye", label: "عيون", labelEn: "Eye Care", medicineCount: 0, isActive: true },
      { id: "respiratory", label: "تنفسي", labelEn: "Respiratory", medicineCount: 0, isActive: true },
      { id: "other", label: "أخرى", labelEn: "Other", medicineCount: 0, isActive: true },
    ];
  }

  async createCategory(payload) {
    throw new Error("Category creation not yet supported by backend");
  }

  async updateCategory(id, payload) {
    throw new Error("Category update not yet supported by backend");
  }

  async toggleCategory(id) {
    throw new Error("Category toggle not yet supported by backend");
  }

  // ============================================================================
  // Orders
  // ============================================================================

  async getOrders({ kind = "supply", ...filters } = {}) {
    return {
      kind,
      items: [],
      total: 0,
      page: 1,
      pages: 1,
      pageSize: 12,
      counts: { all: 0, pendingDecision: 0 },
      totalValue: 0,
      statusOptions: [],
    };
  }

  async getOrder(kind, id) {
    return null;
  }

  // ============================================================================
  // Activity Logs
  // ============================================================================

  async getActivity(filters = {}) {
    return {
      items: [],
      total: 0,
      page: 1,
      pages: 1,
      pageSize: 12,
      retentionDays: 180,
      actions: [],
      entityTypes: [],
      counts: { all: 0 },
    };
  }

  async exportActivityCsv(filters = {}) {
    throw new Error("Activity export not yet supported by backend");
  }

  // ============================================================================
  // Notifications
  // ============================================================================

  async getNotifications(filters = {}) {
    return { items: [], total: 0, unread: 0, counts: { all: 0 } };
  }

  async markNotificationAsRead(id) {
    // Not supported
  }

  async markAllNotificationsAsRead() {
    // Not supported
  }

  // ============================================================================
  // Settings
  // ============================================================================

  async getSettings() {
    return {
      platformName: "MARO",
      platformNameAr: "مارو",
      supportEmail: "support@maro.example",
      platformNotice: "",
      activityRetentionDays: 180,
    };
  }

  async updateSettings(payload) {
    throw new Error("Settings update not yet supported by backend");
  }

  async resetAdminDemo() {
    // Not supported
  }
}