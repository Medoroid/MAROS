/**
 * Real-API adapter for Pharmacist portal using DawaLink Backend.
 * Uses the same backend API base URL with JWT authentication.
 * The UI imports getPharmacistService() which switches based on NEXT_PUBLIC_DATA_MODE.
 * Authentication delegates to the unified session (lib/auth/http-session.js)
 * so a login from any portal works for every portal.
 */

import {
  ensureFreshToken,
  getAccessToken,
  login as httpLogin,
  logout as httpLogout,
} from "@/lib/auth/http-session";
import { getDataMode } from "@/lib/auth/data-mode";

const API_URL = process.env.NEXT_PUBLIC_PHARMACIST_API_URL ?? process.env.NEXT_PUBLIC_API_BASE_URL ?? "";
const DATA_MODE = getDataMode();

// Token storage is centralised in the unified session.
function getToken() {
  return getAccessToken();
}

async function request(path, options = {}) {
  await ensureFreshToken().catch(() => {});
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
  throw new Error(`HttpPharmacistService.${name} needs a real endpoint mapping.`);
};

export class HttpPharmacistService {
  // ============================================================================
  // Authentication
  // ============================================================================

  async getSession() {
    try {
      const me = await request("/auth/me");
      if (!me?.user) return null;
      const pharmacies = me.pharmacies || [];
      return {
        id: me.user.id,
        email: me.user.email,
        name: me.user.fullName,
        role: me.user.role,
        phone: me.user.phone || "",
        pharmacies,
        warehouses: me.warehouses || [],
        pharmacyId: pharmacies[0]?.id,
      };
    } catch {
      return null;
    }
  }

  async login(email, password) {
    // Unified backend login — role is decided server-side.
    const user = await httpLogin(email, password);
    return user;
  }

  async logout() {
    await httpLogout();
  }

  // ============================================================================
  // Dashboard
  // ============================================================================

  async getDashboard() {
    // Compose from available data
    const [inventory, orders, purchaseOrders] = await Promise.all([
      this.getInventory({ limit: 100 }).catch(() => ({ data: [] })),
      this.getOrders({ limit: 50 }).catch(() => []),
      this.getPurchaseOrders({ limit: 50 }).catch(() => ({ data: [] })),
    ]);

    const totalMedicines = new Set(inventory.data.map(i => i.medicineId)).size;
    const lowStockCount = inventory.data.filter(i => i.availableQuantity > 0 && i.availableQuantity <= 10).length;
    const expiringSoonCount = inventory.data.filter(i => i.isExpiringSoon).length;

    return {
      metrics: {
        totalOrders: orders.length,
        pendingOrders: orders.filter(o => o.status === "placed" || o.status === "pending").length,
        acceptedOrders: orders.filter(o => o.status === "preparing" || o.status === "accepted").length,
        rejectedOrders: orders.filter(o => o.status === "rejected").length,
        warehouseMedicines: totalMedicines,
        warehouses: 0,
        lowStockCount,
        expiringSoonCount,
        purchaseOrdersCount: purchaseOrders.data.length,
        pendingPurchaseOrders: purchaseOrders.data.filter(o => o.status === "submitted").length,
      },
      recentOrders: orders.slice(0, 4),
      recentSearches: [],
      recommendedOffers: [],
      awaitingOrders: orders.filter(o => o.status === "placed").slice(0, 3),
      notifications: (await this.getNotifications()).slice(0, 5),
    };
  }

  async getFilterOptions() {
    const response = await request("/medicines?limit=100");
    const categories = [...new Set((response.items || []).map(m => m.drug_class).filter(Boolean))].map(c => ({ id: c, label: c }));
    const forms = [...new Set((response.items || []).map(m => m.dosage_form).filter(Boolean))].sort();
    const manufacturers = [...new Set((response.items || []).map(m => m.manufacturer).filter(Boolean))].sort();
    return { categories, forms, manufacturers };
  }

  // ============================================================================
  // Inventory Management
  // ============================================================================

