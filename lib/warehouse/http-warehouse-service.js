/**
 * Real-API adapter for Warehouse portal using DawaLink Backend.
 * Uses the same backend API base URL with JWT authentication.
 */

const API_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "";
const DATA_MODE = process.env.NEXT_PUBLIC_DATA_MODE ?? "mock";

// Token storage
const TOKEN_KEY = "maros-warehouse-token";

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

// Helper to get current warehouse ID from session
async function getWarehouseId() {
  const session = await request("/auth/me");
  if (!session?.warehouses?.[0]) {
    throw new Error("No warehouse assigned to this user");
  }
  return session.warehouses[0].id;
}

// Status mapping: backend -> UI
const STATUS_MAP = {
  submitted: "under_review",
  accepted: "accepted",
  rejected: "rejected",
  preparing: "preparing",
  ready_to_ship: "ready",
  shipped: "shipped",
  delivered: "completed",
  cancelled: "cancelled",
  draft: "draft",
};

function mapStatus(backendStatus) {
  return STATUS_MAP[backendStatus] ?? backendStatus;
}

// Reverse mapping for actions
const UI_TO_BACKEND_STATUS = {
  under_review: "accepted",
  accepted: "preparing",
  preparing: "ready_to_ship",
  ready: "shipped", // Will need shipment creation
  completed: "delivered", // Will need shipment delivery
  rejected: "rejected",
};

// UI statuses for actions
const UI_STATUSES = ["pending", "under_review", "accepted", "rejected", "preparing", "ready", "completed", "cancelled"];

function warehouseActions(status) {
  const actions = {
    pending: [{ status: "under_review", label: "بدء المراجعة", variant: "primary" }],
    under_review: [
      { status: "accepted", label: "قبول الطلب", variant: "teal" },
      { status: "rejected", label: "رفض الطلب", variant: "danger", requiresReason: true },
    ],
    accepted: [{ status: "preparing", label: "بدء التجهيز", variant: "primary" }],
    preparing: [{ status: "ready", label: "تحديد كجاهز للتسليم", variant: "teal" }],
    ready: [{ status: "completed", label: "تأكيد التسليم وإكمال الطلب", variant: "teal" }],
  };
  return actions[status] ?? [];
}

function availabilityOf(quantity, threshold) {
  if (quantity <= 0) return "out_of_stock";
  if (quantity <= threshold) return "low_stock";
  return "in_stock";
}

function offerStatus(offer, today = new Date().toISOString().split("T")[0]) {
  if (!offer.isActive) return "inactive";
  if (offer.startsAt > today) return "scheduled";
  if (offer.endsAt < today) return "expired";
  return "active";
}

function indexBy(items, key) {
  return new Map(items.map((item) => [item[key], item]));
}

function now() {
  return new Date().toISOString();
}

function dateOnly(value) {
  return String(value ?? "").slice(0, 10);
}

function formatCount(n) {
  return new Intl.NumberFormat("ar-EG").format(n);
}

export class HttpWarehouseService {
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
    let warehouseId;
    try {
      warehouseId = await getWarehouseId();
    } catch (e) {
      console.error("getDashboard: failed to get warehouseId", e);
      throw e;
    }
    
    const [inventory, orders, offers] = await Promise.all([
      this.getInventory({ limit: 1000 }).catch((e) => { console.error("getDashboard: inventory error", e); return { data: [] }; }),
      this.getIncomingOrders({ limit: 1000 }).catch((e) => { console.error("getDashboard: orders error", e); return { data: [] }; }),
      this.getOffers({ limit: 1000 }).catch((e) => { console.error("getDashboard: offers error", e); return { data: [] }; }),
    ]);

    const rows = inventory.data;
    const pending = orders.data.filter((o) => o.status === "pending" || o.status === "under_review");
    const low = rows.filter((row) => row.availability === "low_stock").sort((a, b) => a.availableQuantity - b.availableQuantity);
    const unavailable = rows.filter((row) => row.availability === "out_of_stock");
    const orderItems = orders.data
      .filter((o) => !["rejected", "cancelled"].includes(o.status))
      .flatMap((o) => o.items);
    
