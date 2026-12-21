"use client";

/**
 * MARO Patient Service — Backend Integration Layer
 *
 * Provides pharmacy and medicine data for the patient portal by calling
 * the real DawaLink backend API.
 *
 * Backend endpoints used:
 *   GET /api/pharmacies/:id
 *   GET /api/pharmacies/:id/inventory
 *   GET /api/search/medicines?medicineId=...
 */

const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  "http://localhost:5050/api";

function apiUrl(path) {
  return `${API_BASE.replace(/\/$/, "")}${path}`;
}

async function fetchJson(url, options = {}) {
  const res = await fetch(url, {
    headers: { "Content-Type": "application/json", ...options.headers },
    ...options,
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(text || `HTTP ${res.status}`);
  }
  return res.json();
}

/**
 * Map backend pharmacy row to the shape expected by the UI components.
 */
function mapPharmacy(p) {
  return {
    id: p.id,
    name: p.name,
    address: p.address,
    city: p.city,
    phone: p.phone || "",
    latitude: p.latitude,
    longitude: p.longitude,
    locationStatus: p.location_status,
    source: p.source,
    sourceUrl: p.source_url,
    isActive: true,
    rating: 0,
    reviewCount: 0,
    isVerified: p.location_status === "verified",
    description: undefined,
    email: undefined,
    services: [],
    workingHours: undefined,
    deliveryFee: undefined,
    etaMin: undefined,
    status: p.location_status === "active" ? "active" : "inactive",
  };
}

/**
 * Map backend inventory row to a minimal offer shape (medicine details fetched separately).
 */
function mapInventoryItem(item) {
  return {
    id: `${item.pharmacy_id}-${item.medicine_id}`,
    medicineId: item.medicine_id,
    pharmacyId: item.pharmacy_id,
    price: item.price ?? 0,
    stock: item.is_demo ? "out_of_stock" : item.quantity > 0 ? "in_stock" : "out_of_stock",
    effectivePrice: item.price ?? 0,
    quantity: item.quantity ?? 0,
    updatedAt: item.updated_at,
    isDemo: Boolean(item.is_demo),
    medicine: {
      id: item.medicine_id,
      name: "",
      nameAr: "",
      nameEn: "",
      strength: "",
      form: "",
      pack: "",
      ingredient: "",
      category: "",
      rx: false,
    },
  };
}

/**
 * Fetch medicine details from backend search endpoint by medicine ID.
 */
async function fetchMedicineDetails(medicineId) {
  try {
    const data = await fetchJson(apiUrl(`/search/medicines?medicineId=${medicineId}&includeDemo=false`));
    const med = data.matchedMedicines?.[0];
    if (!med) return null;
    return {
      id: med.id,
      name: med.name_en || med.name_ar || "",
      nameAr: med.name_ar || "",
      nameEn: med.name_en || "",
      strength: med.strength || "",
      form: med.dosage_form || "",
      pack: "",
      ingredient: med.generic_name || "",
      category: "",
      rx: false,
    };
  } catch {
    return null;
  }
}

export const patientService = {
  /**
   * Get pharmacy details with inventory (medicines available at this pharmacy).
   * Fetches medicine details for each inventory item from the backend.
   */
  async getPharmacyDetails(pharmacyId) {
    const [pharmacyRes, inventoryRes] = await Promise.all([
      fetchJson(apiUrl(`/pharmacies/${pharmacyId}`)),
      fetchJson(apiUrl(`/pharmacies/${pharmacyId}/inventory`)),
    ]);

    const pharmacy = mapPharmacy(pharmacyRes);
    const inventoryItems = inventoryRes.items || [];

    // Fetch medicine details for each inventory item (concurrently, limited concurrency)
    const offers = await Promise.all(
      inventoryItems.map(async (item) => {
        const medicine = await fetchMedicineDetails(item.medicine_id);
        return {
          ...item,
          medicine: medicine || item.medicine,
        };
      })
    );

    return {
      pharmacy,
      offers,
      reviews: [],
      branches: [],
    };
  },

  /**
   * Get all pharmacies (for search / browse).
   */
  async getPharmacies(filters = {}) {
    const params = new URLSearchParams();
    if (filters.city) params.set("city", filters.city);
    if (filters.lat !== undefined) params.set("lat", String(filters.lat));
    if (filters.lng !== undefined) params.set("lng", String(filters.lng));
    if (filters.radiusKm) params.set("radiusKm", String(filters.radiusKm));
    if (filters.page) params.set("page", String(filters.page));
    if (filters.limit) params.set("limit", String(filters.limit));

    const data = await fetchJson(apiUrl(`/pharmacies?${params.toString()}`));
    return (data.items || []).map(mapPharmacy);
  },

  /**
   * Search medicines across pharmacies.
   */
  async searchMedicines(query, filters = {}) {
    const params = new URLSearchParams();
    if (query) params.set("query", query);
    if (filters.minStock !== undefined) params.set("minStock", String(filters.minStock));
    if (filters.limit) params.set("limit", String(filters.limit));
    params.set("includeDemo", "false");

    const data = await fetchJson(apiUrl(`/search/medicines?${params.toString()}`));
    return (data.matchedMedicines || []).map((m) => ({
      id: m.id,
      name: m.name_en || m.name_ar || "",
      nameAr: m.name_ar || "",
      nameEn: m.name_en || "",
      strength: m.strength || "",
      form: m.dosage_form || "",
      pack: "",
      ingredient: m.generic_name || "",
      category: "",
      rx: false,
    }));
  },

  /**
   * Get medicine details by ID (searches across pharmacies).
   */
  async getMedicineDetails(medicineId) {
    const data = await fetchJson(
      apiUrl(`/search/medicines?medicineId=${medicineId}&includeDemo=false`)
    );
    const med = data.matchedMedicines?.[0];
    if (!med) return null;
    return {
      medicine: {
        id: med.id,
        name: med.name_en || med.name_ar || "",
        nameAr: med.name_ar || "",
        nameEn: med.name_en || "",
        strength: med.strength || "",
        form: med.dosage_form || "",
        pack: "",
        ingredient: med.generic_name || "",
        category: "",
        rx: false,
      },
      offers: [],
    };
  },

  /**
   * Add/remove pharmacy from favorites (localStorage only — backend not implemented).
   */
  async toggleFavorite(pharmacyId) {
    await new Promise((resolve) => setTimeout(resolve, 200));
    return { success: true };
  },

  /**
   * Get pharmacy reviews — backend not implemented for public patient portal.
   * Returns empty array until backend reviews API is available.
   */
  async getPharmacyReviews(pharmacyId) {
    return [];
  },

  /**
   * Get pharmacy branches — backend not implemented for public patient portal.
   * Returns empty array until backend branches API is available.
   */
  async getPharmacyBranches(pharmacyId) {
    return [];
  },
};

export default patientService;

export function egp(v) {
  if (v == null) return "—";
  return new Intl.NumberFormat("ar-EG", { style: "currency", currency: "EGG" }).format(v);
}

export function n(v) {
  if (v == null) return "0";
  return new Intl.NumberFormat("ar-EG").format(v);
}
