// MARO Platform - Patient Service (Backend Integration)
// Replaces mock patient service with real backend API calls
// Features not yet supported by backend use localStorage fallback

import {
  searchService,
  medicinesService,
  ordersService,
  patientService as patientApi,
} from "@/lib/api/services";
import { mapMedicineSearchResult, mapPharmacy, mapOrder, mapPharmacyInventoryItem } from "@/lib/api/mappers";
import type {
  MedicineSearchResponse,
  PharmacyWithMedicines,
  Pharmacy,
  PharmacyInventoryItem,
  OrderResponse,
  AddressResponse,
  SavedMedicineResponse,
  NotificationResponse,
} from "@/types/api";
import type {
  Medicine as FrontendMedicine,
  MedicineSearchResult,
  Pharmacy as FrontendPharmacy,
  MedicineOffer as FrontendMedicineOffer,
  PatientOrder,
  Cart,
  CartItem,
  SavedMedicine,
  SearchHistoryItem,
  Notification,
  Address,
  UserSession,
} from "@/types";

// Local storage keys for features not yet in backend
const STORAGE_KEYS = {
  PATIENT_PROFILE: "maros-patient-profile-v1",
  PATIENT_ADDRESSES: "maros-patient-addresses-v1",
  PATIENT_FAVORITES: "maros-patient-favorites-v1",
  PATIENT_SEARCH_HISTORY: "maros-patient-search-history-v1",
  PATIENT_NOTIFICATIONS: "maros-patient-notifications-v1",
  PATIENT_CART: "maros-patient-cart-v1",
  PATIENT_ORDERS: "maros-patient-orders-v1",
};

// Demo email for migration
const DEMO_EMAIL = "patient@demo.maro";

function getSessionEmail(): string {
  if (typeof window === "undefined") return "guest";
  try {
    const raw = localStorage.getItem("maros-auth-v1");
    if (!raw) return "guest";
    const parsed = JSON.parse(raw);
    if (parsed?.expiresAt && Date.parse(parsed.expiresAt) <= Date.now()) return "guest";
    return parsed?.session?.email?.toLowerCase() || "guest";
  } catch {
    return "guest";
  }
}

function scopedKey(base: string): string {
  return `${base}:${getSessionEmail()}`;
}

function readScoped<T>(base: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const scoped = localStorage.getItem(scopedKey(base));
    if (scoped !== null) return JSON.parse(scoped);
    // Migrate legacy demo data
    if (getSessionEmail() === DEMO_EMAIL) {
      const legacy = localStorage.getItem(base);
      if (legacy !== null) {
        const parsed = JSON.parse(legacy);
        localStorage.setItem(scopedKey(base), legacy);
        localStorage.removeItem(base);
        return parsed;
      }
    }
    return fallback;
  } catch {
    return fallback;
  }
}

function writeScoped(base: string, value: unknown): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(scopedKey(base), JSON.stringify(value));
  } catch (e) {
    console.warn(`Failed to store ${base}:`, e);
  }
}

function generateId(prefix = "id"): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function normalizeAddresses(addresses: Address[]): Address[] {
  return (addresses || []).filter(Boolean).map((address, index) => ({
    ...address,
    id: address.id || `addr-${index + 1}`,
    isDefault: Boolean(address.isDefault),
  }));
}

function mapAddress(api: AddressResponse): Address {
  return {
    id: String(api.id),
    label: api.label,
    street: api.street,
    building: api.building || "",
    floor: api.floor || "",
    apt: api.apt || "",
    notes: api.notes || "",
    phone: api.phone || "",
    isDefault: Boolean(api.isDefault),
    lat: api.lat ?? undefined,
    lng: api.lng ?? undefined,
    createdAt: api.createdAt,
    updatedAt: api.updatedAt,
  };
}