    const topMap = new Map();
    for (const item of orderItems) {
      const current = topMap.get(item.medicineId) ?? { medicineId: item.medicineId, quantity: 0, orders: 0, value: 0 };
      current.quantity += item.quantity;
      current.orders += 1;
      current.value += item.lineTotal;
      topMap.set(item.medicineId, current);
    }
    const medicineIndex = indexBy(rows.map(r => r.medicine).filter(Boolean), "id");
    const topMedicines = [...topMap.values()]
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 5)
      .map((row) => ({
        ...row,
        medicine: medicineIndex.get(row.medicineId) ?? { nameAr: row.medicineId, name: row.medicineId },
      }));

    const atLimit = now();
    const thirtyDaysAgo = Date.parse(atLimit) - 30 * 86400000;
    const valueLast30Days = orders.data
      .filter((o) => Date.parse(o.createdAt) >= thirtyDaysAgo)
      .reduce((sum, o) => sum + o.total, 0);

    const activity = [
      ...orders.data.flatMap((o) =>
        o.statusHistory.slice(-2).map((h) => ({
          id: `${o.id}-${h.at}`,
          at: h.at,
          kind: "order",
          title: `${o.orderNumber} — ${h.statusLabel ?? h.status}`,
          body: h.note ?? "",
        })),
      ),
    ]
      .sort((a, b) => Date.parse(b.at) - Date.parse(a.at))
      .slice(0, 8);

    const catalogIndex = medicineIndex;
    const enrichedOrders = orders.data
      .map((o) => ({ ...o, items: o.items.map(i => ({ ...i, medicine: catalogIndex.get(i.medicineId) })) }))
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));

    return {
      metrics: {
        totalMedicines: rows.length,
        availableMedicines: rows.filter((r) => r.availability === "in_stock").length,
        lowStockMedicines: low.length,
        unavailableMedicines: unavailable.length,
        totalOrders: orders.data.length,
        newOrders: pending.length,
        underReviewOrders: orders.data.filter((o) => o.status === "under_review").length,
        acceptedOrders: orders.data.filter((o) => o.status === "accepted").length,
        preparingOrders: orders.data.filter((o) => o.status === "preparing").length,
        completedOrders: orders.data.filter((o) => o.status === "completed").length,
        rejectedOrders: orders.data.filter((o) => o.status === "rejected").length,
        totalOrderValue: orders.data.reduce((sum, o) => sum + o.total, 0),
        valueLast30Days,
        activeOffers: offers.data.filter((o) => o.status === "active").length,
      },
      recentOrders: enrichedOrders.slice(0, 5),
      pendingOrders: enrichedOrders.filter((o) => ["pending", "under_review"].includes(o.status)).slice(0, 5),
      lowStockAlerts: low.slice(0, 5),
      unavailableAlerts: unavailable.slice(0, 5),
      topMedicines,
      recentActivity: activity,
      notifications: (await this.getNotifications()).items.slice(0, 5),
      offersExpiring: offers.data
        .filter((o) => o.status === "active")
        .filter((o) => {
          const days = Math.ceil((Date.parse(`${o.validTo}T00:00:00Z`) - Date.parse(`${dateOnly(now())}T00:00:00Z`)) / 86400000);
          return days >= 0 && days <= 30;
        })
        .slice(0, 4),
    };
  }

  // ============================================================================
  // Medicine Catalog
  // ============================================================================

  async getCatalog(filters = {}) {
    const warehouseId = await getWarehouseId();
    const { search, category, page = 1, limit = 20, sort = "name_asc", stock } = filters;
    
    // Get warehouse inventory first
    const invResponse = await request(`/warehouse/${warehouseId}/inventory?query=${encodeURIComponent(search || "")}&limit=1000`);
    const inventoryItems = invResponse.items || [];
    const inventoryIndex = indexBy(inventoryItems, "medicineId");

    // Get medicines catalog
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    params.set("page", page.toString());
    params.set("limit", limit.toString());
    
    const response = await request(`/medicines?${params.toString()}`);
    const medicines = response.items || [];

    // Merge with inventory
    const rows = medicines.map(m => {
      const inv = inventoryIndex.get(m.id);
      const quantity = inv?.quantity ?? 0;
      const price = inv?.price ?? 0;
      const threshold = 20; // Default, we don't have minThreshold in backend
      const availableQuantity = quantity; // No reserved in backend for medicines endpoint
      return {
        id: `wm-${m.id}`,
        medicineId: String(m.id),
        warehouseId: String(warehouseId),
        name: m.name_en,
        nameAr: m.name_ar,
        activeIngredient: m.generic_name || "",
        strength: m.strength || "",
        form: m.dosage_form || "أقراص",
        packSize: "",
        category: m.drug_class || "other",
        manufacturer: m.manufacturer || "",
        manufacturerAr: m.manufacturer || "",
        barcode: m.barcode || "",
        requiresPrescription: Boolean(m.requires_prescription),
        isPublished: true,
        quantity,
        reservedQuantity: 0,
        availableQuantity,
        minThreshold: threshold,
        basePrice: price,
        effectivePrice: price,
        availability: availabilityOf(availableQuantity, threshold),
        updatedAt: inv?.updatedAt || m.created_at,
        medicine: {
          id: String(m.id),
          name: m.name_en,
          nameAr: m.name_ar,
          activeIngredient: m.generic_name || "",
          strength: m.strength || "",
          form: m.dosage_form || "أقراص",
          packSize: "",
          category: m.drug_class || "other",
          manufacturer: m.manufacturer || "",
          manufacturerAr: m.manufacturer || "",
          requiresPrescription: Boolean(m.requires_prescription),
        },
      };
    });

    let filtered = rows;
    if (category) filtered = filtered.filter((m) => m.category === category);
    if (stock && stock !== "all") {
      switch (stock) {
        case "in_stock":
          filtered = filtered.filter((item) => item.availability === "in_stock");
          break;
        case "low_stock":
          filtered = filtered.filter((item) => item.availability === "low_stock");
          break;
        case "out_of_stock":
          filtered = filtered.filter((item) => item.availability === "out_of_stock");
          break;
      }
    }

    const sorters = {
      name_asc: (a, b) => a.nameAr.localeCompare(b.nameAr, "ar"),
      name_desc: (a, b) => b.nameAr.localeCompare(a.nameAr, "ar"),
      price_asc: (a, b) => a.effectivePrice - b.effectivePrice,
      price_desc: (a, b) => b.effectivePrice - a.effectivePrice,
      quantity_asc: (a, b) => a.availableQuantity - b.availableQuantity,
      quantity_desc: (a, b) => b.availableQuantity - a.availableQuantity,
      updated_desc: (a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt),
    };
    filtered = [...filtered].sort(sorters[sort] ?? sorters.name_asc);

    const total = filtered.length;
    const pages = Math.max(1, Math.ceil(total / limit));
    const safePage = Math.min(page, pages);

    return {
      items: filtered.slice((safePage - 1) * limit, safePage * limit),
      total,
      page: safePage,
      pages,
      pageSize: limit,
      available: rows.filter((r) => r.availability === "in_stock").length,
      low: rows.filter((r) => r.availability === "low_stock").length,
      out: rows.filter((r) => r.availability === "out_of_stock").length,
    };
  }

  async getMedicine(id) {
    const warehouseId = await getWarehouseId();
    const medicineId = id.replace(/^wm-/, "");
    
    const [medResponse, invResponse, offersResponse, ordersResponse, movementsResponse] = await Promise.all([
      request(`/medicines/${medicineId}`).catch(() => null),
      request(`/warehouse/${warehouseId}/inventory?query=&limit=1000`).then(r => r.items?.find(i => String(i.medicineId) === medicineId) || null).catch(() => null),
      request(`/warehouse/${warehouseId}/offers?medicineId=${medicineId}&limit=50`).catch(() => ({ items: [] })),
      this.getIncomingOrders({ limit: 1000 }).catch(() => ({ data: [] })),
      request(`/warehouse/${warehouseId}/stock-history?medicineId=${medicineId}&limit=50`).catch(() => ({ items: [] })),
    ]);

    if (!medResponse) return null;

    const medicine = {
      id: `wm-${medResponse.id}`,
      medicineId: String(medResponse.id),
      warehouseId: String(warehouseId),
      name: medResponse.name_en,
      nameAr: medResponse.name_ar,
      activeIngredient: medResponse.generic_name || "",
      strength: medResponse.strength || "",
      form: medResponse.dosage_form || "أقراص",
      packSize: "",
      category: medResponse.drug_class || "other",
      manufacturer: medResponse.manufacturer || "",
      manufacturerAr: medResponse.manufacturer || "",
      barcode: medResponse.barcode || "",
      requiresPrescription: Boolean(medResponse.requires_prescription),
      isPublished: true,
      quantity: invResponse?.quantity ?? 0,
      reservedQuantity: invResponse?.reserved_quantity ?? 0,
      availableQuantity: (invResponse?.quantity ?? 0) - (invResponse?.reserved_quantity ?? 0),
      minThreshold: 20,
      basePrice: invResponse?.price ?? 0,
      effectivePrice: invResponse?.price ?? 0,
      availability: availabilityOf((invResponse?.quantity ?? 0) - (invResponse?.reserved_quantity ?? 0), 20),
      updatedAt: invResponse?.updatedAt || medResponse.created_at,
      medicine: {
        id: String(medResponse.id),
        name: medResponse.name_en,
        nameAr: medResponse.name_ar,
        activeIngredient: medResponse.generic_name || "",
        strength: medResponse.strength || "",
        form: medResponse.dosage_form || "أقراص",
        packSize: "",
        category: medResponse.drug_class || "other",
        manufacturer: medResponse.manufacturer || "",
        manufacturerAr: medResponse.manufacturer || "",
        requiresPrescription: Boolean(medResponse.requires_prescription),
      },
    };

    const inventory = invResponse ? {
      id: `inv-${warehouseId}-${medicineId}`,
      medicineId: String(medResponse.id),
      warehouseId: String(warehouseId),
      batchNumber: "",
      manufactureDate: "",
      expiryDate: "",
      quantity: invResponse.quantity,
      reservedQuantity: invResponse.reserved_quantity,
      availableQuantity: invResponse.quantity - (invResponse.reserved_quantity || 0),
      damagedQuantity: 0,
      minStockLevel: 20,
      costPrice: 0,
      sellPrice: invResponse.price || 0,
      location: "",
      isLowStock: invResponse.quantity > 0 && invResponse.quantity <= 20,
      isExpiringSoon: false,
      daysToExpiry: 0,
      createdAt: invResponse.updatedAt,
      updatedAt: invResponse.updatedAt,
    } : null;

    const offers = (offersResponse.items || []).map(offer => ({
      ...offer,
      status: offerStatus(offer),
      price: offer.discountPercent ? Math.round(invResponse.price * (1 - offer.discountPercent / 100) * 100) / 100 : invResponse.price,
      originalPrice: invResponse.price || 0,
    }));

    const movements = (movementsResponse.items || []).map(m => ({
      id: String(m.id),
      inventoryItemId: String(m.medicineId),
      type: m.newQuantity > (m.oldQuantity ?? 0) ? "in" : "out",
      quantity: Math.abs(m.newQuantity - (m.oldQuantity ?? 0)),
      previousQuantity: m.oldQuantity ?? 0,
      newQuantity: m.newQuantity,
      reason: "",
      referenceId: undefined,
      referenceType: undefined,
      performedBy: String(m.changedBy),
      createdAt: m.createdAt,
      medicine: { nameAr: m.medicineName, name: m.medicineName },
      typeLabel: m.newQuantity > (m.oldQuantity ?? 0) ? "إضافة" : "خصم",
    }));

    // Filter orders for this medicine
    const relevantOrders = ordersResponse.data.filter(o => 
      o.items.some(i => String(i.medicineId) === medicineId)
    ).map(o => ({
      ...o,
      items: o.items.map(i => ({ ...i, medicine: { nameAr: i.medicineNameAr, name: i.medicineNameEn } }))
    }));

    return { medicine, offers, movements, orders: relevantOrders, inventory };
  }

  async createMedicine(payload) {
    const warehouseId = await getWarehouseId();
    const response = await request("/admin/medicines", {
      method: "POST",
      body: JSON.stringify({
        nameAr: payload.nameAr,
        nameEn: payload.name,
        genericName: payload.activeIngredient,
        strength: payload.strength,
        dosageForm: payload.form,
        barcode: payload.barcode,
        requiresPrescription: payload.requiresPrescription,
      }),
    });
    
    // Add to warehouse inventory
    await request(`/warehouse/${warehouseId}/inventory`, {
      method: "PUT",
      body: JSON.stringify({
        medicineId: response.id,
        quantity: payload.quantity || 0,
        price: payload.sellPrice || 0,
      }),
    });

    return this.getMedicine(`wm-${response.id}`);
  }

  async updateMedicine(id, payload) {
    const medicineId = id.replace(/^wm-/, "");
    await request(`/admin/medicines/${medicineId}`, {
      method: "PATCH",
      body: JSON.stringify({
        nameAr: payload.nameAr,
        nameEn: payload.name,
        genericName: payload.activeIngredient,
        strength: payload.strength,
        dosageForm: payload.form,
        barcode: payload.barcode,
        requiresPrescription: payload.requiresPrescription,
      }),
    });
    
    // Update inventory price if provided
    if (payload.sellPrice !== undefined) {
      const warehouseId = await getWarehouseId();
      await request(`/warehouse/${warehouseId}/inventory/${medicineId}`, {
        method: "PATCH",
        body: JSON.stringify({ price: payload.sellPrice }),
      });
    }

    return this.getMedicine(id);
  }

  async deleteMedicine(id) {
    const medicineId = id.replace(/^wm-/, "");
    await request(`/admin/medicines/${medicineId}`, { method: "DELETE" });
  }

  async getFilterOptions() {
    const response = await request("/medicines?limit=1000");
    const categories = [...new Set((response.items || []).map(m => m.drug_class).filter(Boolean))].map(c => ({ id: c, label: c, labelEn: c }));
    const forms = [...new Set((response.items || []).map(m => m.dosage_form).filter(Boolean))].sort();
    return {
      categories: categories.length ? categories : [
        { id: "pain", label: "مسكنات وخافض حرارة" },
        { id: "cold", label: "برد وحساسية" },
        { id: "stomach", label: "معدة وهضم" },
        { id: "heart", label: "قلب وضغط" },
        { id: "antibiotic", label: "مضادات حيوية" },
        { id: "vitamins", label: "فيتامينات ومكملات" },
        { id: "mental", label: "صحة نفسية" },
        { id: "diabetes", label: "سكري" },
        { id: "dermatology", label: "جلدية" },
        { id: "eye", label: "عيون" },
        { id: "respiratory", label: "تنفسي" },
        { id: "other", label: "أخرى" },
      ],
      forms: forms.length ? forms : ["أقراص", "شراب", "حقن", "كريم", "قطرات", "أقراص فوارة", "بخاخ", "لبوس"],
      stockStatuses: [
        { value: "in_stock", label: "متوفر" },
        { value: "low_stock", label: "منخفض" },
        { value: "out_of_stock", label: "منتهي" },
        { value: "expiring", label: "قرب الانتهاء" },
      ],
    };
  }

  // ============================================================================
  // Inventory
  // ============================================================================

  async getInventory(filters = {}) {
    const warehouseId = await getWarehouseId();
    const { search, stockStatus, page = 1, limit = 20, sort = "quantity_asc" } = filters;
    const params = new URLSearchParams();
    if (search) params.set("query", search);
    params.set("page", page.toString());
    params.set("limit", limit.toString());

    const response = await request(`/warehouse/${warehouseId}/inventory?${params.toString()}`);
    const medicinesResponse = await request("/medicines?limit=1000");
    const medicineIndex = indexBy(medicinesResponse.items || [], "id");

    const items = (response.items || []).map(item => {
      const med = medicineIndex.get(item.medicineId);
      const quantity = item.quantity;
      const reserved = item.reserved_quantity || 0;
      const available = quantity - reserved;
      const threshold = 20;
      return {
        id: `inv-${warehouseId}-${item.medicineId}`,
        medicineId: String(item.medicineId),
        warehouseId: String(warehouseId),
        batchNumber: "",
        manufactureDate: "",
        expiryDate: "",
        quantity,
        reservedQuantity: reserved,
        availableQuantity: available,
        damagedQuantity: 0,
        minStockLevel: threshold,
        costPrice: 0,
        sellPrice: item.price || 0,
        location: "",
        isLowStock: available > 0 && available <= threshold,
        isExpiringSoon: false,
        daysToExpiry: 0,
        createdAt: item.updatedAt,
        updatedAt: item.updatedAt,
        medicine: med ? {
          id: String(med.id),
          name: med.name_en,
          nameAr: med.name_ar,
          activeIngredient: med.generic_name || "",
          strength: med.strength || "",
          form: med.dosage_form || "أقراص",
          packSize: "",
          category: med.drug_class || "other",
          manufacturer: med.manufacturer || "",
          manufacturerAr: med.manufacturer || "",
          requiresPrescription: Boolean(med.requires_prescription),
        } : {
          id: String(item.medicineId),
          name: item.medicineName,
          nameAr: item.medicineName,
          activeIngredient: "",
          strength: "",
          form: "أقراص",
          packSize: "",
          category: "other",
          manufacturer: "",
          manufacturerAr: "",
          requiresPrescription: false,
        },
      };
    });

    let filtered = items;
    if (stockStatus && stockStatus !== "all") {
      switch (stockStatus) {
        case "in_stock":
          filtered = filtered.filter(item => item.availability === "in_stock");
          break;
        case "low_stock":
          filtered = filtered.filter(item => item.availability === "low_stock");
          break;
        case "out_of_stock":
          filtered = filtered.filter(item => item.availability === "out_of_stock");
          break;
        case "expiring":
          filtered = filtered.filter(item => item.isExpiringSoon);
          break;
      }
    }

    const sorters = {
      quantity_asc: (a, b) => a.availableQuantity - b.availableQuantity,
      quantity_desc: (a, b) => b.availableQuantity - a.availableQuantity,
      threshold_asc: (a, b) => a.minStockLevel - b.minStockLevel,
      name_asc: (a, b) => a.medicine.nameAr.localeCompare(b.medicine.nameAr, "ar"),
    };
    filtered = [...filtered].sort(sorters[sort] ?? sorters.quantity_asc);

    const total = filtered.length;
    const pages = Math.max(1, Math.ceil(total / limit));
    const safePage = Math.min(page, pages);

    return {
      data: filtered.slice((safePage - 1) * limit, safePage * limit),
      meta: { page: safePage, limit, total, totalPages: pages },
      summary: {
        available: items.filter((r) => r.availability === "in_stock").length,
        low: items.filter((r) => r.availability === "low_stock").length,
        out: items.filter((r) => r.availability === "out_of_stock").length,
        totalQuantity: items.reduce((sum, r) => sum + r.quantity, 0),
        reservedQuantity: items.reduce((sum, r) => sum + r.reservedQuantity, 0),
      },
    };
  }

  async getInventoryItem(id) {
    const inventory = await this.getInventory({ limit: 1000 });
    return inventory.data.find(item => item.id === id) || null;
  }

  async adjustInventory(adjustment) {
    const { inventoryItemId, delta, reason, type = "adjust" } = adjustment;
    const warehouseId = await getWarehouseId();
    const medicineId = inventoryItemId.split("-").pop();
    
    const inventory = await this.getInventory({ limit: 1000 });
    const item = inventory.data.find(i => i.id === inventoryItemId);
    if (!item) throw new Error("Inventory item not found");

    let newQuantity;
    if (type === "add") newQuantity = item.quantity + delta;
    else if (type === "deduct") newQuantity = item.quantity - delta;
    else newQuantity = delta;
    
    if (newQuantity < 0) throw new Error("Cannot have negative quantity");
    if (newQuantity < item.reservedQuantity) throw new Error("Cannot reduce below reserved quantity");

    await request(`/warehouse/${warehouseId}/inventory/${medicineId}`, {
      method: "PATCH",
      body: JSON.stringify({ quantity: newQuantity }),
    });

    return { ...item, quantity: newQuantity, availableQuantity: newQuantity - item.reservedQuantity, updatedAt: now() };
  }

  async recordStockMovement(movement) {
    // Backend handles this automatically via inventory updates
    return { ...movement, id: `mov-${Date.now()}`, createdAt: now() };
  }

  async getStockMovements(filters = {}) {
    const warehouseId = await getWarehouseId();
    const { medicineId, limit = 50, page = 1 } = filters;
    const params = new URLSearchParams();
    if (medicineId) params.set("medicineId", medicineId.replace(/^wm-/, ""));
    params.set("limit", limit.toString());
    params.set("page", page.toString());

    const response = await request(`/warehouse/${warehouseId}/stock-history?${params.toString()}`);
    const medicinesResponse = await request("/medicines?limit=1000");
    const medicineIndex = indexBy(medicinesResponse.items || [], "id");

    const items = (response.items || []).map(m => ({
      id: String(m.id),
      inventoryItemId: String(m.medicineId),
      type: m.newQuantity > (m.oldQuantity ?? 0) ? "in" : "out",
      quantity: Math.abs(m.newQuantity - (m.oldQuantity ?? 0)),
      previousQuantity: m.oldQuantity ?? 0,
      newQuantity: m.newQuantity,
      reason: "",
      referenceId: undefined,
      referenceType: undefined,
      performedBy: String(m.changedBy),
      createdAt: m.createdAt,
      medicine: medicineIndex.get(m.medicineId) ? {
        nameAr: medicineIndex.get(m.medicineId).name_ar,
        name: medicineIndex.get(m.medicineId).name_en,
      } : { nameAr: m.medicineName, name: m.medicineName },
      typeLabel: m.newQuantity > (m.oldQuantity ?? 0) ? "إضافة" : "خصم",
    }));

    const total = items.length;
    const pages = Math.max(1, Math.ceil(total / limit));
    const safePage = Math.min(page, pages);

    return {
      items: items.slice((safePage - 1) * limit, safePage * limit),
      meta: { page: safePage, limit, total, totalPages: pages },
    };
  }

  async getBatches(filters = {}) {
    return [];
  }

  // ============================================================================
  // Pricing
  // ============================================================================

  async getPricing(filters = {}) {
    const warehouseId = await getWarehouseId();
    const response = await request(`/warehouse/${warehouseId}/inventory?limit=1000`);
    const medicinesResponse = await request("/medicines?limit=1000");
    const medicineIndex = indexBy(medicinesResponse.items || [], "id");

    return {
      data: (response.items || []).map(item => {
        const med = medicineIndex.get(item.medicineId);
        return {
          id: String(item.medicineId),
          medicineId: String(item.medicineId),
          warehouseId: String(warehouseId),
          costPrice: 0,
          sellPrice: item.price || 0,
          margin: 0,
          effectiveFrom: dateOnly(item.updatedAt),
          medicine: med ? {
            id: String(med.id),
            name: med.name_en,
            nameAr: med.name_ar,
            activeIngredient: med.generic_name || "",
            strength: med.strength || "",
            form: med.dosage_form || "أقراص",
            packSize: "",
            category: med.drug_class || "other",
            manufacturer: med.manufacturer || "",
            manufacturerAr: med.manufacturer || "",
            requiresPrescription: Boolean(med.requires_prescription),
          } : null,
        };
      }),
      meta: { page: 1, limit: 20, total: response.items?.length || 0, totalPages: 1 },
    };
  }

  async updatePricing(id, data) {
    const warehouseId = await getWarehouseId();
    await request(`/warehouse/${warehouseId}/inventory/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ price: data.sellPrice }),
    });
    return { ...data, id };
  }

  async getPriceHistory(medicineId) {
    return [];
  }

  // ============================================================================
  // Offers
  // ============================================================================

  async getOffers(filters = {}) {
    const warehouseId = await getWarehouseId();
    const { status, q, page = 1, limit = 20, sort } = filters;
    const params = new URLSearchParams();
    if (status && status !== "all") params.set("status", status);
    if (q) params.set("search", q);
    params.set("page", page.toString());
    params.set("limit", limit.toString());

    const response = await request(`/warehouse/${warehouseId}/offers?${params.toString()}`);
    const inventoryResponse = await request(`/warehouse/${warehouseId}/inventory?limit=1000`);
    const medicinesResponse = await request("/medicines?limit=1000");
    const inventoryIndex = indexBy(inventoryResponse.items || [], "medicineId");
    const medicineIndex = indexBy(medicinesResponse.items || [], "id");

    const today = dateOnly(now());
    const rows = (response.items || []).map(offer => {
      const inventory = inventoryIndex.get(offer.medicineId);
      const medicine = medicineIndex.get(offer.medicineId);
      const available = inventory ? Math.max(0, inventory.quantity - (inventory.reserved_quantity || 0)) : 0;
      const originalPrice = inventory?.price || 0;
      const price = offer.discountPercent ? Math.round(originalPrice * (1 - offer.discountPercent / 100) * 100) / 100 : originalPrice;
      const offerObj = {
        ...offer,
        status: offerStatus(offer, today),
        originalPrice,
        price,
        availableQuantity: available,
        availability: availabilityOf(available, inventory?.minThreshold || 20),
        medicine: medicine ? {
          id: String(medicine.id),
          name: medicine.name_en,
          nameAr: medicine.name_ar,
          activeIngredient: medicine.generic_name || "",
          strength: medicine.strength || "",
          form: medicine.dosage_form || "أقراص",
          packSize: "",
          category: medicine.drug_class || "other",
          manufacturer: medicine.manufacturer || "",
          manufacturerAr: medicine.manufacturer || "",
          requiresPrescription: Boolean(medicine.requires_prescription),
        } : null,
      };
      return offerObj;
    });

    if (sort === "discount") {
      rows.sort((a, b) => b.discountPercent - a.discountPercent);
    } else {
      rows.sort((a, b) => Date.parse(a.endsAt) - Date.parse(b.endsAt));
    }

    return {
      items: rows,
      total: rows.length,
      counts: {
        active: rows.filter((o) => o.status === "active").length,
        scheduled: rows.filter((o) => o.status === "scheduled").length,
        expired: rows.filter((o) => o.status === "expired").length,
        inactive: rows.filter((o) => o.status === "inactive").length,
      },
    };
  }

  async getOffer(id) {
    const warehouseId = await getWarehouseId();
    const response = await request(`/warehouse/${warehouseId}/offers/${id}`);
    const inventoryResponse = await request(`/warehouse/${warehouseId}/inventory?limit=1000`);
    const medicinesResponse = await request("/medicines?limit=1000");
    const inventoryIndex = indexBy(inventoryResponse.items || [], "medicineId");
    const medicineIndex = indexBy(medicinesResponse.items || [], "id");
    
    const inventory = inventoryIndex.get(response.medicineId);
    const medicine = medicineIndex.get(response.medicineId);
    const originalPrice = inventory?.price || 0;
    const price = response.discountPercent ? Math.round(originalPrice * (1 - response.discountPercent / 100) * 100) / 100 : originalPrice;
    
    return {
      ...response,
      medicine: medicine ? {
        id: String(medicine.id),
        name: medicine.name_en,
        nameAr: medicine.name_ar,
        activeIngredient: medicine.generic_name || "",
        strength: medicine.strength || "",
        form: medicine.dosage_form || "أقراص",
        packSize: "",
        category: medicine.drug_class || "other",
        manufacturer: medicine.manufacturer || "",
        manufacturerAr: medicine.manufacturer || "",
        requiresPrescription: Boolean(medicine.requires_prescription),
      } : null,
      inventory,
      status: offerStatus(response),
      originalPrice,
      price,
    };
  }

  async createOffer(payload) {
    const warehouseId = await getWarehouseId();
    const response = await request(`/warehouse/${warehouseId}/offers`, {
      method: "POST",
      body: JSON.stringify({
        medicineId: Number(payload.medicineId.replace(/^wm-/, "")),
        title: payload.title || "",
        discountPercent: payload.discountPercentage,
        minQuantity: payload.minimumOrderQuantity,
        maxQuantity: payload.maximumOrderQuantity || null,
        startsAt: payload.validFrom + "T00:00:00.000Z",
        endsAt: payload.validTo + "T23:59:59.999Z",
        isActive: payload.isActive !== false,
        notes: payload.notes || "",
      }),
    });
    return this.getOffer(response.id);
  }

  async updateOffer(id, payload) {
    const warehouseId = await getWarehouseId();
    const body = {};
    if (payload.discountPercentage !== undefined) body.discountPercent = payload.discountPercentage;
    if (payload.minimumOrderQuantity !== undefined) body.minQuantity = payload.minimumOrderQuantity;
    if (payload.maximumOrderQuantity !== undefined) body.maxQuantity = payload.maximumOrderQuantity;
    if (payload.validFrom !== undefined) body.startsAt = payload.validFrom + "T00:00:00.000Z";
    if (payload.validTo !== undefined) body.endsAt = payload.validTo + "T23:59:59.999Z";
    if (payload.isActive !== undefined) body.isActive = payload.isActive;
    if (payload.notes !== undefined) body.notes = payload.notes;
    if (payload.medicineId !== undefined) body.medicineId = Number(payload.medicineId.replace(/^wm-/, ""));

    await request(`/warehouse/${warehouseId}/offers/${id}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    });
    return this.getOffer(id);
  }

  async toggleOffer(id) {
    const warehouseId = await getWarehouseId();
    const current = await this.getOffer(id);
    await request(`/warehouse/${warehouseId}/offers/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ isActive: !current.isActive }),
    });
    return this.getOffer(id);
  }

  // ============================================================================
  // Orders (Incoming from Pharmacies)
  // ============================================================================

  async getIncomingOrders(filters = {}) {
    const warehouseId = await getWarehouseId();
    const { status, pharmacyId, page = 1, limit = 20 } = filters;
    const params = new URLSearchParams();
    // Backend only supports exact status match, not page
    // Map UI status to backend status for filtering
    let backendStatus = status;
    if (status === "pending" || status === "under_review") backendStatus = "submitted";
    else if (status === "ready") backendStatus = "ready_to_ship";
    else if (status === "completed") backendStatus = "delivered";
    
    if (backendStatus && backendStatus !== "all") params.set("status", backendStatus);
    if (pharmacyId) params.set("pharmacyId", pharmacyId);
    params.set("limit", Math.min(limit * page, 100).toString()); // Fetch more for client-side pagination

    const response = await request(`/warehouse/${warehouseId}/orders?${params.toString()}`);
    const medicinesResponse = await request("/medicines?limit=1000");
    const medicineIndex = indexBy(medicinesResponse.items || [], "id");

    const allItems = (response.items || []).map(order => {
      const mappedStatus = mapStatus(order.status);
      const items = order.items.map(item => {
        const med = medicineIndex.get(item.medicineId);
        return {
          ...item,
          medicineId: String(item.medicineId),
          medicine: med ? {
            id: String(med.id),
            medicineId: String(med.id),
            name: med.name_en,
            nameAr: med.name_ar,
            form: med.dosage_form || "أقراص",
            strength: med.strength || "",
            packSize: "",
            category: med.drug_class || "other",
          } : { id: String(item.medicineId), medicineId: String(item.medicineId), name: item.medicineNameEn, nameAr: item.medicineNameAr, form: "—", strength: "—", packSize: "—", category: "other" },
          lineTotal: item.unitPrice === null ? null : (item.unitPrice - (item.discount || 0)) * item.quantity,
        };
      });
      
      return {
        ...order,
        id: String(order.id),
        orderNumber: `PO-${order.id}`,
        status: mappedStatus,
        pharmacy: {
          id: String(order.pharmacyId),
          name: order.pharmacyName,
          pharmacistName: "",
          phone: "",
          address: "",
          licenseNumber: "",
        },
        warehouse: {
          id: String(order.warehouseId),
          name: order.warehouseName,
          nameEn: order.warehouseName,
          area: "",
          phone: "",
          email: "",
        },
        items,
        itemCount: items.length,
        totalQuantity: items.reduce((sum, i) => sum + i.quantity, 0),
        total: order.totalEgp,
        subtotal: items.reduce((sum, i) => sum + (i.unitPrice === null ? 0 : (i.unitPrice - (i.discount || 0)) * i.quantity), 0),
        actions: warehouseActions(mappedStatus),
        canDecide: warehouseActions(mappedStatus).length > 0,
        statusHistory: [],
        createdAt: order.createdAt,
        updatedAt: order.updatedAt,
      };
    });

    // Client-side pagination
    const total = allItems.length;
    const pages = Math.max(1, Math.ceil(total / limit));
    const safePage = Math.min(page, pages);
    const start = (safePage - 1) * limit;
    const items = allItems.slice(start, start + limit);

    return {
      data: items,
      meta: { page: safePage, limit, total, totalPages: pages },
      counts: {
        all: allItems.length,
        pending: allItems.filter((o) => o.status === "pending").length,
        underReview: allItems.filter((o) => o.status === "under_review").length,
        accepted: allItems.filter((o) => o.status === "accepted").length,
        preparing: allItems.filter((o) => o.status === "preparing").length,
        ready: allItems.filter((o) => o.status === "ready").length,
        completed: allItems.filter((o) => o.status === "completed").length,
        rejected: allItems.filter((o) => o.status === "rejected").length,
      },
      totalValue: allItems.reduce((sum, o) => sum + o.total, 0),
    };
  }

  async getOrders(filters = {}) {
    return this.getIncomingOrders(filters);
  }

  async getOrder(id) {
    const warehouseId = await getWarehouseId();
    const response = await request(`/warehouse/${warehouseId}/orders/${id}`);
    const medicinesResponse = await request("/medicines?limit=1000");
    const medicineIndex = indexBy(medicinesResponse.items || [], "id");

    const mappedStatus = mapStatus(response.status);
    const items = response.items.map(item => {
      const med = medicineIndex.get(item.medicineId);
      return {
        ...item,
        medicineId: String(item.medicineId),
        medicine: med ? {
          id: String(med.id),
          medicineId: String(med.id),
          name: med.name_en,
          nameAr: med.name_ar,
          form: med.dosage_form || "أقراص",
          strength: med.strength || "",
          packSize: "",
          category: med.drug_class || "other",
        } : { id: String(item.medicineId), medicineId: String(item.medicineId), name: item.medicineNameEn, nameAr: item.medicineNameAr, form: "—", strength: "—", packSize: "—", category: "other" },
        lineTotal: item.unitPrice === null ? null : (item.unitPrice - (item.discount || 0)) * item.quantity,
      };
    });

    return {
      ...response,
      id: String(response.id),
      orderNumber: `PO-${response.id}`,
      status: mappedStatus,
      pharmacy: {
        id: String(response.pharmacyId),
        name: response.pharmacyName,
        pharmacistName: "",
        phone: "",
        address: "",
        licenseNumber: "",
      },
      warehouse: {
        id: String(response.warehouseId),
        name: response.warehouseName,
        nameEn: response.warehouseName,
        area: "",
        phone: "",
        email: "",
      },
      items,
      itemCount: items.length,
      totalQuantity: items.reduce((sum, i) => sum + i.quantity, 0),
      total: response.totalEgp,
      subtotal: items.reduce((sum, i) => sum + (i.unitPrice === null ? 0 : (i.unitPrice - (i.discount || 0)) * i.quantity), 0),
      actions: warehouseActions(mappedStatus),
      canDecide: warehouseActions(mappedStatus).length > 0,
      statusHistory: [],
      createdAt: response.createdAt,
      updatedAt: response.updatedAt,
    };
  }

  async updateOrderStatus(id, status, options = {}) {
    const warehouseId = await getWarehouseId();
    // Map UI status to backend status
    const backendStatus = UI_TO_BACKEND_STATUS[status] || status;
    
    // Special handling for 'ready' -> creates shipment, 'completed' -> marks shipment delivered
    if (status === "ready") {
      // First transition order to ready_to_ship
      const order = await this.getOrder(id);
      if (order.status !== "ready") {
        await request(`/warehouse/${warehouseId}/orders/${id}/status`, {
          method: "PATCH",
          body: JSON.stringify({ status: "ready_to_ship", note: options.reason || "" }),
        });
      }
      // Then create shipment with all items
      const items = order.items.map(item => ({
        medicineId: Number(item.medicineId),
        quantity: item.quantity,
        batchNumber: item.batchNumber || `BATCH-${Date.now()}`,
        expiryDate: item.expiryDate || null,
      }));
      await request(`/warehouse/${warehouseId}/shipments`, {
        method: "POST",
        body: JSON.stringify({
          orderId: Number(id),
          carrier: options.carrier || null,
          trackingNumber: options.trackingNumber || null,
          estimatedDelivery: options.estimatedDelivery || null,
          items,
        }),
      });
    } else if (status === "completed") {
      // Mark shipment as delivered
      const shipments = await this.getShipments({ orderId: Number(id) });
      if (shipments.data.length > 0) {
        const latestShipment = shipments.data[0];
        await request(`/warehouse/${warehouseId}/shipments/${latestShipment.id}/status`, {
          method: "PATCH",
          body: JSON.stringify({ status: "delivered" }),
        });
      }
    } else {
      // Normal status transition
      await request(`/warehouse/${warehouseId}/orders/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: backendStatus, note: options.reason || "" }),
      });
    }
    
    return this.getOrder(id);
  }

  async prepareOrder(id, items) {
    const warehouseId = await getWarehouseId();
    const response = await request(`/warehouse/${warehouseId}/orders/${id}/prepare`, {
      method: "POST",
      body: JSON.stringify({
        items: items.map(item => ({
          itemId: Number(item.medicineId),
          batchNumber: item.batchNumber || `BATCH-${Date.now()}`,
          quantity: item.quantity,
        })),
      }),
    });
    return this.getOrder(String(response.id));
  }

  // ============================================================================
  // Shipments
  // ============================================================================

  async createShipment(data) {
    const warehouseId = await getWarehouseId();
    const response = await request(`/warehouse/${warehouseId}/shipments`, {
      method: "POST",
      body: JSON.stringify({
        orderId: Number(data.orderId),
        carrier: data.carrier,
        trackingNumber: data.trackingNumber,
        estimatedDelivery: data.estimatedDelivery,
        items: data.items.map(item => ({
          medicineId: Number(item.medicineId),
          quantity: item.quantity,
          batchNumber: item.batchNumber,
          expiryDate: item.expiryDate,
        })),
      }),
    });
    return response;
  }

  async getShipments(filters = {}) {
    const warehouseId = await getWarehouseId();
    const { status, pharmacyId, orderId, page = 1, limit = 20 } = filters;
    const params = new URLSearchParams();
    if (status) params.set("status", status);
    if (pharmacyId) params.set("pharmacyId", pharmacyId);
    if (orderId) params.set("orderId", orderId);
    params.set("page", page.toString());
    params.set("limit", limit.toString());

    const response = await request(`/warehouse/${warehouseId}/shipments?${params.toString()}`);
    
    return {
      data: (response.items || []).map(s => ({
        ...s,
        id: String(s.id),
        orderId: String(s.orderId),
        pharmacyId: String(s.pharmacyId),
        warehouseId: String(s.warehouseId),
      })),
      meta: { page, limit, total: response.items?.length || 0, totalPages: 1 },
    };
  }

  async getShipmentDetails(id) {
    const warehouseId = await getWarehouseId();
    const response = await request(`/warehouse/${warehouseId}/shipments/${id}`);
    return {
      ...response,
      id: String(response.id),
      orderId: String(response.orderId),
      pharmacyId: String(response.pharmacyId),
      warehouseId: String(response.warehouseId),
    };
  }

  async updateShipmentStatus(id, status) {
    const warehouseId = await getWarehouseId();
    const response = await request(`/warehouse/${warehouseId}/shipments/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    });
    return response;
  }

  // ============================================================================
  // Returns
  // ============================================================================

  async getReturns(filters = {}) {
    const warehouseId = await getWarehouseId();
    const { status, page = 1, limit = 20 } = filters;
    const params = new URLSearchParams();
    if (status) params.set("status", status);
    params.set("page", page.toString());
    params.set("limit", limit.toString());

    const response = await request(`/warehouse/${warehouseId}/returns?${params.toString()}`);
    
    return {
      data: (response.items || []).map(r => ({
        ...r,
        id: String(r.id),
        orderId: String(r.orderId),
        pharmacyId: String(r.pharmacyId),
        warehouseId: String(r.warehouseId),
      })),
      meta: { page, limit, total: response.items?.length || 0, totalPages: 1 },
    };
  }

  async getReturnDetails(id) {
    const warehouseId = await getWarehouseId();
    const response = await request(`/warehouse/${warehouseId}/returns/${id}`);
    return {
      ...response,
      id: String(response.id),
      orderId: String(response.orderId),
      pharmacyId: String(response.pharmacyId),
      warehouseId: String(response.warehouseId),
    };
  }

  async reviewReturn(id, decision, note) {
    const warehouseId = await getWarehouseId();
    const response = await request(`/warehouse/${warehouseId}/returns/${id}/review`, {
      method: "POST",
      body: JSON.stringify({ decision, note }),
    });
    return response;
  }

  async receiveReturn(id, inspectionResult, notes, items) {
    const warehouseId = await getWarehouseId();
    const response = await request(`/warehouse/${warehouseId}/returns/${id}/receive`, {
      method: "POST",
      body: JSON.stringify({ inspectionResult, notes, items }),
    });
    return response;
  }

  // ============================================================================
  // Customers (Pharmacies)
  // ============================================================================

  async getCustomers(filters = {}) {
    const warehouseId = await getWarehouseId();
    const { page = 1, limit = 20 } = filters;
    const params = new URLSearchParams();
    params.set("page", page.toString());
    params.set("limit", limit.toString());

    const response = await request(`/warehouse/${warehouseId}/customers?${params.toString()}`);
    
    return {
      data: (response.items || []).map(c => ({
        ...c,
        id: String(c.id),
        pharmacyId: String(c.pharmacyId),
      })),
      meta: { page, limit, total: response.items?.length || 0, totalPages: 1 },
    };
  }

  async getCustomerDetails(id) {
    const warehouseId = await getWarehouseId();
    const response = await request(`/warehouse/${warehouseId}/customers/${id}`);
    return {
      ...response,
      id: String(response.id),
      pharmacyId: String(response.pharmacyId),
    };
  }

  async updateCustomer(id, data) {
    const warehouseId = await getWarehouseId();
    const response = await request(`/warehouse/${warehouseId}/customers/${id}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    });
    return response;
  }

  // ============================================================================
  // Reports
  // ============================================================================

  async getReports(type, params = {}) {
    const warehouseId = await getWarehouseId();
    const query = new URLSearchParams({ type, ...params }).toString();
    const response = await request(`/warehouse/${warehouseId}/reports?${query}`);
    return response;
  }

  // ============================================================================
  // Profile & Settings
  // ============================================================================

  async getProfile() {
    const warehouseId = await getWarehouseId();
    const response = await request(`/warehouse/${warehouseId}/profile`);
    return {
      id: String(response.id),
      name: response.name,
      legalName: response.legalName,
      phone: response.phone,
      email: response.email,
      address: response.address,
      area: response.area,
      city: response.city,
      contactPerson: response.contactPerson,
      workingHours: response.workingHours,
      licenseNumber: "",
      accountStatus: response.accountStatus,
      updatedAt: response.updatedAt,
    };
  }

  async updateProfile(data) {
    const warehouseId = await getWarehouseId();
    const body = {};
    if (data.name !== undefined) body.name = data.name;
    if (data.legalName !== undefined) body.legalName = data.legalName;
    if (data.phone !== undefined) body.phone = data.phone;
    if (data.email !== undefined) body.email = data.email;
    if (data.address !== undefined) body.address = data.address;
    if (data.area !== undefined) body.area = data.area;
    if (data.contactPerson !== undefined) body.contactPerson = data.contactPerson;
    if (data.workingHours !== undefined) body.workingHours = data.workingHours;

    const response = await request(`/warehouse/${warehouseId}/profile`, {
      method: "PATCH",
      body: JSON.stringify(body),
    });
    return this.getProfile();
  }

  async getSettings() {
    const warehouseId = await getWarehouseId();
    const response = await request(`/warehouse/${warehouseId}/settings`);
    return {
      notifications: {
        email: true,
        sms: true,
        newOrder: response.newOrderAlerts ?? true,
        orderStatus: true,
        lowStock: response.lowStockAlerts ?? true,
        expiry: response.offerExpiryAlerts ?? true,
        returns: true,
      },
      branches: [],
      users: [],
      lowStockAlerts: response.lowStockAlerts ?? true,
      newOrderAlerts: response.newOrderAlerts ?? true,
      offerExpiryAlerts: response.offerExpiryAlerts ?? true,
      weeklySummary: response.weeklySummary ?? false,
      preferredLanguage: response.preferredLanguage ?? "ar",
    };
  }

  async updateSettings(data) {
    const warehouseId = await getWarehouseId();
    const body = {};
    if (data.lowStockAlerts !== undefined) body.lowStockAlerts = data.lowStockAlerts;
    if (data.newOrderAlerts !== undefined) body.newOrderAlerts = data.newOrderAlerts;
    if (data.offerExpiryAlerts !== undefined) body.offerExpiryAlerts = data.offerExpiryAlerts;
    if (data.weeklySummary !== undefined) body.weeklySummary = data.weeklySummary;
    if (data.preferredLanguage !== undefined) body.preferredLanguage = data.preferredLanguage;

    const response = await request(`/warehouse/${warehouseId}/settings`, {
      method: "PATCH",
      body: JSON.stringify(body),
    });
    return this.getSettings();
  }

  // ============================================================================
  // Notifications
  // ============================================================================

  async getNotifications(filters = {}) {
    const warehouseId = await getWarehouseId();
    const { type, unread, q, limit = 50 } = filters;
    const params = new URLSearchParams();
    if (type) params.set("type", type);
    if (unread) params.set("unreadOnly", "true");
    params.set("limit", limit.toString());

    const response = await request(`/warehouse/${warehouseId}/notifications?${params.toString()}`);
    
    const items = (response.items || []).map(n => ({
      id: String(n.id),
      type: n.type,
      title: n.title,
      body: n.body,
      read: n.read,
      data: n.data,
      createdAt: n.createdAt,
      href: n.data?.href || "",
    }));

    let filtered = items;
    if (q) {
      const qq = q.toLowerCase();
      filtered = filtered.filter(n => 
        n.title.toLowerCase().includes(qq) || 
        n.body.toLowerCase().includes(qq)
      );
    }

    return {
      items: filtered,
      total: filtered.length,
      unread: filtered.filter(n => !n.read).length,
      counts: {
        all: items.length,
        new_order: items.filter(n => n.type === "new_order").length,
        low_stock: items.filter(n => n.type === "low_stock").length,
        out_of_stock: items.filter(n => n.type === "out_of_stock").length,
        offer_expiring: items.filter(n => n.type === "offer_expiring").length,
        system: items.filter(n => n.type === "system").length,
      },
    };
  }

  async markNotificationAsRead(id) {
    const warehouseId = await getWarehouseId();
    await request(`/warehouse/${warehouseId}/notifications/${id}/read`, {
      method: "PATCH",
    });
  }

  async markAllNotificationsAsRead() {
    const warehouseId = await getWarehouseId();
    await request(`/warehouse/${warehouseId}/notifications/read-all`, {
      method: "POST",
    });
  }

  // ============================================================================
  // Demo Reset
  // ============================================================================

  async resetDemo() {
    // Backend doesn't have a reset endpoint; just clear local session
    clearToken();
  }
}