"use client";

import {
  medicines,
  pharmacies,
  pharmacyOffers,
  demoPatientProfile,
  demoAddresses,
  getMedicine,
  getPharmacy,
  getPharmacyOffer,
  getPharmacyOffersForMedicine,
  searchMedicines,
  generateOrderNumber,
} from "@/data/mock";
import { createMockNotification } from "@/data/mock";
import { addOrderToPharmacistQueue, syncPatientOrderToPharmacist } from "@/lib/patient-orders/bridge";

/**
 * Mock Patient Service Implementation
 * All operations use localStorage for persistence
 */

const STORAGE_KEYS = {
  PATIENT_PROFILE: "maros-patient-profile-v1",
  PATIENT_ADDRESSES: "maros-patient-addresses-v1",
  PATIENT_FAVORITES: "maros-patient-favorites-v1",
  PATIENT_SEARCH_HISTORY: "maros-patient-search-history-v1",
  PATIENT_NOTIFICATIONS: "maros-patient-notifications-v1",
  PATIENT_CART: "maros-patient-cart-v1",
  PATIENT_ORDERS: "maros-patient-orders-v1",
};

const DEMO_EMAIL = "patient@demo.maro";
let initializedUserId = null;

// ---------------------------------------------------------------------------
// Session-scoped storage. The patient demo can hold more than one demo account
// without leaking one profile into another. The legacy unscoped key is migrated
// once for the demo patient.
// ---------------------------------------------------------------------------

function getSession() {
  if (typeof window === "undefined") return null;
  try {
    // http mode: scope the local patient demo data by the REAL backend account
    // (no patient business API exists yet — this is the documented fallback).
    if (process.env.NEXT_PUBLIC_DATA_MODE === "http") {
      const rawUser = localStorage.getItem("maros-auth-user");
      if (!rawUser) return null;
      const user = JSON.parse(rawUser);
      if (!user?.email) return null;
      return { email: user.email, name: user.name || user.fullName || user.email, role: user.role, phone: user.phone || "" };
    }
    const raw = localStorage.getItem("maros-auth-v1");
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed?.expiresAt && Date.parse(parsed.expiresAt) <= Date.now()) return null;
    return parsed?.session ?? null;
  } catch {
    return null;
  }
}

function currentUserId() {
  return (getSession()?.email || "guest").toLowerCase();
}

function scopedKey(base) {
  return `${base}:${currentUserId()}`;
}