  async getInventory(filters = {}) {
    const session = await this.getSession();
    if (!session?.pharmacies?.[0]) {
      throw new Error("No pharmacy assigned to this user");
    }
    const pharmacyId = session.pharmacies[0].id;

    const { search, category, stockStatus, page = 1, limit = 20 } = filters;
    const params = new URLSearchParams();
    if (search) params.set("query", search);
    params.set("page", page);
    params.set("limit", limit);

    const response = await request(`/pharmacy/${pharmacyId}/inventory?${params.toString()}`);
    const medicinesResponse = await request("/medicines?limit=100");
    const medicineIndex = new Map((medicinesResponse.items || []).map(m => [m.id, m]));

    const items = (response.items || []).map(item => {
      const med = medicineIndex.get(item.medicineId);
      return {
        id: `inv-${pharmacyId}-${item.medicineId}`,
        medicineId: String(item.medicineId),
        pharmacyId: String(pharmacyId),
        batchNumber: "",
        manufactureDate: "",
        expiryDate: "",
        quantity: item.quantity,
        reservedQuantity: 0,
        availableQuantity: item.quantity,
        damagedQuantity: 0,
        minStockLevel: 10,
        costPrice: 0,
        sellPrice: item.price || 0,
        location: "",
        isLowStock: item.quantity > 0 && item.quantity <= 10,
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
          name: item.nameEn,
          nameAr: item.nameAr,
          activeIngredient: item.genericName || "",
          strength: item.strength || "",
          form: item.dosageForm || "أقراص",
          packSize: "",
          category: "other",
          manufacturer: "",
          manufacturerAr: "",
          requiresPrescription: false,
        },
      };
    });

    let filtered = items;
    if (category) {
      filtered = filtered.filter(item => item.medicine?.category === category);
    }
    if (stockStatus && stockStatus !== "all") {
      switch (stockStatus) {
        case "in_stock":
          filtered = filtered.filter(item => item.availableQuantity > 10);
          break;
        case "low_stock":
          filtered = filtered.filter(item => item.availableQuantity > 0 && item.availableQuantity <= 10);
          break;
        case "out_of_stock":
          filtered = filtered.filter(item => item.availableQuantity === 0);
          break;
        case "expiring":
          filtered = filtered.filter(item => item.isExpiringSoon);
          break;
      }
    }

    const total = filtered.length;
    const totalPages = Math.ceil(total / limit);
    const start = (page - 1) * limit;