function mapSavedMedicine(api: SavedMedicineResponse): SavedMedicine & { medicine?: FrontendMedicine } {
  return {
    medicineId: String(api.medicineId),
    savedAt: api.savedAt,
    notes: api.notes || "",
    priceAlert: Boolean(api.priceAlert),
    targetPrice: api.targetPrice ?? undefined,
    medicine: {
      id: String(api.medicine.id),
      name: api.medicine.nameEn,
      nameAr: api.medicine.nameAr,
      activeIngredient: api.medicine.genericName || "",
      strength: api.medicine.strength || "",
      form: (api.medicine.dosageForm as FrontendMedicine["form"]) || "أقراص",
      packSize: "",
      category: "other",
      manufacturer: "",
      manufacturerAr: "",
      barcode: api.medicine.barcode || undefined,
      requiresPrescription: false,
    },
  };
}

function mapNotification(api: NotificationResponse): Notification {
  return {
    id: String(api.id),
    userId: "",
    type: api.type as Notification["type"],
    title: api.title,
    body: api.body,
    read: Boolean(api.read),
    metadata: api.data ?? undefined,
    createdAt: api.createdAt,
    updatedAt: api.createdAt,
  };
}

// ============================================================================
// Patient Service Class
// ============================================================================

class PatientService {
  // ---------------------------------------------------------------------------
  // Medicines & Search (Backend API)
  // ---------------------------------------------------------------------------

  async searchMedicines(filters: {
    q?: string;
    category?: string;
    form?: string;
    manufacturer?: string;
    priceMin?: number;
    priceMax?: number;
    availability?: "in_stock" | "low_stock" | "out_of_stock";
    sort?: "price" | "discount" | "quantity" | "name" | "relevance";
    page?: number;
    limit?: number;
  } = {}): Promise<{ data: MedicineSearchResult[]; meta: { page: number; limit: number; total: number; totalPages: number } }> {
    const { q, category, form, manufacturer, priceMin, priceMax, availability, sort, page = 1, limit = 20 } = filters;

    try {
      // Use backend search API (requires location)
      // For now, we'll use the medicine catalog + local filtering for non-location searches
      // The full search/medicines endpoint requires lat/lng

      // If user has location, use the search endpoint
      // For now, use medicine catalog with local filtering
      const response = await medicinesService.list(q, page, limit * 5); // Get more for filtering

      let results = response.items;

      // Apply filters locally (since backend search/medicines needs location)
      if (category) {
        results = results.filter(m => m.drug_class === category);
      }
      if (form) {
        results = results.filter(m => m.dosage_form === form);
      }
      if (manufacturer) {
        results = results.filter(m => m.manufacturer === manufacturer);
      }
      // Note: price/availability filtering requires pharmacy data

      // Convert to frontend format
      const mapped = results.map(medicine => {
        // For now, create mock offers since we don't have pharmacy data without location
        // In real implementation, this would call searchService.searchMedicines with lat/lng
        return {
          medicine: {
            id: String(medicine.id),
            name: medicine.name_en,
            nameAr: medicine.name_ar,
            activeIngredient: medicine.generic_name || "",
            strength: medicine.strength || "",
            form: (medicine.dosage_form as FrontendMedicine["form"]) || "أقراص",
            packSize: "",
            category: medicine.drug_class || "other",
            manufacturer: medicine.manufacturer || "",
            manufacturerAr: medicine.manufacturer || "",
            barcode: medicine.barcode || undefined,
            requiresPrescription: false,
            categoryLabel: medicine.drug_class || undefined,
          },
          offers: [] as FrontendMedicineOffer[],
          bestPrice: medicine.reference_price_egp || 0,
          bestDiscount: 0,
          maxQuantity: 0,
          anyAvailable: false,
        };
      });

      // Pagination
      const total = mapped.length;
      const totalPages = Math.ceil(total / limit);
      const start = (page - 1) * limit;
      const data = mapped.slice(start, start + limit);

      return { data, meta: { page, limit, total, totalPages } };
    } catch (error) {
      console.error("Search medicines error:", error);
      return { data: [], meta: { page, limit, total: 0, totalPages: 0 } };
    }
  }