function readScoped(base, fallback) {
  if (typeof window === "undefined") return fallback;
  try {
    const scoped = localStorage.getItem(scopedKey(base));
    if (scoped !== null) return JSON.parse(scoped);
    // Migrate the previous single-user demo store exactly once.
    if (currentUserId() === DEMO_EMAIL) {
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

function writeScoped(base, value) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(scopedKey(base), JSON.stringify(value));
  } catch (e) {
    console.warn(`Failed to store ${base}:`, e);
  }
}

function getStored(key, defaultValue) {
  ensureInitialized();
  return readScoped(key, defaultValue);
}

function setStored(key, value) {
  writeScoped(key, value);
}

function generateId(prefix = "id") {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function normalizeAddresses(addresses) {
  const list = Array.isArray(addresses) ? addresses.filter(Boolean) : [];
  return list.map((address, index) => ({
    ...address,
    id: address.id || `addr-demo-${index + 1}`,
    isDefault: Boolean(address.isDefault),
  }));
}

function calculateEffectivePrice(price, discountPercentage, discountFlat) {
  let p = price;
  if (discountPercentage) p = p * (1 - discountPercentage / 100);
  if (discountFlat) p = p - discountFlat;
  return Math.max(0, Math.round(p * 100) / 100);
}

function demoOrdersFor(profileId, addresses) {
  return [
    {
      id: "ORD-20261015-001",
      orderNumber: "ORD-20261015-001",
      patientId: profileId,
      pharmacyId: "p1",
      items: [
        {
          id: "item-1",
          medicineId: "m1",
          offerId: "pharm-offer-p1-m1",
          quantity: 2,
          unitPrice: 72,
          discountPercentage: 0,
          discountFlat: 0,
          lineTotal: 144,
        },
        {
          id: "item-2",
          medicineId: "m6",
          offerId: "pharm-offer-p1-m6",
          quantity: 1,
          unitPrice: 39,
          discountPercentage: 0,
          discountFlat: 0,
          lineTotal: 39,
        },
      ],
      subtotal: 183,
      discountTotal: 0,
      deliveryFee: 15,
      total: 198,
      status: "delivered",
      statusHistory: [
        { status: "received", at: "2026-10-15T10:00:00.000Z", note: "تم استلام الطلب", by: "system" },
        { status: "preparing", at: "2026-10-15T10:30:00.000Z", note: "الصيدلية بتجهز الطلب", by: "pharmacy" },
        { status: "out", at: "2026-10-15T11:00:00.000Z", note: "الطلب خرج للتوصيل", by: "driver" },
        { status: "delivered", at: "2026-10-15T11:45:00.000Z", note: "تم تسليم الطلب", by: "driver" },
      ],
      address: addresses[0],
      paymentMethod: "cash",
      rxUploaded: false,
      createdAt: "2026-10-15T10:00:00.000Z",
      updatedAt: "2026-10-15T11:45:00.000Z",
    },
    {
      id: "ORD-20261018-002",
      orderNumber: "ORD-20261018-002",
      patientId: profileId,
      pharmacyId: "p2",
      items: [
        {
          id: "item-3",
          medicineId: "m11",
          offerId: "pharm-offer-p2-m11",
          quantity: 1,
          unitPrice: 78,
          discountPercentage: 0,
          discountFlat: 0,
          lineTotal: 78,
        },
      ],
      subtotal: 78,
      discountTotal: 0,
      deliveryFee: 10,
      total: 88,
      status: "preparing",
      statusHistory: [
        { status: "received", at: "2026-10-18T09:00:00.000Z", note: "تم استلام الطلب", by: "system" },
        { status: "preparing", at: "2026-10-18T09:15:00.000Z", note: "الصيدلية بتجهز الطلب", by: "pharmacy" },
      ],
      address: addresses[1],
      paymentMethod: "card_on_delivery",
      rxUploaded: false,
      createdAt: "2026-10-18T09:00:00.000Z",
      updatedAt: "2026-10-18T09:15:00.000Z",
    },
  ];
}

function ensureInitialized() {
  const userId = currentUserId();
  if (initializedUserId === userId) return;

  const session = getSession();
  const isDemo = userId === DEMO_EMAIL || userId === "guest";
  const demoAddressList = normalizeAddresses(demoAddresses);
  const profileId = isDemo ? "patient-demo-1" : `patient-${userId.replace(/[^a-z0-9]/g, "-")}`;

  if (!readScoped(STORAGE_KEYS.PATIENT_PROFILE, null)) {
    const baseProfile = isDemo
      ? { ...demoPatientProfile, addresses: demoAddressList }
      : {
          id: profileId,
          email: session?.email || "",
          name: session?.name || "مستخدم تجريبي",
          phone: session?.phone || "",
          avatar: null,
          addresses: [],
          selectedAddressId: null,
          favorites: [],
          searchHistory: [],
          notifications: [],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
    writeScoped(STORAGE_KEYS.PATIENT_PROFILE, baseProfile);
  }

  if (!readScoped(STORAGE_KEYS.PATIENT_ADDRESSES, null)) {
    writeScoped(STORAGE_KEYS.PATIENT_ADDRESSES, isDemo ? demoAddressList : []);
  }

  const addresses = normalizeAddresses(readScoped(STORAGE_KEYS.PATIENT_ADDRESSES, []));
  const profile = readScoped(STORAGE_KEYS.PATIENT_PROFILE, null);
  if (profile && !profile.selectedAddressId && addresses[0]) {
    writeScoped(STORAGE_KEYS.PATIENT_PROFILE, {
      ...profile,
      selectedAddressId: addresses[0].id,
    });
    if (!addresses.some((a) => a.isDefault)) addresses[0].isDefault = true;
    writeScoped(STORAGE_KEYS.PATIENT_ADDRESSES, addresses);
  }

  if (!readScoped(STORAGE_KEYS.PATIENT_FAVORITES, null)) {
    writeScoped(STORAGE_KEYS.PATIENT_FAVORITES, isDemo ? demoPatientProfile.favorites || [] : []);
  }

  if (!readScoped(STORAGE_KEYS.PATIENT_SEARCH_HISTORY, null)) {
    const history = isDemo
      ? (demoPatientProfile.searchHistory || []).map((q, i) => ({
          id: `history-demo-${i + 1}`,
          query: q,
          searchedAt: new Date(Date.now() - i * 86400000).toISOString(),
          resultsCount: 12 + i,
        }))
      : [];
    writeScoped(STORAGE_KEYS.PATIENT_SEARCH_HISTORY, history);
  }

  if (!readScoped(STORAGE_KEYS.PATIENT_NOTIFICATIONS, null)) {
    writeScoped(STORAGE_KEYS.PATIENT_NOTIFICATIONS, []);
  }

  if (!readScoped(STORAGE_KEYS.PATIENT_CART, null)) {
    writeScoped(STORAGE_KEYS.PATIENT_CART, { items: [], pharmacyId: null });
  }

  if (!readScoped(STORAGE_KEYS.PATIENT_ORDERS, null)) {
    writeScoped(STORAGE_KEYS.PATIENT_ORDERS, isDemo ? demoOrdersFor(profileId, addresses) : []);
  }

  initializedUserId = userId;
}

class MockPatientService {
  // ============================================================================
  // Medicines
  // ============================================================================

  async searchMedicines(filters = {}) {
    await this.delay(200);
    const { q, category, form, manufacturer, priceMin, priceMax, availability, requiresPrescription, sort = "relevance", page = 1, limit = 20 } = filters;

    const hasQueryOrIdentityFilter = Boolean(q || category || form || manufacturer || requiresPrescription !== undefined);
    let results = hasQueryOrIdentityFilter
      ? searchMedicines(q, { category, form, manufacturer, requiresPrescription })
      : [...medicines];

    // Enrich with offers
    results = results.map((medicine) => {
      const offers = getPharmacyOffersForMedicine(medicine.id);
      const availableOffers = offers.filter((o) => o.isActive && (availability ? o.availability === availability : o.availability !== "out_of_stock"));

      let filteredOffers = availableOffers;
      if (priceMin !== undefined) filteredOffers = filteredOffers.filter((o) => o.effectivePrice >= priceMin);
      if (priceMax !== undefined) filteredOffers = filteredOffers.filter((o) => o.effectivePrice <= priceMax);

      const bestPrice = filteredOffers.length > 0 ? Math.min(...filteredOffers.map((o) => o.effectivePrice)) : 0;
      const bestDiscount = filteredOffers.length > 0 ? Math.max(...filteredOffers.map((o) => o.discountPercentage || 0)) : 0;
      const maxQuantity = filteredOffers.length > 0 ? Math.max(...filteredOffers.map((o) => o.availableQuantity)) : 0;

      return {
        medicine,
        offers: filteredOffers,
        bestPrice,
        bestDiscount,
        maxQuantity,
        anyAvailable: filteredOffers.length > 0,
      };
    });

    // Filter by availability
    if (availability) {
      results = results.filter((r) => r.anyAvailable);
    }

    // Sort
    const sorters = {
      price: (a, b) => (a.bestPrice || Infinity) - (b.bestPrice || Infinity),
      discount: (a, b) => b.bestDiscount - a.bestDiscount,
      quantity: (a, b) => b.maxQuantity - a.maxQuantity,
      name: (a, b) => a.medicine.nameAr.localeCompare(b.medicine.nameAr, "ar"),
      relevance: (a, b) => 0, // Already sorted by search relevance
    };
    results.sort(sorters[sort] || sorters.relevance);

    // Pagination
    const total = results.length;
    const totalPages = Math.ceil(total / limit);
    const start = (page - 1) * limit;
    const data = results.slice(start, start + limit);

    return { data, meta: { page, limit, total, totalPages } };
  }

  async getMedicineDetails(id) {
    await this.delay(100);
    const medicine = getMedicine(id);
    if (!medicine) return null;

    const offers = getPharmacyOffersForMedicine(id).filter((o) => o.isActive);
    return { medicine, offers };
  }

  async getMedicineOffers(medicineId) {
    await this.delay(100);
    return getPharmacyOffersForMedicine(medicineId).filter((o) => o.isActive);
  }

  // ============================================================================
  // Pharmacies
  // ============================================================================

  async getAvailablePharmacies(medicineId) {
    await this.delay(100);
    const offers = getPharmacyOffersForMedicine(medicineId).filter((o) => o.isActive && o.availability !== "out_of_stock");
    return offers.map((offer) => ({
      ...offer,
      pharmacy: getPharmacy(offer.pharmacyId),
    })).sort((a, b) => a.effectivePrice - b.effectivePrice);
  }

  async getPharmacyDetails(id) {
    await this.delay(100);
    const pharmacy = getPharmacy(id);
    if (!pharmacy) return null;

    const offers = pharmacyOffers.filter((o) => o.pharmacyId === id && o.isActive);
    return { pharmacy, offers };
  }

  async searchPharmacies(query, filters = {}) {
    await this.delay(100);
    const q = (query || "").toLowerCase();
    return pharmacies.filter((p) => {
      if (!p.isActive) return false;
      if (filters.isOpen !== undefined && p.isOpen !== filters.isOpen) return false;
      if (filters.area && p.area !== filters.area) return false;
      if (!q) return true;
      return p.name.toLowerCase().includes(q) || p.area.toLowerCase().includes(q) || p.city.toLowerCase().includes(q);
    });
  }

  // ============================================================================
  // Profile
  // ============================================================================

  async getProfile() {
    await this.delay(50);
    return getStored(STORAGE_KEYS.PATIENT_PROFILE);
  }

  async updateProfile(data) {
    await this.delay(200);
    const profile = getStored(STORAGE_KEYS.PATIENT_PROFILE);
    const updated = { ...profile, ...data, updatedAt: new Date().toISOString() };
    setStored(STORAGE_KEYS.PATIENT_PROFILE, updated);
    return updated;
  }

  // ============================================================================
  // Addresses
  // ============================================================================

  async getAddresses() {
    await this.delay(50);
    const addresses = normalizeAddresses(getStored(STORAGE_KEYS.PATIENT_ADDRESSES));
    const profile = getStored(STORAGE_KEYS.PATIENT_PROFILE);
    return addresses.map((address) => ({
      ...address,
      isDefault: address.id === profile?.selectedAddressId,
    }));
  }

  async saveAddress(address) {
    await this.delay(200);
    const addresses = normalizeAddresses(getStored(STORAGE_KEYS.PATIENT_ADDRESSES));
    const shouldDefault = Boolean(address.isDefault) || addresses.length === 0;
    const newAddress = {
      ...address,
      id: generateId("addr"),
      isDefault: shouldDefault,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    const updated = shouldDefault
      ? [...addresses.map((a) => ({ ...a, isDefault: false })), newAddress]
      : [...addresses, newAddress];
    setStored(STORAGE_KEYS.PATIENT_ADDRESSES, updated);

    if (shouldDefault) {
      await this.updateProfile({ selectedAddressId: newAddress.id });
    }
    return newAddress;
  }

  async updateAddress(id, address) {
    await this.delay(200);
    const addresses = normalizeAddresses(getStored(STORAGE_KEYS.PATIENT_ADDRESSES));
    const shouldDefault = Boolean(address.isDefault);
    const updated = addresses.map((a) => {
      if (a.id === id) {
        return {
          ...a,
          ...address,
          id,
          isDefault: shouldDefault ? true : a.isDefault,
          updatedAt: new Date().toISOString(),
        };
      }
      return shouldDefault ? { ...a, isDefault: false } : a;
    });
    setStored(STORAGE_KEYS.PATIENT_ADDRESSES, updated);
    if (shouldDefault) await this.updateProfile({ selectedAddressId: id });
    return updated.find((a) => a.id === id);
  }

  async deleteAddress(id) {
    await this.delay(200);
    const addresses = normalizeAddresses(getStored(STORAGE_KEYS.PATIENT_ADDRESSES));
    const updated = addresses.filter((a) => a.id !== id);
    if (updated.length > 0 && !updated.some((a) => a.isDefault)) updated[0].isDefault = true;
    setStored(STORAGE_KEYS.PATIENT_ADDRESSES, updated);

    const profile = getStored(STORAGE_KEYS.PATIENT_PROFILE);
    if (profile.selectedAddressId === id) {
      await this.updateProfile({ selectedAddressId: updated.find((a) => a.isDefault)?.id || updated[0]?.id || null });
    }
  }

  async setDefaultAddress(id) {
    await this.delay(100);
    const addresses = normalizeAddresses(getStored(STORAGE_KEYS.PATIENT_ADDRESSES));
    if (!addresses.some((a) => a.id === id)) throw new Error("العنوان غير موجود");
    const updated = addresses.map((a) => ({ ...a, isDefault: a.id === id }));
    setStored(STORAGE_KEYS.PATIENT_ADDRESSES, updated);
    const profile = getStored(STORAGE_KEYS.PATIENT_PROFILE);
    const nextProfile = { ...profile, selectedAddressId: id, updatedAt: new Date().toISOString() };
    setStored(STORAGE_KEYS.PATIENT_PROFILE, nextProfile);
    return nextProfile;
  }

  // ============================================================================
  // Saved Medicines
  // ============================================================================

  normalizeFavorites(favorites) {
    return (Array.isArray(favorites) ? favorites : []).map((entry) =>
      typeof entry === "string"
        ? { medicineId: entry, savedAt: new Date().toISOString(), notes: "", priceAlert: false, targetPrice: null }
        : entry
    ).filter((entry) => entry?.medicineId && getMedicine(entry.medicineId));
  }

  async getSavedMedicines() {
    await this.delay(50);
    return this.normalizeFavorites(getStored(STORAGE_KEYS.PATIENT_FAVORITES)).map((entry) => ({
      ...entry,
      medicine: getMedicine(entry.medicineId),
    }));
  }

  async saveMedicine(medicineId, notes = "", priceAlert = false, targetPrice = null) {
    await this.delay(100);
    if (!getMedicine(medicineId)) throw new Error("الدواء غير موجود");
    const favorites = this.normalizeFavorites(getStored(STORAGE_KEYS.PATIENT_FAVORITES));
    const existing = favorites.find((entry) => entry.medicineId === medicineId);
    const entry = existing
      ? { ...existing, notes, priceAlert, targetPrice }
      : { medicineId, savedAt: new Date().toISOString(), notes, priceAlert, targetPrice };
    const updated = existing
      ? favorites.map((item) => (item.medicineId === medicineId ? entry : item))
      : [...favorites, entry];
    setStored(STORAGE_KEYS.PATIENT_FAVORITES, updated);
    return entry;
  }

  async unsaveMedicine(medicineId) {
    await this.delay(100);
    const favorites = this.normalizeFavorites(getStored(STORAGE_KEYS.PATIENT_FAVORITES));
    setStored(STORAGE_KEYS.PATIENT_FAVORITES, favorites.filter((entry) => entry.medicineId !== medicineId));
  }

  async updateSavedMedicine(medicineId, data) {
    await this.delay(100);
    const favorites = this.normalizeFavorites(getStored(STORAGE_KEYS.PATIENT_FAVORITES));
    const existing = favorites.find((entry) => entry.medicineId === medicineId);
    if (!existing) throw new Error("الدواء غير موجود في المحفوظات");
    const entry = { ...existing, ...data, medicineId };
    setStored(
      STORAGE_KEYS.PATIENT_FAVORITES,
      favorites.map((item) => (item.medicineId === medicineId ? entry : item))
    );
    return entry;
  }

  async getFavoritesCount() {
    return this.normalizeFavorites(getStored(STORAGE_KEYS.PATIENT_FAVORITES)).length;
  }

  // ============================================================================
  // Search History
  // ============================================================================

  async getSearchHistory() {
    await this.delay(50);
    return getStored(STORAGE_KEYS.PATIENT_SEARCH_HISTORY);
  }

  async addSearchHistory(query, filters, resultsCount) {
    await this.delay(50);
    const cleanQuery = String(query || "").trim();
    if (!cleanQuery) return;
    const history = getStored(STORAGE_KEYS.PATIENT_SEARCH_HISTORY);
    const newEntry = {
      id: generateId("history"),
      query: cleanQuery,
      filters: filters || {},
      resultsCount: Number(resultsCount) || 0,
      searchedAt: new Date().toISOString(),
    };
    // Remove duplicates and add to front
    const updated = [newEntry, ...history.filter((h) => h.query !== cleanQuery)].slice(0, 20);
    setStored(STORAGE_KEYS.PATIENT_SEARCH_HISTORY, updated);
    return newEntry;
  }

  async deleteSearchHistory(id) {
    await this.delay(100);
    const history = getStored(STORAGE_KEYS.PATIENT_SEARCH_HISTORY);
    setStored(
      STORAGE_KEYS.PATIENT_SEARCH_HISTORY,
      history.filter((entry) => entry.id !== id)
    );
  }

  async clearSearchHistory() {
    await this.delay(100);
    setStored(STORAGE_KEYS.PATIENT_SEARCH_HISTORY, []);
  }

  // ============================================================================
  // Notifications
  // ============================================================================

  async getNotifications() {
    await this.delay(50);
    return getStored(STORAGE_KEYS.PATIENT_NOTIFICATIONS).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }

  async markNotificationRead(id) {
    await this.delay(50);
    const notifications = getStored(STORAGE_KEYS.PATIENT_NOTIFICATIONS);
    const updated = notifications.map((n) => (n.id === id ? { ...n, read: true } : n));
    setStored(STORAGE_KEYS.PATIENT_NOTIFICATIONS, updated);
  }

  async markAllNotificationsRead() {
    await this.delay(50);
    const notifications = getStored(STORAGE_KEYS.PATIENT_NOTIFICATIONS);
    const updated = notifications.map((n) => ({ ...n, read: true }));
    setStored(STORAGE_KEYS.PATIENT_NOTIFICATIONS, updated);
  }

  async getUnreadNotificationCount() {
    return getStored(STORAGE_KEYS.PATIENT_NOTIFICATIONS).filter((n) => !n.read).length;
  }

  // ============================================================================
  // Cart
  // ============================================================================

  async getCart() {
    await this.delay(50);
    const cart = getStored(STORAGE_KEYS.PATIENT_CART);
    const items = cart.items.map((item) => {
      const offer = getPharmacyOffer(item.offerId);
      if (!offer) return null;
      return {
        offer: { ...offer, medicine: getMedicine(offer.medicineId), pharmacy: getPharmacy(offer.pharmacyId) },
        quantity: item.quantity,
        lineTotal: calculateEffectivePrice(offer.price, offer.discountPercentage, offer.discountFlat) * item.quantity,
      };
    }).filter(Boolean);

    const subtotal = items.reduce((sum, item) => sum + item.lineTotal, 0);
    const pharmacyId = cart.pharmacyId || (items[0]?.offer?.pharmacyId);
    const deliveryFee = pharmacyId ? getPharmacy(pharmacyId)?.deliveryFee || 0 : 0;

    return { pharmacyId, items, subtotal, deliveryFee, total: subtotal + deliveryFee, count: items.reduce((sum, item) => sum + item.quantity, 0) };
  }

  async addToCart(offerId, quantity = 1) {
    await this.delay(100);
    const offer = getPharmacyOffer(offerId);
    if (!offer) throw new Error("العرض غير موجود");
    if (!offer.isActive) throw new Error("هذا العرض غير متاح حالياً");
    if (offer.availability === "out_of_stock") throw new Error("الدواء غير متوفر حالياً");

    const cart = getStored(STORAGE_KEYS.PATIENT_CART);

    // Check pharmacy conflict
    if (cart.pharmacyId && cart.pharmacyId !== offer.pharmacyId) {
      throw new Error("السلة مرتبطة بصيدلية أخرى. أفرغ السلة أولاً.");
    }

    const existingIndex = cart.items.findIndex((item) => item.offerId === offerId);
    const newQuantity = (existingIndex >= 0 ? cart.items[existingIndex].quantity : 0) + quantity;

    if (newQuantity > 3) throw new Error("الحد الأقصى 3 علب من نفس الدواء");
    if (newQuantity > offer.availableQuantity) throw new Error(`الكمية المتاحة: ${offer.availableQuantity}`);

    let updatedItems;
    if (existingIndex >= 0) {
      updatedItems = cart.items.map((item, i) => (i === existingIndex ? { ...item, quantity: newQuantity } : item));
    } else {
      updatedItems = [...cart.items, { offerId, quantity }];
    }

    const updatedCart = { ...cart, pharmacyId: offer.pharmacyId, items: updatedItems };
    setStored(STORAGE_KEYS.PATIENT_CART, updatedCart);
    return this.getCart();
  }

  async updateCartItem(offerId, quantity) {
    await this.delay(100);
    if (quantity < 1) return this.removeCartItem(offerId);

    const offer = getPharmacyOffer(offerId);
    if (!offer) throw new Error("العرض غير موجود");
    if (quantity > 3) throw new Error("الحد الأقصى 3 علب");
    if (quantity > offer.availableQuantity) throw new Error(`الكمية المتاحة: ${offer.availableQuantity}`);

    const cart = getStored(STORAGE_KEYS.PATIENT_CART);
    const updatedItems = cart.items.map((item) => (item.offerId === offerId ? { ...item, quantity } : item));
    const updatedCart = { ...cart, items: updatedItems };
    setStored(STORAGE_KEYS.PATIENT_CART, updatedCart);
    return this.getCart();
  }

  async removeCartItem(offerId) {
    await this.delay(100);
    const cart = getStored(STORAGE_KEYS.PATIENT_CART);
    const updatedItems = cart.items.filter((item) => item.offerId !== offerId);
    const updatedCart = { ...cart, items: updatedItems, pharmacyId: updatedItems.length > 0 ? cart.pharmacyId : null };
    setStored(STORAGE_KEYS.PATIENT_CART, updatedCart);
    return this.getCart();
  }

  async clearCart() {
    await this.delay(100);
    setStored(STORAGE_KEYS.PATIENT_CART, { items: [], pharmacyId: null });
    return this.getCart();
  }

  // ============================================================================
  // Orders
  // ============================================================================

  async getOrders(filters = {}) {
    await this.delay(100);
    const orders = getStored(STORAGE_KEYS.PATIENT_ORDERS);
    let filtered = [...orders].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    if (filters.status) filtered = filtered.filter((o) => o.status === filters.status);
    if (filters.dateFrom) filtered = filtered.filter((o) => new Date(o.createdAt) >= new Date(filters.dateFrom));
    if (filters.dateTo) filtered = filtered.filter((o) => new Date(o.createdAt) <= new Date(filters.dateTo));

    const page = filters.page || 1;
    const limit = filters.limit || 10;
    const total = filtered.length;
    const totalPages = Math.ceil(total / limit);
    const start = (page - 1) * limit;

    return { data: filtered.slice(start, start + limit), meta: { page, limit, total, totalPages } };
  }

  async getOrderDetails(id) {
    await this.delay(50);
    const orders = getStored(STORAGE_KEYS.PATIENT_ORDERS);
    const order = orders.find((o) => o.id === id || o.orderNumber === id);
    if (!order) return null;

    // Enrich with pharmacy and medicine details
    return {
      ...order,
      pharmacy: getPharmacy(order.pharmacyId),
      items: order.items.map((item) => ({
        ...item,
        medicine: getMedicine(item.medicineId),
        offer: getPharmacyOffer(item.offerId),
      })),
    };
  }

  async createOrder({ addressId, paymentMethod, rxImageUrl, notes }) {
    await this.delay(600); // Simulate processing

    const profile = getStored(STORAGE_KEYS.PATIENT_PROFILE);
    const addresses = normalizeAddresses(getStored(STORAGE_KEYS.PATIENT_ADDRESSES));
    const address = addresses.find((a) => a.id === addressId);
    if (!address) throw new Error("اختر عنوان توصيل صالحًا");

    const cart = getStored(STORAGE_KEYS.PATIENT_CART);
    if (!cart.items.length) throw new Error("السلة فارغة");

    const items = cart.items.map((item) => {
      const offer = getPharmacyOffer(item.offerId);
      if (!offer || !offer.isActive) throw new Error("أحد الأدوية لم يعد متاحًا");
      if (item.quantity > offer.availableQuantity) throw new Error("الكمية المطلوبة لم تعد متاحة");
      const medicine = getMedicine(offer.medicineId);
      const effectiveUnitPrice = calculateEffectivePrice(offer.price, offer.discountPercentage, offer.discountFlat);
      return {
        id: generateId("item"),
        medicineId: offer.medicineId,
        offerId: offer.id,
        quantity: item.quantity,
        unitPrice: offer.price,
        effectiveUnitPrice,
        discountPercentage: offer.discountPercentage || 0,
        discountFlat: offer.discountFlat || 0,
        lineTotal: Math.round(effectiveUnitPrice * item.quantity * 100) / 100,
        medicine,
      };
    });

    const originalSubtotal = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
    const subtotal = items.reduce((sum, item) => sum + item.lineTotal, 0);
    const discountTotal = Math.max(0, Math.round((originalSubtotal - subtotal) * 100) / 100);
    const deliveryFee = getPharmacy(cart.pharmacyId)?.deliveryFee || 0;
    const needsRx = items.some((item) => item.medicine?.requiresPrescription);
    const initialStatus = needsRx && !rxImageUrl ? "awaiting_rx" : "received";
    const now = new Date().toISOString();

    const order = {
      id: generateId("ORD"),
      orderNumber: generateOrderNumber("ORD"),
      patientId: profile?.id || "patient-demo-1",
      patient: {
        id: profile?.id || "patient-demo-1",
        name: profile?.name || "مريض تجريبي",
        phone: profile?.phone || address.phone || "",
        email: profile?.email || "",
      },
      pharmacyId: cart.pharmacyId,
      items: items.map(({ medicine, ...item }) => item),
      itemSnapshots: items.map((item) => ({
        medicineId: item.medicineId,
        name: item.medicine?.name,
        nameAr: item.medicine?.nameAr,
        form: item.medicine?.form,
        strength: item.medicine?.strength,
      })),
      subtotal: Math.round(originalSubtotal * 100) / 100,
      discountTotal,
      deliveryFee,
      total: Math.round((subtotal + deliveryFee) * 100) / 100,
      status: initialStatus,
      statusHistory: [
        {
          status: initialStatus,
          at: now,
          note: needsRx && !rxImageUrl ? "في انتظار رفع/مراجعة الروشتة" : "تم استلام الطلب",
          by: "patient",
        },
      ],
      address,
      paymentMethod,
      requiresPrescription: needsRx,
      rxUploaded: Boolean(rxImageUrl),
      rxImageUrl: rxImageUrl || null,
      notes: notes || "",
      createdAt: now,
      updatedAt: now,
    };

    const orders = getStored(STORAGE_KEYS.PATIENT_ORDERS);
    setStored(STORAGE_KEYS.PATIENT_ORDERS, [order, ...orders]);

    // The same patient order becomes visible to the demo pharmacy queue.
    addOrderToPharmacistQueue(order, profile);

    await this.clearCart();

    const notification = createMockNotification(
      profile?.id || "patient-demo-1",
      "patient_order_new",
      "تم إنشاء طلب جديد",
      `طلبك ${order.orderNumber} تم إنشاؤه بنجاح`,
      order.id,
      "order"
    );
    const notifications = getStored(STORAGE_KEYS.PATIENT_NOTIFICATIONS);
    setStored(STORAGE_KEYS.PATIENT_NOTIFICATIONS, [notification, ...notifications]);

    return order;
  }

  async uploadPrescription(orderId, imageUrl) {
    await this.delay(500);
    const orders = getStored(STORAGE_KEYS.PATIENT_ORDERS);
    const index = orders.findIndex((o) => o.id === orderId);
    if (index === -1) throw new Error("الطلب غير موجود");
    if (!orders[index].requiresPrescription) throw new Error("هذا الطلب لا يحتاج روشتة");

    const now = new Date().toISOString();
    const nextStatus = orders[index].status === "awaiting_rx" ? "received" : orders[index].status;
    orders[index] = {
      ...orders[index],
      rxUploaded: true,
      rxImageUrl: imageUrl,
      status: nextStatus,
      statusHistory: [
        ...orders[index].statusHistory,
        { status: nextStatus, at: now, note: "تم حفظ صورة روشتة تجريبية", by: "patient" },
      ],
      updatedAt: now,
    };
    setStored(STORAGE_KEYS.PATIENT_ORDERS, orders);
    syncPatientOrderToPharmacist(orders[index]);
    return orders[index];
  }

  async cancelOrder(id) {
    await this.delay(500);
    const orders = getStored(STORAGE_KEYS.PATIENT_ORDERS);
    const index = orders.findIndex((o) => o.id === id);
    if (index === -1) throw new Error("الطلب غير موجود");

    const order = orders[index];
    if (!["awaiting_rx", "received"].includes(order.status)) {
      throw new Error("لا يمكن إلغاء الطلب في هذه المرحلة");
    }

    const now = new Date().toISOString();
    orders[index] = {
      ...order,
      status: "cancelled",
      statusHistory: [
        ...order.statusHistory,
        { status: "cancelled", at: now, note: "تم الإلغاء من قبل المريض", by: "patient" },
      ],
      updatedAt: now,
    };
    setStored(STORAGE_KEYS.PATIENT_ORDERS, orders);
    syncPatientOrderToPharmacist(orders[index]);
    return orders[index];
  }

  async getDashboardSummary() {
    const [orders, addresses, cart] = await Promise.all([
      this.getOrders({ limit: 100 }),
      this.getAddresses(),
      this.getCart(),
    ]);
    const active = orders.data.filter((order) => !["delivered", "cancelled", "rejected"].includes(order.status));
    return {
      activeOrders: active.length,
      totalOrders: orders.meta.total,
      cartCount: cart.count,
      favorites: await this.getFavoritesCount(),
      unreadNotifications: await this.getUnreadNotificationCount(),
      defaultAddress: addresses.find((address) => address.isDefault) || null,
      latestOrders: orders.data.slice(0, 3),
    };
  }

  async ensureProfileForSession(session) {
    initializedUserId = null;
    ensureInitialized();
    if (!session) return this.getProfile();
    const profile = getStored(STORAGE_KEYS.PATIENT_PROFILE);
    if (profile?.email?.toLowerCase() === session.email?.toLowerCase()) {
      if (!profile.phone && session.phone) {
        const updated = { ...profile, phone: session.phone, updatedAt: new Date().toISOString() };
        setStored(STORAGE_KEYS.PATIENT_PROFILE, updated);
        return updated;
      }
      return profile;
    }
    const now = new Date().toISOString();
    const next = {
      id: `patient-${String(session.email).replace(/[^a-z0-9]/gi, "-").toLowerCase()}`,
      email: session.email,
      name: session.name || "مريض تجريبي",
      phone: session.phone || "",
      avatar: null,
      addresses: [],
      selectedAddressId: null,
      favorites: [],
      searchHistory: [],
      preferences: { language: "ar", orderUpdates: true, offers: true, priceAlerts: true, productUpdates: false },
      notifications: [],
      createdAt: now,
      updatedAt: now,
    };
    setStored(STORAGE_KEYS.PATIENT_PROFILE, next);
    setStored(STORAGE_KEYS.PATIENT_ADDRESSES, []);
    setStored(STORAGE_KEYS.PATIENT_FAVORITES, []);
    setStored(STORAGE_KEYS.PATIENT_SEARCH_HISTORY, []);
    setStored(STORAGE_KEYS.PATIENT_NOTIFICATIONS, []);
    setStored(STORAGE_KEYS.PATIENT_CART, { items: [], pharmacyId: null });
    setStored(STORAGE_KEYS.PATIENT_ORDERS, []);
    return next;
  }

  async resetDemoData() {
    if (typeof window !== "undefined") {
      Object.values(STORAGE_KEYS).forEach((base) => localStorage.removeItem(scopedKey(base)));
    }
    initializedUserId = null;
    ensureInitialized();
  }

  // ============================================================================
  // Helpers
  // ============================================================================

  delay(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}

export const mockPatientService = new MockPatientService();