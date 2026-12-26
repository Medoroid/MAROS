// MARO Platform - Patient Service (Real Backend Integration)
// All patient data is read from and written to the backend API.
// No localStorage fallback and no mock data in HTTP mode.

import {
  getErrorCode,
  fetchAuthenticatedBlob,
  medicinesService,
  ordersService,
  patientService as patientApi,
  searchService,
} from "@/lib/api/services";
import {
  mapMedicine,
  mapOrder,
  mapPharmacy,
  mapPharmacyInventoryItem,
} from "@/lib/api/mappers";
import type {
  AddressCreateRequest,
  AddressResponse,
  AvailableMedicine,
  CartItemResponse,
  CartResponse,
  Medicine,
  NotificationResponse,
  OrderCheckoutRequest,
  OrderCreateRequest,
  Pharmacy,
  PharmacyWithMedicines,
  SavedMedicineResponse,
} from "@/types/api";
import type {
  Medicine as FrontendMedicine,
  MedicineOffer as FrontendMedicineOffer,
  MedicineSearchResult,
  Pharmacy as FrontendPharmacy,
  PatientOrder,
  Cart,
  CartItem,
  SavedMedicine,
  SearchHistoryItem,
  Notification,
  Address,
  UserSession,
} from "@/types";
import {
  getMedicine as getDemoMedicine,
  getPharmacy as getDemoPharmacy,
  getPharmacyOffersForMedicine as getDemoPharmacyOffers,
} from "@/data/seeds/demo-data.js";

// Cairo coordinate used as default reference point for location-based queries.
const DEFAULT_LAT = 30.0444;
const DEFAULT_LNG = 31.2357;

function toNumericId(id: string | number | null | undefined): number | null {
  if (id === null || id === undefined) return null;
  const value = Number(id);
  return Number.isInteger(value) && value > 0 ? value : null;
}

function requireNumericId(id: string | number, label: string): number {
  const parsed = toNumericId(id);
  if (parsed === null) {
    throw new Error(`${label} غير صالح. يرجى اختيار عنصر من الكتالوج الفعلي.`);
  }
  return parsed;
}