  async getMedicineDetails(id: string): Promise<{ medicine: FrontendMedicine; offers: FrontendMedicineOffer[] } | null> {
    try {
      const medicine = await medicinesService.getById(parseInt(id));
      return {
        medicine: {
          id: String(medicine.id),
          name: medicine.name_en,
          nameAr: medicine.name_ar,
          activeIngredient: medicine.generic_name || "",
          strength: medicine.strength || "",
          form: (medicine.dosage_form as FrontendMedicine["form"]) || "أقراص",
          packSize: "",
          category: medicine.drug_class || "other",
          manufacturer: medicine.manufacturer || "",
          manufacturerAr: medicine.manufacturer || "",
          barcode: medicine.barcode || undefined,
          requiresPrescription: false,
          categoryLabel: medicine.drug_class || undefined,
        },
        offers: [],
      };
    } catch (error) {
      console.error("Get medicine details error:", error);
      return null;
    }
  }

  async getMedicineOffers(medicineId: string): Promise<FrontendMedicineOffer[]> {
    // Requires location - not implemented without lat/lng
    return [];
  }

  async searchNearbyMedicines(params: {
    query?: string;
    medicineId?: number;
    lat: number;
    lng: number;
    radiusKm?: number;
    sort?: "nearest" | "farthest";
    minStock?: number;
    limit?: number;
    includeDemo?: boolean;
  }): Promise<MedicineSearchResponse> {
    return searchService.searchMedicines(params);
  }

  // ---------------------------------------------------------------------------
  // Pharmacies (Backend API)
  // ---------------------------------------------------------------------------

  async getAvailablePharmacies(medicineId: string): Promise<FrontendMedicineOffer[]> {
    // Requires location
    return [];
  }

  async getPharmacyDetails(id: string): Promise<{ pharmacy: FrontendPharmacy; offers: FrontendMedicineOffer[] } | null> {
    try {
      const pharmacy = await searchService.getPharmacy(parseInt(id));
      return {
        pharmacy: mapPharmacy(pharmacy),
        offers: [],
      };
    } catch (error) {
      console.error("Get pharmacy details error:", error);
      return null;
    }
  }

  async searchPharmacies(query: string, filters?: { 
    area?: string; 
    isOpen?: boolean;
    lat?: number;
    lng?: number;
    radiusKm?: number;
    sort?: "nearest" | "farthest";
    page?: number;
    limit?: number;
  }): Promise<FrontendPharmacy[]> {
    try {
      const response = await searchService.getPharmacies({ 
        city: filters?.area,
        lat: filters?.lat,
        lng: filters?.lng,
        radiusKm: filters?.radiusKm,
        sort: filters?.sort,
        page: filters?.page,
        limit: filters?.limit,
      });
      return response.items.map(mapPharmacy);
    } catch (error) {
      console.error("Search pharmacies error:", error);
      return [];
    }
  }

  // ---------------------------------------------------------------------------
  // Profile (LocalStorage - no backend API yet)
  // ---------------------------------------------------------------------------