    return { data: filtered.slice(start, start + limit), meta: { page, limit, total, totalPages } };
  }

  async getInventoryItem(id) {
    const inventory = await this.getInventory({ limit: 100 });
    return inventory.data.find(item => item.id === id) || null;
  }

  async createInventoryItem(data) {
    const session = await this.getSession();
    if (!session?.pharmacies?.[0]) {
      throw new Error("No pharmacy assigned to this user");
    }
    const pharmacyId = session.pharmacies[0].id;

    await request(`/pharmacy/${pharmacyId}/inventory`, {
      method: "PUT",
      body: JSON.stringify({
        medicineId: parseInt(data.medicineId),
        quantity: data.quantity,
        price: data.price,
      }),
    });

    return {
      id: `inv-${pharmacyId}-${data.medicineId}`,
      ...data,
      availableQuantity: data.quantity,
      isLowStock: data.quantity < 10,
      isExpiringSoon: false,
      daysToExpiry: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  }

  async updateInventoryItem(id, data) {
    const session = await this.getSession();
    if (!session?.pharmacies?.[0]) {
      throw new Error("No pharmacy assigned to this user");
    }
    const pharmacyId = session.pharmacies[0].id;
    const medicineId = id.split("-").pop();

    await request(`/pharmacy/${pharmacyId}/inventory/${medicineId}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    });

    return { id, ...data, updatedAt: new Date().toISOString() };
  }

  async deleteInventoryItem(id) {
    const session = await this.getSession();
    if (!session?.pharmacies?.[0]) {
      throw new Error("No pharmacy assigned to this user");
    }
    const pharmacyId = session.pharmacies[0].id;
    const medicineId = id.split("-").pop();

    await request(`/pharmacy/${pharmacyId}/inventory/${medicineId}`, { method: "DELETE" });
  }

  async adjustStock(adjustment) {
    const { inventoryItemId, delta, reason } = adjustment;
    const session = await this.getSession();
    if (!session?.pharmacies?.[0]) {
      throw new Error("No pharmacy assigned to this user");
    }
    const pharmacyId = session.pharmacies[0].id;
    const medicineId = inventoryItemId.split("-").pop();

    const inventory = await this.getInventory({ limit: 100 });
    const item = inventory.data.find(i => i.id === inventoryItemId);
    if (!item) throw new Error("Inventory item not found");

    const newQuantity = Math.max(0, item.quantity + delta);
    await request(`/pharmacy/${pharmacyId}/inventory/${medicineId}`, {
      method: "PATCH",
      body: JSON.stringify({ quantity: newQuantity }),
    });

    return { ...item, quantity: newQuantity, availableQuantity: newQuantity, updatedAt: new Date().toISOString() };
  }

  async getStockMovements(filters = {}) {
    const session = await this.getSession();
    if (!session?.pharmacies?.[0]) {
      throw new Error("No pharmacy assigned to this user");
    }
    const pharmacyId = session.pharmacies[0].id;
    const { limit = 50 } = filters;

    const response = await request(`/pharmacy/${pharmacyId}/stock-history?limit=${limit}`);

    return {
      data: (response.items || []).map(m => ({
        id: String(m.id),
        inventoryItemId: String(m.medicineId),
        type: m.new_quantity > (m.old_quantity ?? 0) ? "in" : "out",
        quantity: Math.abs(m.new_quantity - (m.old_quantity ?? 0)),
        previousQuantity: m.old_quantity ?? 0,
        newQuantity: m.new_quantity,
        reason: "",
        referenceId: undefined,
        referenceType: undefined,
        performedBy: String(m.changedBy),
        createdAt: m.createdAt,
      })),
      meta: { page: 1, limit, total: response.items?.length || 0, totalPages: 1 },
    };
  }

  // ============================================================================
  // Marketplace (Warehouse Search)
  // ============================================================================

  async searchMedicines(filters = {}) {
    const { q, category, form, warehouseId, priceMin, priceMax, availability, requiresPrescription, sort = "name", page = 1, limit = 20 } = filters;

    if (!q || !String(q).trim()) {
      // Backend /warehouses/search requires a non-empty `query` (there is no
      // browse-all endpoint yet — Phase-3 gap). Fall back to the catalog so the
      // screens list medicines instead of failing with 400; warehouse offers and
      // prices appear as soon as the pharmacist types a search term.
      const catalog = await request("/medicines?limit=100");
      return (catalog.items || [])
        .map(m => ({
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
          offers: [],
          bestPrice: 0,
          bestDiscount: 0,
          maxQuantity: 0,
          anyAvailable: false,
        }))
        .filter(item =>
          (!category || item.medicine.category === category) &&
          (!form || item.medicine.form === form) &&
          (requiresPrescription === undefined || requiresPrescription === "" ? true : item.medicine.requiresPrescription === requiresPrescription),
        )
        .sort((a, b) => a.medicine.nameAr.localeCompare(b.medicine.nameAr, "ar"));
    }

    const params = new URLSearchParams();
    if (q) params.set("query", q);
    params.set("lat", "30.0444");
    params.set("lng", "31.2357");
    params.set("radiusKm", "100");
    params.set("sort", sort === "price" ? "nearest" : "nearest");
    params.set("limit", limit.toString());
    params.set("includeDemo", "false");

    const response = await request(`/warehouses/search?${params.toString()}`);

    const results = (response.warehouses || []).flatMap(warehouse =>
      (warehouse.availableMedicines || []).map(med => ({
        medicine: {
          id: String(med.medicineId),
          name: med.nameEn,
          nameAr: med.nameAr,
          activeIngredient: "",
          strength: "",
          form: "أقراص",
          packSize: "",
          category: category || "other",
          manufacturer: "",
          manufacturerAr: "",
          requiresPrescription: false,
        },
        offers: [{
          id: `offer-${warehouse.id}-${med.medicineId}`,
          medicineId: String(med.medicineId),
          warehouseId: String(warehouse.id),
          price: med.price || 0,
          discountPercentage: 0,
          discountFlat: 0,
          availability: med.isDemo ? "in_stock" : (med.quantity > 0 ? (med.quantity < 20 ? "low_stock" : "in_stock") : "out_of_stock"),
          availableQuantity: med.quantity,
          minOrderQuantity: 1,
          maxOrderQuantity: 100,
          validFrom: new Date().toISOString().split("T")[0],
          validTo: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
          isActive: true,
          effectivePrice: med.price || 0,
        }],
        bestPrice: med.price || 0,
        bestDiscount: 0,
        maxQuantity: med.quantity,
        anyAvailable: med.quantity > 0,
      }))
    );

    return results.slice((page - 1) * limit, page * limit);
  }

  async getMedicineDetails(id) {
    const medResponse = await request(`/medicines/${id}`).catch(() => null);
    if (!medResponse) return null;

    // Get offers from warehouses for this medicine
    const offersResponse = await request(`/warehouses/search?query=${encodeURIComponent(medResponse.name_en)}&lat=30.0444&lng=31.2357&radiusKm=100&limit=20`).catch(() => ({ warehouses: [] }));

    const offers = (offersResponse.warehouses || []).flatMap(warehouse =>
      (warehouse.availableMedicines || [])
        .filter(m => String(m.medicineId) === String(id))
        .map(med => ({
          id: `offer-${warehouse.id}-${med.medicineId}`,
          medicineId: String(med.medicineId),
          warehouseId: String(warehouse.id),
          warehouse: { id: String(warehouse.id), name: warehouse.name, nameAr: warehouse.name },
          price: med.price || 0,
          discountPercentage: 0,
          discountFlat: 0,
          availability: med.quantity > 0 ? (med.quantity < 20 ? "low_stock" : "in_stock") : "out_of_stock",
          availableQuantity: med.quantity,
          minOrderQuantity: 1,
          maxOrderQuantity: 100,
          validFrom: new Date().toISOString().split("T")[0],
          validTo: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
          isActive: true,
          effectivePrice: med.price || 0,
        }))
    );

    return {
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
      offers: offers.sort((a, b) => a.effectivePrice - b.effectivePrice),
    };
  }

  async getWarehouseOffers(medicineId) {
    const offersResponse = await request(`/warehouses/search?query=&lat=30.0444&lng=31.2357&radiusKm=100&limit=100`).catch(() => ({ warehouses: [] }));
    return (offersResponse.warehouses || []).flatMap(warehouse =>
      (warehouse.availableMedicines || [])
        .filter(m => String(m.medicineId) === String(medicineId))
        .map(med => ({
          id: `offer-${warehouse.id}-${med.medicineId}`,
          medicineId: String(med.medicineId),
          warehouseId: String(warehouse.id),
          warehouse: { id: String(warehouse.id), name: warehouse.name, nameAr: warehouse.name },
          price: med.price || 0,
          discountPercentage: 0,
          discountFlat: 0,
          availability: med.quantity > 0 ? (med.quantity < 20 ? "low_stock" : "in_stock") : "out_of_stock",
          availableQuantity: med.quantity,
          minOrderQuantity: 1,
          maxOrderQuantity: 100,
          validFrom: new Date().toISOString().split("T")[0],
          validTo: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
          isActive: true,
          effectivePrice: med.price || 0,
        }))
    ).sort((a, b) => a.effectivePrice - b.effectivePrice);
  }

  async getWarehouses(filters = {}) {
    const { search, area, isActive } = filters;
    const params = new URLSearchParams();
    if (search) params.set("city", search);
    const response = await request(`/warehouses?${params.toString()}`);

    return (response.items || []).map(w => ({
      ...w,
      id: String(w.id),
      medicineCount: 0,
      availableOffers: 0,
    }));
  }

  async getWarehouseDetails(id) {
    const response = await request(`/warehouses/${id}/inventory`);
    const offers = (response.items || []).map(item => ({
      id: `offer-${id}-${item.medicineId}`,
      medicineId: String(item.medicineId),
      warehouseId: String(id),
      price: item.price || 0,
      discountPercentage: 0,
      discountFlat: 0,
      availability: item.quantity > 0 ? "in_stock" : "out_of_stock",
      availableQuantity: item.quantity,
      minOrderQuantity: 1,
      maxOrderQuantity: 100,
      validFrom: new Date().toISOString().split("T")[0],
      validTo: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
      isActive: true,
      effectivePrice: item.price || 0,
    }));

    return { warehouse: { id: String(id) }, offers, medicineCount: offers.length };
  }

  // ============================================================================
  // Cart & Purchase Orders (Supply Orders)
  // ============================================================================

  async getCart() {
    if (typeof window === "undefined") return { warehouseId: null, rows: [], subtotal: 0, discountTotal: 0, total: 0 };
    try {
      const stored = localStorage.getItem("maros-pharmacist-cart-v1");
      return stored ? JSON.parse(stored) : { warehouseId: null, rows: [], subtotal: 0, discountTotal: 0, total: 0 };
    } catch {
      return { warehouseId: null, rows: [], subtotal: 0, discountTotal: 0, total: 0 };
    }
  }

  async addToCart(offerId, quantity = 1) {
    const cart = await this.getCart();
    const warehouseId = offerId.split("-")[1];
    if (cart.warehouseId && cart.warehouseId !== warehouseId) {
      throw new Error("السلة مرتبطة بمخزن آخر. أفرغ السلة أولاً.");
    }
    cart.warehouseId = warehouseId;
    const existing = cart.rows.find(r => r.offer?.id === offerId);
    if (existing) {
      existing.quantity += quantity;
    } else {
      cart.rows.push({ offer: { id: offerId }, quantity });
    }
    if (typeof window !== "undefined") {
      localStorage.setItem("maros-pharmacist-cart-v1", JSON.stringify(cart));
    }
    return cart;
  }

  async updateCartItem(offerId, quantity) {
    const cart = await this.getCart();
    if (quantity < 1) return this.removeCartItem(offerId);
    cart.rows = cart.rows.map(r => (r.offer?.id === offerId ? { ...r, quantity } : r));
    if (typeof window !== "undefined") {
      localStorage.setItem("maros-pharmacist-cart-v1", JSON.stringify(cart));
    }
    return cart;
  }

  async removeCartItem(offerId) {
    const cart = await this.getCart();
    cart.rows = cart.rows.filter(r => r.offer?.id !== offerId);
    if (cart.rows.length === 0) cart.warehouseId = null;
    if (typeof window !== "undefined") {
      localStorage.setItem("maros-pharmacist-cart-v1", JSON.stringify(cart));
    }
    return cart;
  }

  async clearCart() {
    const cart = { warehouseId: null, rows: [], subtotal: 0, discountTotal: 0, total: 0 };
    if (typeof window !== "undefined") {
      localStorage.setItem("maros-pharmacist-cart-v1", JSON.stringify(cart));
    }
    return cart;
  }

  async getPurchaseOrders(filters = {}) {
    const session = await this.getSession();
    if (!session?.pharmacies?.[0]) {
      throw new Error("No pharmacy assigned to this user");
    }
    const pharmacyId = session.pharmacies[0].id;
    const { status, warehouseId, limit = 50 } = filters;

    const params = new URLSearchParams();
    if (status) params.set("status", status);
    if (warehouseId) params.set("warehouseId", warehouseId);
    params.set("limit", limit.toString());

    const response = await request(`/pharmacy/${pharmacyId}/purchase-orders?${params.toString()}`);
    const medicinesResponse = await request("/medicines?limit=100");
    const medicineIndex = new Map((medicinesResponse.items || []).map(m => [m.id, m]));

    return {
      data: (response.items || []).map(o => ({
        ...o,
        id: String(o.id),
        orderNumber: `PO-${o.id}`,
        pharmacyId: String(o.pharmacyId),
        warehouseId: String(o.warehouseId),
        status: o.status,
        items: (o.items || []).map(item => ({
          ...item,
          medicineId: String(item.medicineId),
          medicine: medicineIndex.get(item.medicineId) ? {
            id: String(medicineIndex.get(item.medicineId).id),
            name: medicineIndex.get(item.medicineId).name_en,
            nameAr: medicineIndex.get(item.medicineId).name_ar,
            activeIngredient: medicineIndex.get(item.medicineId).generic_name || "",
            strength: medicineIndex.get(item.medicineId).strength || "",
            form: medicineIndex.get(item.medicineId).dosage_form || "أقراص",
            packSize: "",
            category: medicineIndex.get(item.medicineId).drug_class || "other",
            manufacturer: medicineIndex.get(item.medicineId).manufacturer || "",
            manufacturerAr: medicineIndex.get(item.medicineId).manufacturer || "",
            requiresPrescription: Boolean(medicineIndex.get(item.medicineId).requires_prescription),
          } : null,
          lineTotal: item.unitPrice === null ? null : (item.unitPrice - (item.discount || 0)) * item.quantity,
        })),
        total: o.totalEgp,
      })),
      meta: { page: 1, limit, total: response.items?.length || 0, totalPages: 1 },
    };
  }

  async getPurchaseOrderById(id) {
    const session = await this.getSession();
    if (!session?.pharmacies?.[0]) {
      throw new Error("No pharmacy assigned to this user");
    }
    const pharmacyId = session.pharmacies[0].id;

    const response = await request(`/pharmacy/${pharmacyId}/purchase-orders/${id}`);
    const medicinesResponse = await request("/medicines?limit=100");
    const medicineIndex = new Map((medicinesResponse.items || []).map(m => [m.id, m]));

    return {
      ...response,
      id: String(response.id),
      orderNumber: `PO-${response.id}`,
      pharmacyId: String(response.pharmacyId),
      warehouseId: String(response.warehouseId),
      items: (response.items || []).map(item => ({
        ...item,
        medicineId: String(item.medicineId),
        medicine: medicineIndex.get(item.medicineId) ? {
          id: String(medicineIndex.get(item.medicineId).id),
          name: medicineIndex.get(item.medicineId).name_en,
          nameAr: medicineIndex.get(item.medicineId).name_ar,
          activeIngredient: medicineIndex.get(item.medicineId).generic_name || "",
          strength: medicineIndex.get(item.medicineId).strength || "",
          form: medicineIndex.get(item.medicineId).dosage_form || "أقراص",
          packSize: "",
          category: medicineIndex.get(item.medicineId).drug_class || "other",
          manufacturer: medicineIndex.get(item.medicineId).manufacturer || "",
          manufacturerAr: medicineIndex.get(item.medicineId).manufacturer || "",
          requiresPrescription: Boolean(medicineIndex.get(item.medicineId).requires_prescription),
        } : null,
        lineTotal: item.unitPrice === null ? null : (item.unitPrice - (item.discount || 0)) * item.quantity,
      })),
    };
  }

  async createPurchaseOrder({ items, notes = "" }) {
    const session = await this.getSession();
    if (!session?.pharmacies?.[0]) {
      throw new Error("No pharmacy assigned to this user");
    }
    const pharmacyId = session.pharmacies[0].id;

    // Get warehouseId from first offer
    const firstOfferId = items[0]?.offerId;
    const warehouseId = firstOfferId?.split("-")[1];
    if (!warehouseId) throw new Error("Invalid offer ID");

    // Get offer details to build the order
    const offersResponse = await request(`/warehouses/search?lat=30.0444&lng=31.2357&radiusKm=100&limit=100`).catch(() => ({ warehouses: [] }));
    const offers = (offersResponse.warehouses || []).flatMap(w =>
      (w.availableMedicines || []).map(m => ({
        id: `offer-${w.id}-${m.medicineId}`,
        medicineId: String(m.medicineId),
        warehouseId: String(w.id),
        price: m.price || 0,
      }))
    );

    const orderItems = items.map(item => {
      const offer = offers.find(o => o.id === item.offerId);
      if (!offer) throw new Error(`Offer not found: ${item.offerId}`);
      return {
        medicineId: parseInt(offer.medicineId),
        quantity: item.quantity,
      };
    });

    const response = await request(`/pharmacy/${pharmacyId}/purchase-orders`, {
      method: "POST",
      body: JSON.stringify({
        warehouseId: parseInt(warehouseId),
        items: orderItems,
      }),
    });

    // Clear cart after successful order
    await this.clearCart();

    return {
      ...response,
      id: String(response.id),
      orderNumber: `PO-${response.id}`,
    };
  }

  // ============================================================================
  // Patient Orders (Orders from Patients)
  // ============================================================================

  async getOrders(filters = {}) {
    const session = await this.getSession();
    if (!session?.pharmacies?.[0]) {
      throw new Error("No pharmacy assigned to this user");
    }
    const pharmacyId = session.pharmacies[0].id;
    const { status, limit = 50 } = filters;

    const params = new URLSearchParams();
    if (status) params.set("status", status);
    params.set("limit", limit.toString());

    const response = await request(`/pharmacy/${pharmacyId}/orders?${params.toString()}`);
    const medicinesResponse = await request("/medicines?limit=100");
    const medicineIndex = new Map((medicinesResponse.items || []).map(m => [m.id, m]));

    return (response.items || []).map(o => ({
        ...o,
        id: String(o.id),
        pharmacyId: String(o.pharmacyId),
        patientId: String(o.patientId),
        status: o.status,
        items: (o.items || []).map(item => ({
          ...item,
          medicineId: String(item.medicineId),
          medicine: medicineIndex.get(item.medicineId) ? {
            id: String(medicineIndex.get(item.medicineId).id),
            name: medicineIndex.get(item.medicineId).name_en,
            nameAr: medicineIndex.get(item.medicineId).name_ar,
            activeIngredient: medicineIndex.get(item.medicineId).generic_name || "",
            strength: medicineIndex.get(item.medicineId).strength || "",
            form: medicineIndex.get(item.medicineId).dosage_form || "أقراص",
            packSize: "",
            category: medicineIndex.get(item.medicineId).drug_class || "other",
            manufacturer: medicineIndex.get(item.medicineId).manufacturer || "",
            manufacturerAr: medicineIndex.get(item.medicineId).manufacturer || "",
            requiresPrescription: Boolean(medicineIndex.get(item.medicineId).requires_prescription),
          } : null,
          lineTotal: item.unitPrice * item.quantity,
        })),
        total: o.totalEgp,
      }));
  }

  async getOrderById(id) {
    const session = await this.getSession();
    if (!session?.pharmacies?.[0]) {
      throw new Error("No pharmacy assigned to this user");
    }
    const pharmacyId = session.pharmacies[0].id;

    const response = await request(`/pharmacy/${pharmacyId}/orders/${id}`);
    const medicinesResponse = await request("/medicines?limit=100");
    const medicineIndex = new Map((medicinesResponse.items || []).map(m => [m.id, m]));

    return {
      ...response,
      id: String(response.id),
      pharmacyId: String(response.pharmacyId),
      patientId: String(response.patientId),
      items: (response.items || []).map(item => ({
        ...item,
        medicineId: String(item.medicineId),
        medicine: medicineIndex.get(item.medicineId) ? {
          id: String(medicineIndex.get(item.medicineId).id),
          name: medicineIndex.get(item.medicineId).name_en,
          nameAr: medicineIndex.get(item.medicineId).name_ar,
          activeIngredient: medicineIndex.get(item.medicineId).generic_name || "",
          strength: medicineIndex.get(item.medicineId).strength || "",
          form: medicineIndex.get(item.medicineId).dosage_form || "أقراص",
          packSize: "",
          category: medicineIndex.get(item.medicineId).drug_class || "other",
          manufacturer: medicineIndex.get(item.medicineId).manufacturer || "",
          manufacturerAr: medicineIndex.get(item.medicineId).manufacturer || "",
          requiresPrescription: Boolean(medicineIndex.get(item.medicineId).requires_prescription),
        } : null,
        lineTotal: item.unitPrice * item.quantity,
      })),
    };
  }

  async updateOrderStatus(id, status) {
    const session = await this.getSession();
    if (!session?.pharmacies?.[0]) {
      throw new Error("No pharmacy assigned to this user");
    }
    const pharmacyId = session.pharmacies[0].id;

    const response = await request(`/pharmacy/${pharmacyId}/orders/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    });

    return {
      ...response,
      id: String(response.id),
      pharmacyId: String(response.pharmacyId),
      patientId: String(response.patientId),
      items: (response.items || []).map(item => ({
        ...item,
        medicineId: String(item.medicineId),
      })),
    };
  }

  // Patient order specific actions
  async getPatientOrders(filters = {}) {
    return this.getOrders(filters);
  }

  async getPatientOrderById(id) {
    return this.getOrderById(id);
  }

  async acceptPatientOrder(id) {
    return this.updateOrderStatus(id, "accepted");
  }

  async rejectPatientOrder(id, reason) {
    return this.updateOrderStatus(id, "rejected");
  }

  async reviewPrescription(id, decision, reason) {
    const session = await this.getSession();
    if (!session?.pharmacies?.[0]) {
      throw new Error("No pharmacy assigned to this user");
    }
    const pharmacyId = session.pharmacies[0].id;

    const response = await request(`/pharmacy/${pharmacyId}/orders/${id}/prescription`, {
      method: "POST",
      body: JSON.stringify({ decision, reason }),
    });

    return response;
  }

  async updatePatientOrderStatus(id, status) {
    return this.updateOrderStatus(id, status);
  }

  async getPatientOrderSummary() {
    const orders = await this.getOrders({ limit: 100 });
    const all = orders;
    return {
      total: all.length,
      newOrders: all.filter(o => o.status === "placed" || o.status === "pending").length,
      awaitingRx: all.filter(o => o.requiresPrescription && !o.rxUploaded).length,
      accepted: all.filter(o => o.status === "accepted").length,
      received: all.filter(o => o.status === "received").length,
      preparing: all.filter(o => o.status === "preparing").length,
      out: all.filter(o => o.status === "out").length,
      delivered: all.filter(o => o.status === "delivered").length,
      rejected: all.filter(o => o.status === "rejected").length,
      latest: all.slice(0, 4),
    };
  }

  async getPatientOrderNotifications() {
    return this.getNotifications();
  }

  async markPatientNotificationAsRead(id) {
    return this.markNotificationAsRead(id);
  }

  async markAllPatientNotificationsAsRead() {
    return this.markAllNotificationsAsRead();
  }

  async resetPatientOrdersDemo() {
    if (typeof window !== "undefined") {
      localStorage.removeItem("maros-pharmacist-patient-orders-v1");
    }
  }

  // ============================================================================
  // Profile & Notifications
  // ============================================================================

  async getProfile() {
    const session = await this.getSession();
    return session || null;
  }

  async updateProfile(data) {
    const session = await this.getSession();
    return { ...session, ...data };
  }

  async getNotifications() {
    const session = await this.getSession();
    if (!session?.pharmacies?.[0]) {
      return [];
    }
    const pharmacyId = session.pharmacies[0].id;

    const response = await request(`/pharmacy/${pharmacyId}/notifications?limit=50`);
    return (response.items || []).map(n => ({
      id: String(n.id),
      type: n.type,
      title: n.title,
      body: n.body,
      read: n.read,
      data: n.data,
      createdAt: n.createdAt,
    }));
  }

  async markNotificationAsRead(id) {
    const session = await this.getSession();
    if (!session?.pharmacies?.[0]) {
      return;
    }
    const pharmacyId = session.pharmacies[0].id;

    await request(`/pharmacy/${pharmacyId}/notifications/${id}/read`, {
      method: "PATCH",
    });
  }

  async markAllNotificationsAsRead() {
    const session = await this.getSession();
    if (!session?.pharmacies?.[0]) {
      return;
    }
    const pharmacyId = session.pharmacies[0].id;

    await request(`/pharmacy/${pharmacyId}/notifications/read-all`, {
      method: "POST",
    });
  }

  async getRecentSearches() {
    if (typeof window === "undefined") return [];
    try {
      const stored = localStorage.getItem("maros-pharmacist-recent-searches-v1");
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  }

  async addRecentSearch(query) {
    if (typeof window === "undefined") return [];
    const searches = await this.getRecentSearches();
    const updated = [query, ...searches.filter(s => s !== query)].slice(0, 10);
    localStorage.setItem("maros-pharmacist-recent-searches-v1", JSON.stringify(updated));
    return updated;
  }

  async resetDemo() {
    if (typeof window !== "undefined") {
      localStorage.removeItem("maros-pharmacist-v1");
      localStorage.removeItem("maros-pharmacist-cart-v1");
      localStorage.removeItem("maros-pharmacist-recent-searches-v1");
      localStorage.removeItem("maros-pharmacist-token");
    }
  }

  async canCancelOrder(id) {
    const order = await this.getOrderById(id);
    const cancellableStatuses = ["draft", "placed", "pending"];
    return order && cancellableStatuses.includes(order.status);
  }
}