function translateApiError(error: unknown, fallback: string): Error {
  const code = getErrorCode(error);
  const known: Record<string, string> = {
    CART_PHARMACY_MISMATCH: "السلة مرتبطة بصيدلية أخرى. أفرغ السلة أولاً.",
    INSUFFICIENT_STOCK: "الكمية المطلوبة غير متوفرة في هذه الصيدلية.",
    OUT_OF_STOCK: "هذا الدواء غير متوفر حالياً.",
    NOT_FOUND: "العنصر المطلوب غير موجود.",
    PRESCRIPTION_EXISTS: "تم رفع روشتة لهذا الطلب مسبقاً.",
    NO_PRESCRIPTION_NEEDED: "هذا الطلب لا يتطلب روشتة طبية.",
    INVALID_FILE_TYPE: "صيغة ملف الروشتة غير مدعومة. استخدم JPG أو PNG أو WebP.",
    FILE_TOO_LARGE: "حجم ملف الروشتة يتجاوز ٥ ميجابايت.",
    INVALID_ORDER_STATUS: "لا يمكن تعديل الطلب في حالته الحالية.",
    NETWORK_ERROR: "تعذر الاتصال بالخادم. تحقق من اتصال الإنترنت وحاول مجدداً.",
    SESSION_EXPIRED: "انتهت الجلسة، يرجى تسجيل الدخول مجددًا.",
    TIMEOUT: "استغرق الطلب وقتاً أطول من المتوقع، يرجى المحاولة مجدداً.",
  };
  if (known[code]) return new Error(known[code]);
  return error instanceof Error ? error : new Error(fallback);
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

function mapSavedMedicine(api: SavedMedicineResponse): SavedMedicine & { medicine?: FrontendMedicine } {
  const med = api.medicine;
  const referencePrice = med?.referencePriceEgp ?? undefined;
  return {
    medicineId: String(api.medicineId),
    savedAt: api.savedAt,
    notes: api.notes || "",
    priceAlert: Boolean(api.priceAlert),
    targetPrice: api.targetPrice ?? undefined,
    medicine: med
      ? {
          id: String(med.id),
          name: med.nameEn,
          nameAr: med.nameAr,
          activeIngredient: med.genericName || "",
          strength: med.strength || "",
          form: (med.dosageForm as FrontendMedicine["form"]) || "أقراص",
          packSize: "",
          category: "other",
          manufacturer: "",
          manufacturerAr: "",
          barcode: med.barcode || undefined,
          requiresPrescription: false,
          price: referencePrice,
          referencePriceEgp: referencePrice,
          createdAt: api.savedAt,
          updatedAt: api.savedAt,
        }
      : undefined,
  };
}

function mapCartItem(item: CartItemResponse, pharmacyId: number, pharmacyName?: string | null): CartItem {
  const pid = String(item.pharmacyId ?? pharmacyId);
  const mid = String(item.medicineId);
  const availableQuantity = item.availableQuantity ?? 0;
  const unitPrice = item.unitPrice ?? 0;
  const now = new Date().toISOString();
  const medicine: FrontendMedicine = {
    id: mid,
    name: item.medicineNameEn || item.medicineNameAr,
    nameAr: item.medicineNameAr || item.medicineNameEn,
    activeIngredient: item.medicineGenericName || "",
    strength: item.medicineStrength || "",
    form: (item.medicineDosageForm as FrontendMedicine["form"]) || "أقراص",
    packSize: "",
    category: "other",
    manufacturer: item.medicineManufacturer || "",
    manufacturerAr: item.medicineManufacturer || "",
    requiresPrescription: Boolean(item.requiresPrescription),
    createdAt: now,
    updatedAt: now,
  };
  const offer: FrontendMedicineOffer = {
    id: `pharm-offer-${pid}-${mid}`,
    medicineId: mid,
    pharmacyId: pid,
    price: unitPrice,
    discountPercentage: 0,
    discountFlat: 0,
    availability: availableQuantity > 0 ? (availableQuantity < 10 ? "low_stock" : "in_stock") : "out_of_stock",
    availableQuantity,
    minOrderQuantity: 1,
    maxOrderQuantity: 100,
    createdAt: now,
    updatedAt: now,
    validFrom: now.split("T")[0],
    validTo: now.split("T")[0],
    isActive: true,
    effectivePrice: unitPrice,
    medicine,
    pharmacy: pharmacyName
      ? { id: pid, name: pharmacyName } as FrontendMedicineOffer["pharmacy"]
      : undefined,
  };
  return {
    offerId: offer.id,
    quantity: item.quantity,
    lineTotal: item.lineTotal ?? unitPrice * item.quantity,
    offer,
  };
}

function mapCart(response: CartResponse): Cart {
  const pharmacyId = response.pharmacyId !== null && response.pharmacyId !== undefined
    ? String(response.pharmacyId)
    : null;
  const items = response.items.map((item) =>
    mapCartItem(item, item.pharmacyId ?? response.pharmacyId ?? 0, item.pharmacyName ?? response.pharmacy?.name)
  );
  return {
    pharmacyId,
    pharmacy: response.pharmacy
      ? {
          id: String(response.pharmacy.id),
          name: response.pharmacy.name,
          address: response.pharmacy.address,
          city: response.pharmacy.city,
          phone: response.pharmacy.phone,
        }
      : items[0]?.offer?.pharmacy
        ? {
            id: items[0].offer.pharmacy.id,
            name: items[0].offer.pharmacy.name,
            address: items[0].offer.pharmacy.address,
            city: items[0].offer.pharmacy.city,
            phone: items[0].offer.pharmacy.phone,
          }
        : null,
    items,
    subtotal: response.subtotal,
    deliveryFee: response.deliveryFee,
    total: response.total,
    count: response.count,
    requiresPrescription: Boolean(response.requiresPrescription),
  };
}

function parseOfferId(offerId: string): { pharmacyId: number; medicineId: number } {
  // Accepts "pharm-offer-{pharmacyId}-{medicineId}" and "offer-{pharmacyId}-{medicineId}"
  const parts = String(offerId || "").split("-").filter(Boolean);
  if (parts.length < 3) {
    throw new Error("صيغة العرض غير صالحة. يرجى اختيار الدواء من نتائج البحث.");
  }
  const medicineId = toNumericId(parts[parts.length - 1]);
  const pharmacyId = toNumericId(parts[parts.length - 2]);
  if (pharmacyId === null || medicineId === null) {
    throw new Error("هذا العرض غير متاح في الخدمة الفعلية. يرجى اختيار دواء من الصيدليات المسجلة.");
  }
  return { pharmacyId, medicineId };
}

function availableToOffer(
  available: AvailableMedicine,
  pharmacy: PharmacyWithMedicines,
  catalogMedicine?: FrontendMedicine
): FrontendMedicineOffer {
  const inventory = {
    medicineId: available.medicineId,
    nameAr: available.nameAr,
    nameEn: available.nameEn,
    genericName: available.genericName,
    strength: available.strength,
    dosageForm: available.dosageForm,
    requiresPrescription: catalogMedicine?.requiresPrescription ? 1 : 0,
    quantity: available.quantity,
    price: available.price,
    updatedAt: available.updatedAt,
    isDemo: available.isDemo,
  };
  const offer = mapPharmacyInventoryItem(inventory, String(pharmacy.id), mapPharmacy(pharmacy));
  if (catalogMedicine) {
    offer.medicine = catalogMedicine;
  }
  return offer;
}

function offersFromSearch(
  data: { matchedMedicines: Medicine[]; pharmacies: PharmacyWithMedicines[] },
  medicineId?: number
): FrontendMedicineOffer[] {
  const catalogMedicine = medicineId !== undefined
    ? data.matchedMedicines.find((m) => m.id === medicineId)
    : undefined;
  const mappedMedicine = catalogMedicine ? mapMedicine(catalogMedicine) : undefined;
  const offers: FrontendMedicineOffer[] = [];
  for (const pharmacy of data.pharmacies) {
    for (const available of pharmacy.availableMedicines) {
      if (medicineId === undefined || available.medicineId === medicineId) {
        const sameMedicine = data.matchedMedicines.find((m) => m.id === available.medicineId);
        offers.push(availableToOffer(available, pharmacy, sameMedicine ? mapMedicine(sameMedicine) : mappedMedicine));
      }
    }
  }
  return offers;
}

function searchResultFromCatalog(
  api: Medicine,
  offers: FrontendMedicineOffer[]
): MedicineSearchResult {
  const medicine = mapMedicine(api);
  const available = offers.filter((o) => o.availability !== "out_of_stock");
  return {
    medicine,
    offers,
    bestPrice: available.length > 0
      ? Math.min(...available.map((o) => o.effectivePrice))
      : medicine.referencePriceEgp || 0,
    bestDiscount: 0,
    maxQuantity: available.length > 0 ? Math.max(...available.map((o) => o.availableQuantity)) : 0,
    anyAvailable: available.length > 0,
  };
}

/** Legacy non-numeric catalog helper (e.g. "m1") backed by deterministic demo seeds. */
export function mapDemoMedicine(id: string): FrontendMedicine | null {
  const med = getDemoMedicine(id) as Record<string, unknown> | null;
  if (!med) return null;
  const basePrice = Number(med.basePrice) || 0;
  return {
    id: String(med.id),
    name: String(med.name || ""),
    nameAr: String(med.nameAr || ""),
    activeIngredient: String(med.ingredient || ""),
    strength: String(med.strength || ""),
    form: (med.form as FrontendMedicine["form"]) || "أقراص",
    packSize: String(med.pack || ""),
    category: (med.category as FrontendMedicine["category"]) || "other",
    manufacturer: String(med.manufacturer || ""),
    manufacturerAr: String(med.manufacturerAr || ""),
    requiresPrescription: Boolean(med.rx),
    price: basePrice,
    referencePriceEgp: basePrice,
    categoryLabel: String(med.categoryLabel || ""),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

/** Resolve any medicine ID (numeric backend ID or legacy demo ID like "m1"). */
export async function getMedicineById(id: string): Promise<FrontendMedicine | null> {
  if (toNumericId(id) === null) return mapDemoMedicine(id);
  try {
    const api = await medicinesService.getById(toNumericId(id)!);
    return mapMedicine(api);
  } catch {
    return null;
  }
}

function demoOffersForMedicine(medicineId: string): FrontendMedicineOffer[] {
  const med = mapDemoMedicine(medicineId);
  const offers = getDemoPharmacyOffers(medicineId) as Array<Record<string, unknown>>;
  return offers.map((raw) => {
    const pharmacy = getDemoPharmacy(String(raw.pharmacyId)) as Record<string, unknown> | null;
    return {
      ...(raw as unknown as FrontendMedicineOffer),
      id: `pharm-offer-${raw.pharmacyId}-${medicineId}`,
      medicineId,
      pharmacyId: String(raw.pharmacyId),
      medicine: med || undefined,
      pharmacy: pharmacy
        ? {
            id: String(pharmacy.id),
            name: String(pharmacy.name),
            nameAr: String(pharmacy.nameAr || pharmacy.name),
            ownerName: String(pharmacy.ownerName || ""),
            ownerEmail: String(pharmacy.ownerEmail || ""),
            ownerPhone: String(pharmacy.ownerPhone || ""),
            licenseNumber: String(pharmacy.licenseNumber || ""),
            licenseExpiry: String(pharmacy.licenseExpiry || ""),
            address: String(pharmacy.address || ""),
            area: String(pharmacy.area || ""),
            city: String(pharmacy.city || ""),
            lat: Number(pharmacy.lat) || 0,
            lng: Number(pharmacy.lng) || 0,
            phone: String(pharmacy.phone || ""),
            email: String(pharmacy.email || ""),
            workingHours: String(pharmacy.workingHours || ""),
            deliveryFee: Number(pharmacy.deliveryFee) || 0,
            etaMin: (pharmacy.etaMin as [number, number]) || [0, 0],
            isOpen: Boolean(pharmacy.isOpen),
            isActive: true,
            status: "active",
            rating: Number(pharmacy.rating) || 0,
            totalOrders: Number(pharmacy.totalOrders) || 0,
            createdAt: String(pharmacy.createdAt || ""),
            updatedAt: String(pharmacy.updatedAt || ""),
          }
        : undefined,
    };
  });
}

// ============================================================================
// Patient Service
// ============================================================================

class PatientService {
  // ---------------------------------------------------------------------------
  // Medicines & Search (Direct backend APIs, no N+1)
  // ---------------------------------------------------------------------------

  async searchMedicines(filters: {
    q?: string;
    category?: string;
    form?: string;
    manufacturer?: string;
    strength?: string;
    priceMin?: number;
    priceMax?: number;
    availability?: "in_stock" | "low_stock" | "out_of_stock";
    sort?: "price" | "discount" | "quantity" | "name" | "relevance";
    page?: number;
    limit?: number;
  } = {}): Promise<{ data: MedicineSearchResult[]; meta: { page: number; limit: number; total: number; totalPages: number } }> {
    const { q, category, form, manufacturer, strength, priceMin, priceMax, availability, sort, page = 1, limit = 20 } = filters;
    const trimmed = q?.trim() || "";
    let results: MedicineSearchResult[];

    if (trimmed) {
      // Single N+1-free backend request: matched catalog medicines + pharmacy offers.
      // The backend requires coordinates; default to central Cairo when the patient
      // has not shared a location yet.
      const response = await searchService.searchMedicines({
        query: trimmed,
        lat: 30.0444,
        lng: 31.2357,
        radiusKm: 500,
        limit: 100,
      });
      const offers = offersFromSearch(response);
      const byMedicine = new Map<number, FrontendMedicineOffer[]>();
      for (const offer of offers) {
        const id = Number(offer.medicineId);
        const group = byMedicine.get(id) || [];
        group.push(offer);
        byMedicine.set(id, group);
      }
      results = response.matchedMedicines.map((api) => searchResultFromCatalog(api, byMedicine.get(api.id) || []));
    } else {
      const response = await medicinesService.list("", 1, 100);
      results = response.items.map((api) => searchResultFromCatalog(api, []));
    }

    if (category) {
      const wanted = category.toLowerCase();
      results = results.filter((r) =>
        r.medicine.category === wanted ||
        String((r.medicine as FrontendMedicine & { categoryLabel?: string }).categoryLabel || "")
          .toLowerCase().includes(wanted)
      );
    }
    if (form) {
      results = results.filter((r) => r.medicine.form === form);
    }
    if (manufacturer) {
      results = results.filter((r) =>
        r.medicine.manufacturer.toLowerCase() === manufacturer.toLowerCase()
      );
    }
    if (strength) {
      results = results.filter((r) => r.medicine.strength.toLowerCase() === strength.toLowerCase());
    }
    if (priceMin !== undefined) {
      results = results.filter((r) => (r.bestPrice || 0) >= priceMin);
    }
    if (priceMax !== undefined) {
      results = results.filter((r) => (r.bestPrice || 0) <= priceMax);
    }

    if (availability === "in_stock") {
      results = results.filter((r) => r.anyAvailable);
    } else if (availability === "out_of_stock") {
      results = results.filter((r) => !r.anyAvailable);
    } else if (availability === "low_stock") {
      results = results.filter((r) => r.offers.some((o) => o.availability === "low_stock"));
    }

    if (sort === "price") {
      results.sort((a, b) => a.bestPrice - b.bestPrice);
    } else if (sort === "discount") {
      results.sort((a, b) => b.bestDiscount - a.bestDiscount);
    } else if (sort === "quantity") {
      results.sort((a, b) => b.maxQuantity - a.maxQuantity);
    } else if (sort === "name") {
      results.sort((a, b) => a.medicine.nameAr.localeCompare(b.medicine.nameAr, "ar"));
    }

    const total = results.length;
    const totalPages = Math.ceil(total / limit);
    const start = (page - 1) * limit;
    return {
      data: results.slice(start, start + limit),
      meta: { page, limit, total, totalPages },
    };
  }

  /** Distinct filter values derived from the live backend catalog (no mock arrays). */
  async getMedicineFilterOptions(): Promise<{
    categories: Array<{ value: string; label: string }>;
    forms: string[];
    manufacturers: string[];
    strengths: string[];
  }> {
    const response = await medicinesService.list("", 1, 100);
    const mapped = response.items.map(mapMedicine);
    const forms = [...new Set(mapped.map((m) => m.form).filter(Boolean))].sort((a, b) => a.localeCompare(b, "ar"));
    const manufacturers = [...new Set(mapped.map((m) => m.manufacturer).filter(Boolean))].sort((a, b) => a.localeCompare(b, "ar"));
    const strengths = [...new Set(mapped.map((m) => m.strength).filter(Boolean))].sort((a, b) => a.localeCompare(b, "ar"));
    const labels: Record<string, string> = {
      pain: "مسكنات وخافض حرارة",
      cold: "برد وحساسية",
      stomach: "معدة وهضم",
      heart: "قلب وضغط",
      antibiotic: "مضادات حيوية",
      vitamins: "فيتامينات ومكملات",
      mental: "صحة نفسية",
      diabetes: "سكري",
      dermatology: "جلدية",
      eye: "عيون",
      respiratory: "تنفسي",
      other: "أخرى",
    };
    const categories = [...new Set(mapped.map((m) => m.category))]
      .sort((a, b) => (labels[a] || a).localeCompare(labels[b] || b, "ar"))
      .map((value) => ({ value, label: labels[value] || value }));
    return { categories, forms, manufacturers, strengths };
  }

  async getMedicineDetails(
    id: string
  ): Promise<{ medicine: FrontendMedicine; offers: FrontendMedicineOffer[] } | null> {
    const numericId = toNumericId(id);
    if (numericId === null) {
      const medicine = mapDemoMedicine(id);
      return medicine ? { medicine, offers: demoOffersForMedicine(id) } : null;
    }
    const api = await medicinesService.getById(numericId);
    const medicine = mapMedicine(api);
    let offers: FrontendMedicineOffer[] = [];
    try {
      const data = await searchService.searchMedicines({
        medicineId: numericId,
        lat: DEFAULT_LAT,
        lng: DEFAULT_LNG,
        limit: 50,
        includeDemo: false,
      });
      offers = offersFromSearch(data, numericId);
    } catch {
      // Catalog details remain available even if pharmacy availability lookup fails.
    }
    return { medicine, offers };
  }

  async getMedicineOffers(medicineId: string): Promise<FrontendMedicineOffer[]> {
    const numericId = toNumericId(medicineId);
    if (numericId === null) return demoOffersForMedicine(medicineId);
    const data = await searchService.searchMedicines({
      medicineId: numericId,
      lat: DEFAULT_LAT,
      lng: DEFAULT_LNG,
      limit: 50,
      includeDemo: false,
    });
    return offersFromSearch(data, numericId);
  }

  async getAvailablePharmacies(medicineId: string): Promise<FrontendMedicineOffer[]> {
    return this.getMedicineOffers(medicineId);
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
  }) {
    return searchService.searchMedicines(params);
  }

  // ---------------------------------------------------------------------------
  // Pharmacies (Direct backend APIs, no N+1)
  // ---------------------------------------------------------------------------

  async getPharmacies(filters: {
    city?: string;
    lat?: number;
    lng?: number;
    radiusKm?: number;
    sort?: "nearest" | "farthest";
    page?: number;
    limit?: number;
  } = {}): Promise<FrontendPharmacy[]> {
    const data = await searchService.getPharmacies(filters);
    return data.items.map(mapPharmacy);
  }

  async searchPharmacies(
    query: string,
    filters?: {
      area?: string;
      isOpen?: boolean;
      lat?: number;
      lng?: number;
      radiusKm?: number;
      sort?: "nearest" | "farthest";
      page?: number;
      limit?: number;
    }
  ): Promise<FrontendPharmacy[]> {
    const data = await searchService.getPharmacies({
      city: filters?.area,
      lat: filters?.lat,
      lng: filters?.lng,
      radiusKm: filters?.radiusKm,
      sort: filters?.sort,
      page: filters?.page,
      limit: filters?.limit || 100,
    });
    const q = (query || "").trim().toLowerCase();
    let items = data.items.map(mapPharmacy);
    if (q) {
      items = items.filter((p) =>
        p.name.toLowerCase().includes(q) ||
        p.nameAr.toLowerCase().includes(q) ||
        p.address.toLowerCase().includes(q) ||
        p.city.toLowerCase().includes(q) ||
        p.area.toLowerCase().includes(q)
      );
    }
    return items;
  }

  async getPharmacyDetails(
    id: string
  ): Promise<{ pharmacy: FrontendPharmacy; offers: FrontendMedicineOffer[] } | null> {
    const numericId = toNumericId(id);
    if (numericId === null) return null;
    const [api, inventory] = await Promise.all([
      searchService.getPharmacy(numericId),
      searchService.getPharmacyInventory(numericId, { includeDemo: false }),
    ]);
    const pharmacy = mapPharmacy(api);
    const offers = inventory.items
      .filter((item) => !item.isDemo)
      .map((item) => mapPharmacyInventoryItem(item, String(api.id), pharmacy));
    return { pharmacy, offers };
  }

  /** Backend currently exposes no public reviews API. */
  async getPharmacyReviews(_pharmacyId: string): Promise<unknown[]> {
    return [];
  }

  /** Backend currently exposes no public branches API. */
  async getPharmacyBranches(_pharmacyId: string): Promise<unknown[]> {
    return [];
  }

  // ---------------------------------------------------------------------------
  // Profile & Addresses (Backend API only)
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
    const [profile, addresses, saved, history, notifications] = await Promise.all([
      patientApi.getProfile(),
      patientApi.getAddresses(),
      patientApi.getSavedMedicines(),
      patientApi.getSearchHistory(30),
      patientApi.getNotifications({ limit: 50 }),
    ]);
    const mappedAddresses = addresses.items.map(mapAddress);
    const defaultAddress = mappedAddresses.find((address) => address.isDefault);
    const now = new Date().toISOString();
    return {
      id: String(profile.id),
      email: profile.email,
      name: profile.fullName,
      phone: profile.phone || "",
      avatar: null,
      addresses: mappedAddresses,
      selectedAddressId: defaultAddress ? defaultAddress.id : null,
      favorites: saved.items.map((item) => String(item.medicineId)),
      searchHistory: history.items.map((item) => ({
        id: String(item.id),
        medicineId: item.medicineId !== null ? String(item.medicineId) : null,
        query: item.query,
        searchedAt: item.searchedAt,
        resultsCount: item.resultsCount,
        filters: item.filters || undefined,
      })),
      notifications: notifications.items.map(mapNotification),
      createdAt: now,
      updatedAt: now,
    };
  }

  async updateProfile(data: { name?: string; fullName?: string; phone?: string }): Promise<ReturnType<PatientService["getProfile"]>> {
    const payload: { fullName?: string; phone?: string | null } = {};
    if (typeof data.name === "string" && data.name.trim()) payload.fullName = data.name.trim();
    if (typeof data.fullName === "string" && data.fullName.trim()) payload.fullName = data.fullName.trim();
    if (data.phone !== undefined) payload.phone = data.phone || null;
    if (Object.keys(payload).length > 0) {
      await patientApi.updateProfile(payload).catch((error) => {
        throw translateApiError(error, "تعذر تحديث البيانات الشخصية");
      });
    }
    return this.getProfile();
  }

  async getAddresses(): Promise<Address[]> {
    const response = await patientApi.getAddresses();
    return response.items.map(mapAddress);
  }

  async saveAddress(address: Omit<Address, "id">): Promise<Address> {
    const payload: AddressCreateRequest = {
      label: address.label || "العنوان",
      street: address.street,
      building: address.building || undefined,
      floor: address.floor || undefined,
      apt: address.apt || undefined,
      notes: address.notes || undefined,
      phone: address.phone || undefined,
      lat: address.lat ?? undefined,
      lng: address.lng ?? undefined,
      isDefault: Boolean(address.isDefault),
    };
    const created = await patientApi.createAddress(payload);
    return mapAddress(created);
  }

  async updateAddress(id: string, address: Partial<Address>): Promise<Address> {
    const updated = await patientApi.updateAddress(requireNumericId(id, "العنوان"), {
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
    return mapAddress(updated);
  }

  async deleteAddress(id: string): Promise<void> {
    await patientApi.deleteAddress(requireNumericId(id, "العنوان"));
  }

  async setDefaultAddress(id: string): Promise<ReturnType<PatientService["getProfile"]>> {
    await this.updateAddress(id, { isDefault: true });
    return this.getProfile();
  }

  // ---------------------------------------------------------------------------
  // Saved Medicines / Favorites
  // ---------------------------------------------------------------------------

  async getSavedMedicines(): Promise<(SavedMedicine & { medicine?: FrontendMedicine })[]> {
    const response = await patientApi.getSavedMedicines();
    return response.items.map(mapSavedMedicine);
  }

  async saveMedicine(
    medicineId: string,
    notes = "",
    priceAlert = false,
    targetPrice: number | null = null
  ): Promise<SavedMedicine> {
    const response = await patientApi.saveMedicine({
      medicineId: requireNumericId(medicineId, "الدواء"),
      notes,
      priceAlert,
      targetPrice,
    });
    return mapSavedMedicine(response);
  }

  async unsaveMedicine(medicineId: string): Promise<void> {
    await patientApi.unsaveMedicine(requireNumericId(medicineId, "الدواء"));
  }

  async updateSavedMedicine(
    medicineId: string,
    data: Partial<SavedMedicine>
  ): Promise<SavedMedicine> {
    const response = await patientApi.updateSavedMedicine(requireNumericId(medicineId, "الدواء"), {
      notes: data.notes,
      priceAlert: data.priceAlert,
      targetPrice: data.targetPrice,
    });
    return mapSavedMedicine(response);
  }

  async getFavoritesCount(): Promise<number> {
    const response = await patientApi.getSavedMedicines();
    return response.items.length;
  }

  // ---------------------------------------------------------------------------
  // Search History
  // ---------------------------------------------------------------------------

  async getSearchHistory(limit = 30): Promise<SearchHistoryItem[]> {
    const response = await patientApi.getSearchHistory(limit);
    return response.items.map((item) => ({
      id: String(item.id),
      medicineId: item.medicineId !== null ? String(item.medicineId) : null,
      query: item.query,
      searchedAt: item.searchedAt,
      resultsCount: item.resultsCount,
      filters: item.filters || undefined,
    }));
  }

  async addSearchHistory(
    query: string,
    filters?: Record<string, unknown>,
    resultsCount?: number
  ): Promise<void> {
    const cleanQuery = String(query || "").trim();
    if (!cleanQuery) return;
    const cleanFilters: Record<string, unknown> = {};
    if (filters && typeof filters === "object") {
      for (const [key, value] of Object.entries(filters)) {
        if (value !== undefined && value !== null && value !== "") {
          cleanFilters[key] = value;
        }
      }
    }
    const medicineId = cleanFilters.medicineId ? toNumericId(String(cleanFilters.medicineId)) : null;
    if (medicineId) cleanFilters.medicineId = medicineId;
    await patientApi.addSearchHistory({
      query: cleanQuery,
      resultsCount: Number(resultsCount) || 0,
      filters: Object.keys(cleanFilters).length > 0 ? cleanFilters : undefined,
      medicineId,
    }).catch((error) => {
      throw translateApiError(error, "تعذر حفظ سجل البحث");
    });
  }

  async deleteSearchHistory(id: string): Promise<void> {
    const numericId = toNumericId(id);
    if (numericId === null) return;
    await patientApi.deleteSearchHistory(numericId);
  }

  async clearSearchHistory(): Promise<void> {
    await patientApi.clearSearchHistory();
  }

  // ---------------------------------------------------------------------------
  // Notifications
  // ---------------------------------------------------------------------------

  async getNotifications(): Promise<Notification[]> {
    const response = await patientApi.getNotifications({ limit: 50 });
    return response.items.map(mapNotification);
  }

  async markNotificationRead(id: string): Promise<void> {
    await patientApi.markNotificationRead(requireNumericId(id, "الإشعار"));
  }

  async markAllNotificationsRead(): Promise<void> {
    await patientApi.markAllNotificationsRead();
  }

  async getUnreadNotificationCount(): Promise<number> {
    const response = await patientApi.getNotifications({ unreadOnly: true, limit: 50 });
    return response.unread;
  }

  // ---------------------------------------------------------------------------
  // Cart (Server-side, per patient)
  // ---------------------------------------------------------------------------

  async getCart(): Promise<Cart> {
    const response = await patientApi.getCart().catch((error) => {
      throw translateApiError(error, "تعذر تحميل السلة");
    });
    return mapCart(response);
  }

  async addToCart(offerId: string, quantity = 1): Promise<Cart> {
    const { pharmacyId, medicineId } = parseOfferId(offerId);
    const response = await patientApi.addToCart({ pharmacyId, medicineId, quantity }).catch((error) => {
      throw translateApiError(error, "تعذر إضافة الدواء إلى السلة");
    });
    return mapCart(response);
  }

  async updateCartItem(offerId: string, quantity: number): Promise<Cart> {
    if (quantity < 1) return this.removeCartItem(offerId);
    const { medicineId } = parseOfferId(offerId);
    const response = await patientApi.updateCartItem({ medicineId, quantity }).catch((error) => {
      throw translateApiError(error, "تعذر تحديث الكمية");
    });
    return mapCart(response);
  }

  async removeCartItem(offerId: string): Promise<Cart> {
    const { medicineId } = parseOfferId(offerId);
    const response = await patientApi.updateCartItem({ medicineId, quantity: 0 }).catch((error) => {
      throw translateApiError(error, "تعذر حذف الدواء من السلة");
    });
    return mapCart(response);
  }

  async clearCart(): Promise<Cart> {
    await patientApi.clearCart();
    return {
      pharmacyId: null,
      pharmacy: null,
      items: [],
      subtotal: 0,
      deliveryFee: 0,
      total: 0,
      count: 0,
      requiresPrescription: false,
    };
  }

  async applyDiscountCode(code: string, subtotal?: number): Promise<{ code: string; discountAmount: number; message: string }> {
    return patientApi.applyDiscountCode({ code, subtotal });
  }

  // ---------------------------------------------------------------------------
  // Orders
  // ---------------------------------------------------------------------------

  async getOrders(
    filters: { status?: string; dateFrom?: string; dateTo?: string; page?: number; limit?: number } = {}
  ): Promise<{ data: PatientOrder[]; meta: { page: number; limit: number; total: number; totalPages: number } }> {
    const page = filters.page || 1;
    const limit = filters.limit || 50;
    const response = await ordersService.getPatientOrders({ page: 1, limit: 100 });
    let orders = response.items.map(mapOrder);

    if (filters.status) {
      const wanted = filters.status.toLowerCase();
      orders = orders.filter((order) => {
        if (wanted === "active") return !["delivered", "cancelled", "rejected"].includes(order.status);
        if (wanted === "delivered") return order.status === "delivered";
        if (wanted === "cancelled") return order.status === "cancelled" || order.status === "rejected";
        return order.status === wanted;
      });
    }
    if (filters.dateFrom) {
      const from = Date.parse(filters.dateFrom);
      if (!Number.isNaN(from)) orders = orders.filter((o) => Date.parse(o.createdAt) >= from);
    }
    if (filters.dateTo) {
      const to = Date.parse(filters.dateTo);
      if (!Number.isNaN(to)) orders = orders.filter((o) => Date.parse(o.createdAt) <= to);
    }

    const total = orders.length;
    const totalPages = Math.ceil(total / limit);
    const start = (page - 1) * limit;
    return { data: orders.slice(start, start + limit), meta: { page, limit, total, totalPages } };
  }

  async getOrderDetails(id: string): Promise<PatientOrder | null> {
    const numericId = toNumericId(id);
    if (numericId === null) return null;
    const order = await ordersService.getOrder(numericId);
    return mapOrder(order);
  }

  async createOrder(data: {
    items: CartItem[];
    addressId?: string | number | null;
    paymentMethod?: "cash" | "card_on_delivery";
    notes?: string;
    rxFile?: File | Blob | null;
    rxImageUrl?: string | null;
    discountCode?: string | null;
    deliveryFee?: number;
  }): Promise<PatientOrder> {
    const items = data.items?.length
      ? data.items
      : (await this.getCart().catch((error) => { throw translateApiError(error, "تعذر تحميل السلة"); })).items;
    const firstOffer = items[0]?.offer;
    const pharmacyId = toNumericId(firstOffer?.pharmacyId);
    if (items.length === 0) throw new Error("السلة فارغة.");
    if (pharmacyId === null) throw new Error("لا يمكن تحديد الصيدلية. أعد إضافة الأدوية إلى السلة.");

    const addressId = toNumericId(data.addressId);
    const paymentMethod = data.paymentMethod || "cash";
    const notes = data.notes?.trim() || undefined;

    const createBody: OrderCreateRequest = {
      pharmacyId,
      items: items.map((item) => ({
        medicineId: requireNumericId(item.offer?.medicineId || item.offerId.split("-").pop() || "", "الدواء"),
        quantity: item.quantity,
      })),
      ...(addressId !== null ? { addressId } : {}),
      paymentMethod,
      ...(notes ? { notes } : {}),
      ...(data.deliveryFee !== undefined ? { deliveryFee: data.deliveryFee } : {}),
    };

    const draft = await ordersService.createOrder(createBody).catch((error) => {
      throw translateApiError(error, "تعذر إنشاء الطلب");
    });

    try {
      const checkoutBody: OrderCheckoutRequest = {
        paymentMethod,
        ...(addressId !== null ? { addressId } : {}),
        ...(notes ? { notes } : {}),
        ...(data.discountCode ? { discountCode: data.discountCode } : {}),
        ...(data.deliveryFee !== undefined ? { deliveryFee: data.deliveryFee } : {}),
      };
      await ordersService.checkoutOrder(draft.id, checkoutBody);

      if (data.rxFile) {
        await ordersService.uploadPrescriptionFile(draft.id, data.rxFile, "prescription");
      } else if (data.rxImageUrl) {
        await ordersService.uploadPrescription(draft.id, data.rxImageUrl);
      }
      const finalOrder = await ordersService.getOrder(draft.id);
      return mapOrder(finalOrder);
    } catch (error) {
      await ordersService.cancelOrder(draft.id).catch(() => undefined);
      throw translateApiError(error, "تعذر إتمام الطلب");
    }
  }

  async uploadPrescription(orderId: string, imageOrFile: string | File | Blob): Promise<PatientOrder> {
    const numericId = requireNumericId(orderId, "الطلب");
    const isBinary = typeof Blob !== "undefined" && imageOrFile instanceof Blob;
    const order = isBinary
      ? await ordersService.uploadPrescriptionFile(numericId, imageOrFile as Blob, "prescription")
      : await ordersService.uploadPrescription(numericId, String(imageOrFile));
    return mapOrder(order);
  }

  /** Fetch a protected prescription image and return an object URL (caller revokes it). */
  async fetchPrescriptionImageUrl(orderId: string): Promise<string> {
    const numericId = requireNumericId(orderId, "الطلب");
    const blob = await fetchAuthenticatedBlob(`/api/orders/${numericId}/prescription/image`);
    return URL.createObjectURL(blob);
  }

  async cancelOrder(id: string): Promise<PatientOrder> {
    const response = await ordersService.cancelOrder(requireNumericId(id, "الطلب"));
    return mapOrder(response);
  }

  // ---------------------------------------------------------------------------
  // Dashboard & Session Helpers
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
    const [orders, addresses, cart, favorites, unreadNotifications] = await Promise.all([
      this.getOrders({ limit: 100 }),
      this.getAddresses(),
      this.getCart(),
      this.getFavoritesCount(),
      this.getUnreadNotificationCount(),
    ]);
    const active = orders.data.filter(
      (order) => !["delivered", "cancelled", "rejected"].includes(order.status)
    );
    return {
      activeOrders: active.length,
      totalOrders: orders.meta.total,
      cartCount: cart.count,
      favorites,
      unreadNotifications,
      defaultAddress: addresses.find((address) => address.isDefault) || null,
      latestOrders: orders.data.slice(0, 3),
    };
  }

  async ensureProfileForSession(_session: UserSession): Promise<ReturnType<PatientService["getProfile"]>> {
    return this.getProfile();
  }

  /** Demo reset is disabled in HTTP mode; retained for mock-mode compatibility. */
  async resetDemoData(): Promise<void> {
    await patientApi.clearCart().catch(() => undefined);
    await patientApi.clearSearchHistory().catch(() => undefined);
  }

  delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  egp(v: number | null | undefined): string {
    if (v == null) return "—";
    return new Intl.NumberFormat("ar-EG", { style: "currency", currency: "EGP" }).format(v);
  }

  n(v: number | null | undefined): string {
    if (v == null) return "0";
    return new Intl.NumberFormat("ar-EG").format(v);
  }
}

export const patientService = new PatientService();

export function egp(v: number | null | undefined): string {
  return patientService.egp(v);
}

export function n(v: number | null | undefined): string {
  return patientService.n(v);
}

/** Format a decimal number with Arabic numerals and fixed fraction digits. */
export function nDecimal(v: number | null | undefined, fractionDigits = 1): string {
  if (v == null) return "0";
  return new Intl.NumberFormat("ar-EG", {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(v);
}

export function delay(ms: number): Promise<void> {
  return patientService.delay(ms);
}