  async getProfile(): Promise<{
    id: string;
    email: string;
    name: string;
    phone: string;
    avatar: string | null;
    addresses: Address[];
    selectedAddressId: string | null;
    favorites: string[];
    searchHistory: SearchHistoryItem[];
    notifications: Notification[];
    createdAt: string;
    updatedAt: string;
  }> {
    const local = readScoped(STORAGE_KEYS.PATIENT_PROFILE, null);
    try {
      const [profile, addresses] = await Promise.all([
        patientApi.getProfile(),
        patientApi.getAddresses(),
      ]);
      const mappedAddresses = addresses.items.map(mapAddress);
      const defaultAddress = mappedAddresses.find(address => address.isDefault);
      const merged = {
        id: String(profile.id),
        email: profile.email,
        name: profile.fullName,
        phone: profile.phone || "",
        avatar: local?.avatar ?? null,
        addresses: mappedAddresses,
        selectedAddressId: defaultAddress ? defaultAddress.id : null,
        favorites: local?.favorites ?? [],
        searchHistory: local?.searchHistory ?? [],
        notifications: [] as Notification[],
        createdAt: local?.createdAt ?? new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      writeScoped(STORAGE_KEYS.PATIENT_PROFILE, merged);
      return merged;
    } catch (error) {
      console.error("Get profile error:", error);
    }
    if (local) return local;

    // Create default profile from auth session
    const sessionEmail = getSessionEmail();
    const isDemo = sessionEmail === DEMO_EMAIL || sessionEmail === "guest";

    const newProfile = {
      id: isDemo ? "patient-demo-1" : `patient-${sessionEmail.replace(/[^a-z0-9]/g, "-")}`,
      email: sessionEmail,
      name: isDemo ? "أحمد محمد" : "مستخدم جديد",
      phone: isDemo ? "01001234567" : "",
      avatar: null,
      addresses: isDemo ? normalizeAddresses([
        { id: "addr-demo-1", label: "المنزل", street: "شارع النيل — المعادي", building: "12", floor: "3", apt: "8", notes: "الباب الأزرق يمين الشقة", phone: "01001234567", isDefault: true },
        { id: "addr-demo-2", label: "العمل", street: "شارع عباس العقاد — مدينة نصر", building: "7", floor: "2", apt: "11", notes: "استلام عند البواب", phone: "01111111112", isDefault: false },
      ]) : [],
      selectedAddressId: isDemo ? "addr-demo-1" : null,
      favorites: isDemo ? ["m1", "m3", "m11", "m44"] : [],
      searchHistory: [],
      notifications: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    writeScoped(STORAGE_KEYS.PATIENT_PROFILE, newProfile);
    return newProfile;
  }

  async updateProfile(data: Partial<any>): Promise<any> {
    try {
      const apiData: { fullName?: string; phone?: string | null } = {};
      if (typeof data.name === "string" && data.name.trim()) apiData.fullName = data.name.trim();
      if (typeof data.fullName === "string" && data.fullName.trim()) apiData.fullName = data.fullName.trim();
      if (data.phone !== undefined) apiData.phone = data.phone || null;
      if (Object.keys(apiData).length > 0) await patientApi.updateProfile(apiData);
    } catch (error) {
      console.error("Update profile error:", error);
    }
    const profile = await this.getProfile();
    const updated = { ...profile, ...data, updatedAt: new Date().toISOString() };
    writeScoped(STORAGE_KEYS.PATIENT_PROFILE, updated);
    return updated;
  }

  // ---------------------------------------------------------------------------
  // Addresses (Backend API with localStorage fallback)
  // ---------------------------------------------------------------------------

  async getAddresses(): Promise<Address[]> {
    try {
      const addresses = await patientApi.getAddresses();
      const mapped = addresses.items.map(mapAddress);
      writeScoped(STORAGE_KEYS.PATIENT_ADDRESSES, mapped);
      return mapped;
    } catch (error) {
      console.error("Get addresses error:", error);
    }
    return normalizeAddresses(readScoped(STORAGE_KEYS.PATIENT_ADDRESSES, []));
  }

  async saveAddress(address: Omit<Address, "id">): Promise<Address> {
    try {
      const created = await patientApi.createAddress({
        label: address.label || "العنوان",
        street: address.street,
        building: address.building || undefined,
        floor: address.floor || undefined,
        apt: address.apt || undefined,
        notes: address.notes || undefined,
        phone: address.phone || undefined,
        lat: address.lat,
        lng: address.lng,
        isDefault: Boolean(address.isDefault),
      });
      const mapped = mapAddress(created);
      // Keep the local cache in sync for offline reads.
      const cached = normalizeAddresses(readScoped(STORAGE_KEYS.PATIENT_ADDRESSES, []));
      const next = mapped.isDefault
        ? [...cached.map(entry => ({ ...entry, isDefault: false })), mapped]
        : [...cached, mapped];
      writeScoped(STORAGE_KEYS.PATIENT_ADDRESSES, next);
      return mapped;
    } catch (error) {
      console.error("Save address error:", error);
      throw error;
    }
  }

  async updateAddress(id: string, address: Partial<Address>): Promise<Address> {
    const updated = await patientApi.updateAddress(parseInt(id), {
      label: address.label,
      street: address.street,
      building: address.building,
      floor: address.floor,
      apt: address.apt,
      notes: address.notes,
      phone: address.phone,
      lat: address.lat,
      lng: address.lng,
      isDefault: address.isDefault,
    });
    const mapped = mapAddress(updated);
    const cached = await this.getAddresses();
    writeScoped(
      STORAGE_KEYS.PATIENT_ADDRESSES,
      mapped.isDefault
        ? cached.map(entry => (entry.id === mapped.id ? mapped : { ...entry, isDefault: false }))
        : cached.map(entry => (entry.id === mapped.id ? mapped : entry))
    );
    return mapped;
  }

  async deleteAddress(id: string): Promise<void> {
    await patientApi.deleteAddress(parseInt(id));
    const cached = await this.getAddresses();
    writeScoped(
      STORAGE_KEYS.PATIENT_ADDRESSES,
      cached.filter(entry => entry.id !== id)
    );
  }

  async setDefaultAddress(id: string): Promise<any> {
    const updated = await patientApi.updateAddress(parseInt(id), { isDefault: true });
    const mapped = mapAddress(updated);
    const profile = await this.getProfile();
    const nextProfile = { ...profile, selectedAddressId: mapped.id, updatedAt: new Date().toISOString() };
    writeScoped(STORAGE_KEYS.PATIENT_PROFILE, nextProfile);
    return nextProfile;
  }

  // ---------------------------------------------------------------------------
  // Saved Medicines / Favorites (Backend API with localStorage fallback)
  // ---------------------------------------------------------------------------

  normalizeFavorites(favorites: any[]): SavedMedicine[] {
    return (Array.isArray(favorites) ? favorites : []).map(entry =>
      typeof entry === "string"
        ? { medicineId: entry, savedAt: new Date().toISOString(), notes: "", priceAlert: false, targetPrice: null }
        : entry
    ).filter(entry => entry?.medicineId);
  }

  async getSavedMedicines(): Promise<(SavedMedicine & { medicine?: FrontendMedicine })[]> {
    try {
      const response = await patientApi.getSavedMedicines();
      return response.items.map(mapSavedMedicine);
    } catch (error) {
      console.error("Get saved medicines error:", error);
    }
    const favorites = this.normalizeFavorites(readScoped(STORAGE_KEYS.PATIENT_FAVORITES, []));
    const results = [];
    for (const entry of favorites) {
      const med = await this.getMedicineDetails(entry.medicineId);
      results.push({ ...entry, medicine: med?.medicine });
    }
    return results;
  }

  async saveMedicine(medicineId: string, notes = "", priceAlert = false, targetPrice = null): Promise<SavedMedicine> {
    const response = await patientApi.saveMedicine({
      medicineId: parseInt(medicineId),
      notes,
      priceAlert,
      targetPrice,
    });
    return mapSavedMedicine(response);
  }

  async unsaveMedicine(medicineId: string): Promise<void> {
    await patientApi.unsaveMedicine(parseInt(medicineId));
    const favorites = this.normalizeFavorites(readScoped(STORAGE_KEYS.PATIENT_FAVORITES, []));
    writeScoped(STORAGE_KEYS.PATIENT_FAVORITES, favorites.filter(e => e.medicineId !== medicineId));
  }

  async updateSavedMedicine(medicineId: string, data: Partial<SavedMedicine>): Promise<SavedMedicine> {
    const response = await patientApi.updateSavedMedicine(parseInt(medicineId), {
      notes: data.notes,
      priceAlert: data.priceAlert,
      targetPrice: data.targetPrice,
    });
    return mapSavedMedicine(response);
  }

  async getFavoritesCount(): Promise<number> {
    try {
      const response = await patientApi.getSavedMedicines();
      return response.items.length;
    } catch (error) {
      console.error("Get favorites count error:", error);
      return this.normalizeFavorites(readScoped(STORAGE_KEYS.PATIENT_FAVORITES, [])).length;
    }
  }

  // ---------------------------------------------------------------------------
  // Search History (LocalStorage - no backend API yet)
  // ---------------------------------------------------------------------------

  async getSearchHistory(): Promise<SearchHistoryItem[]> {
    return readScoped(STORAGE_KEYS.PATIENT_SEARCH_HISTORY, []);
  }

  async addSearchHistory(query: string, filters?: any, resultsCount?: number): Promise<void> {
    const cleanQuery = String(query || "").trim();
    if (!cleanQuery) return;
    const history = await this.getSearchHistory();
    const newEntry: SearchHistoryItem = {
      id: generateId("history"),
      query: cleanQuery,
      filters: filters || {},
      resultsCount: Number(resultsCount) || 0,
      searchedAt: new Date().toISOString(),
    };
    const updated = [newEntry, ...history.filter(h => h.query !== cleanQuery)].slice(0, 20);
    writeScoped(STORAGE_KEYS.PATIENT_SEARCH_HISTORY, updated);
  }

  async deleteSearchHistory(id: string): Promise<void> {
    const history = await this.getSearchHistory();
    writeScoped(STORAGE_KEYS.PATIENT_SEARCH_HISTORY, history.filter(entry => entry.id !== id));
  }

  async clearSearchHistory(): Promise<void> {
    writeScoped(STORAGE_KEYS.PATIENT_SEARCH_HISTORY, []);
  }

  // ---------------------------------------------------------------------------
  // Notifications (Backend API with localStorage fallback)
  // ---------------------------------------------------------------------------

  async getNotifications(): Promise<Notification[]> {
    try {
      const response = await patientApi.getNotifications({ limit: 50 });
      return response.items.map(mapNotification);
    } catch (error) {
      console.error("Get notifications error:", error);
    }
    return readScoped(STORAGE_KEYS.PATIENT_NOTIFICATIONS, []).sort(
      (a: Notification, b: Notification) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  async markNotificationRead(id: string): Promise<void> {
    try {
      await patientApi.markNotificationRead(parseInt(id));
    } catch (error) {
      console.error("Mark notification read error:", error);
      const notifications = readScoped<Notification[]>(STORAGE_KEYS.PATIENT_NOTIFICATIONS, []);
      writeScoped(
        STORAGE_KEYS.PATIENT_NOTIFICATIONS,
        notifications.map(notification => (notification.id === id ? { ...notification, read: true } : notification))
      );
    }
  }

  async markAllNotificationsRead(): Promise<void> {
    try {
      await patientApi.markAllNotificationsRead();
    } catch (error) {
      console.error("Mark all notifications read error:", error);
      const notifications = readScoped<Notification[]>(STORAGE_KEYS.PATIENT_NOTIFICATIONS, []);
      writeScoped(
        STORAGE_KEYS.PATIENT_NOTIFICATIONS,
        notifications.map(notification => ({ ...notification, read: true }))
      );
    }
  }

  async getUnreadNotificationCount(): Promise<number> {
    try {
      const response = await patientApi.getNotifications({ unreadOnly: true, limit: 50 });
      return response.unread;
    } catch (error) {
      console.error("Get unread notification count error:", error);
      return (await this.getNotifications()).filter(notification => !notification.read).length;
    }
  }

  // ---------------------------------------------------------------------------
  // Cart (LocalStorage - no backend cart API yet)
  // ---------------------------------------------------------------------------

  async getCart(): Promise<Cart> {
    const cart = readScoped(STORAGE_KEYS.PATIENT_CART, { items: [], pharmacyId: null });
    const items: CartItem[] = [];
    for (const item of cart.items) {
      const offer = await this.getOfferDetails(item.offerId);
      if (offer) {
        items.push({ offer, quantity: item.quantity });
      }
    }
    const subtotal = items.reduce((sum, item) => sum + item.offer.effectivePrice * item.quantity, 0);
    const pharmacyId = cart.pharmacyId || items[0]?.offer?.pharmacyId;
    const deliveryFee = 0; // Would need pharmacy details
    return { pharmacyId, items, subtotal, deliveryFee, total: subtotal + deliveryFee, count: items.reduce((sum, item) => sum + item.quantity, 0) };
  }

  private async getOfferDetails(offerId: string): Promise<FrontendMedicineOffer | null> {
    // Parse offerId to get pharmacyId and medicineId
    // Format: pharm-offer-{pharmacyId}-{medicineId} or offer-{warehouseId}-{medicineId}
    // For now, return null since we don't have a direct API for this
    return null;
  }

  async addToCart(offerId: string, quantity = 1): Promise<Cart> {
    const cart = readScoped(STORAGE_KEYS.PATIENT_CART, { items: [], pharmacyId: null });
    // Check pharmacy conflict
    if (cart.pharmacyId && cart.pharmacyId !== offerId.split("-")[2]) {
      throw new Error("السلة مرتبطة بصيدلية أخرى. أفرغ السلة أولاً.");
    }
    const existingIndex = cart.items.findIndex(item => item.offerId === offerId);
    const newQuantity = (existingIndex >= 0 ? cart.items[existingIndex].quantity : 0) + quantity;
    if (newQuantity > 3) throw new Error("الحد الأقصى 3 علب من نفس الدواء");

    let updatedItems;
    if (existingIndex >= 0) {
      updatedItems = cart.items.map((item, i) => (i === existingIndex ? { ...item, quantity: newQuantity } : item));
    } else {
      updatedItems = [...cart.items, { offerId, quantity }];
    }
    const updatedCart = { ...cart, pharmacyId: offerId.split("-")[2] || cart.pharmacyId, items: updatedItems };
    writeScoped(STORAGE_KEYS.PATIENT_CART, updatedCart);
    return this.getCart();
  }

  async updateCartItem(offerId: string, quantity: number): Promise<Cart> {
    if (quantity < 1) return this.removeCartItem(offerId);
    const cart = readScoped(STORAGE_KEYS.PATIENT_CART, { items: [], pharmacyId: null });
    const updatedItems = cart.items.map(item => (item.offerId === offerId ? { ...item, quantity } : item));
    writeScoped(STORAGE_KEYS.PATIENT_CART, { ...cart, items: updatedItems });
    return this.getCart();
  }

  async removeCartItem(offerId: string): Promise<Cart> {
    const cart = readScoped(STORAGE_KEYS.PATIENT_CART, { items: [], pharmacyId: null });
    const updatedItems = cart.items.filter(item => item.offerId !== offerId);
    writeScoped(STORAGE_KEYS.PATIENT_CART, { ...cart, items: updatedItems, pharmacyId: updatedItems.length > 0 ? cart.pharmacyId : null });
    return this.getCart();
  }

  async clearCart(): Promise<Cart> {
    writeScoped(STORAGE_KEYS.PATIENT_CART, { items: [], pharmacyId: null });
    return this.getCart();
  }

  // ---------------------------------------------------------------------------
  // Orders (Backend API)
  // ---------------------------------------------------------------------------

  async getOrders(filters: { status?: string; dateFrom?: string; dateTo?: string; page?: number; limit?: number } = {}): Promise<{ data: PatientOrder[]; meta: { page: number; limit: number; total: number; totalPages: number } }> {
    try {
      const response = await ordersService.getOrders(filters.limit || 50);
      const orders = response.items.map(mapOrder);
      return {
        data: orders,
        meta: { page: 1, limit: filters.limit || 50, total: orders.length, totalPages: 1 },
      };
    } catch (error) {
      console.error("Get orders error:", error);
      return { data: [], meta: { page: 1, limit: filters.limit || 50, total: 0, totalPages: 0 } };
    }
  }

  async getOrderDetails(id: string): Promise<PatientOrder | null> {
    try {
      const order = await ordersService.getOrder(parseInt(id));
      return mapOrder(order);
    } catch (error) {
      console.error("Get order details error:", error);
      return null;
    }
  }

  async createOrder(data: { items: CartItem[]; addressId: string; paymentMethod: "cash" | "card_on_delivery"; rxImageUrl?: string; notes?: string }): Promise<PatientOrder> {
    // Find the pharmacy ID from the first item
    const pharmacyId = data.items[0]?.offer?.pharmacyId;
    if (!pharmacyId) throw new Error("لا يمكن تحديد الصيدلية");

    const orderItems = data.items.map(item => ({
      medicineId: parseInt(item.offer.medicineId),
      quantity: item.quantity,
    }));

    const response = await ordersService.createOrder({
      pharmacyId: parseInt(pharmacyId),
      items: orderItems,
    });

    // The backend returns a draft order; we need to checkout to place it
    const checkedOut = await ordersService.checkoutOrder(response.id);

    // Map to frontend format
    const mapped = mapOrder(checkedOut);

    // Add address and payment info
    const addresses = await this.getAddresses();
    const address = addresses.find(a => a.id === data.addressId);

    return {
      ...mapped,
      address: address || mapped.address,
      paymentMethod: data.paymentMethod,
      rxUploaded: Boolean(data.rxImageUrl),
      rxImageUrl: data.rxImageUrl || null,
      notes: data.notes || "",
    };
  }

  async uploadPrescription(orderId: string, imageUrl: string): Promise<PatientOrder> {
    try {
      const order = await ordersService.uploadPrescription(parseInt(orderId), imageUrl);
      return mapOrder(order);
    } catch (error) {
      console.error("Upload prescription error:", error);
      throw error;
    }
  }

  async cancelOrder(id: string): Promise<PatientOrder> {
    try {
      const response = await ordersService.cancelOrder(parseInt(id));
      return mapOrder(response);
    } catch (error) {
      console.error("Cancel order error:", error);
      throw error;
    }
  }

  // ---------------------------------------------------------------------------
  // Dashboard & Helpers
  // ---------------------------------------------------------------------------

  async getDashboardSummary(): Promise<{
    activeOrders: number;
    totalOrders: number;
    cartCount: number;
    favorites: number;
    unreadNotifications: number;
    defaultAddress: Address | null;
    latestOrders: PatientOrder[];
  }> {
    const [orders, addresses, cart] = await Promise.all([
      this.getOrders({ limit: 100 }),
      this.getAddresses(),
      this.getCart(),
    ]);
    const active = orders.data.filter(order => !["delivered", "cancelled", "rejected"].includes(order.status));
    return {
      activeOrders: active.length,
      totalOrders: orders.meta.total,
      cartCount: cart.count,
      favorites: await this.getFavoritesCount(),
      unreadNotifications: await this.getUnreadNotificationCount(),
      defaultAddress: addresses.find(address => address.isDefault) || null,
      latestOrders: orders.data.slice(0, 3),
    };
  }

  async ensureProfileForSession(session: UserSession): Promise<any> {
    // Reset scoped storage for new session
    if (typeof window !== "undefined") {
      Object.values(STORAGE_KEYS).forEach(base => localStorage.removeItem(scopedKey(base)));
    }
    return this.getProfile();
  }

  async resetDemoData(): Promise<void> {
    if (typeof window !== "undefined") {
      Object.values(STORAGE_KEYS).forEach(base => localStorage.removeItem(scopedKey(base)));
    }
  }

  // Helper for delay (used by some components)
  delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

// Singleton instance
export const patientService = new PatientService();