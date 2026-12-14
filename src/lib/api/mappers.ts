// MARO Platform - API Response Mappers
// Converts backend API responses to frontend-friendly types

import type {
  Medicine,
  PharmacyWithMedicines,
  AvailableMedicine,
  Pharmacy,
  PharmacyInventoryItem,
  Warehouse,
  WarehouseWithMedicines,
  WarehouseAvailableMedicine,
  WarehouseInventoryItem,
  OrderResponse,
  OrderItemResponse,
  AdminUser,
  AdminMedicine,
  AdminLocation,
  StockAuditEntry,
} from "@/types/api";

import type {
  Medicine as FrontendMedicine,
  Pharmacy as FrontendPharmacy,
  MedicineOffer as FrontendMedicineOffer,
  Pharmacy as FrontendPharmacyType,
  Warehouse as FrontendWarehouse,
  PatientOrder,
  PurchaseOrder,
  InventoryItem,
  StockMovement,
  UserSession,
} from "@/types";

// ============================================================================
// Medicine Mappers
// ============================================================================

export function mapMedicine(api: Medicine): FrontendMedicine {
  return {
    id: String(api.id),
    name: api.name_en,
    nameAr: api.name_ar,
    activeIngredient: api.generic_name || "",
    strength: api.strength || "",
    form: (api.dosage_form as FrontendMedicine["form"]) || "أقراص",
    packSize: "", // Not in backend
    category: mapCategory(api.drug_class),
    manufacturer: api.manufacturer || "",
    manufacturerAr: api.manufacturer || "",
    barcode: api.barcode || undefined,
    imageUrl: undefined,
    description: undefined,
    descriptionAr: undefined,
    requiresPrescription: false, // Not directly in backend, would need separate field
    categoryLabel: api.drug_class ? mapCategoryLabel(api.drug_class) : undefined,
    createdAt: api.created_at,
    updatedAt: api.created_at,
  };
}

export function mapMedicineSearchResult(
  matchedMedicine: Medicine,
  pharmacies: PharmacyWithMedicines[]
): {
  medicine: FrontendMedicine;
  offers: FrontendMedicineOffer[];
  bestPrice: number;
  bestDiscount: number;
  maxQuantity: number;
  anyAvailable: boolean;
} {
  const medicine = mapMedicine(matchedMedicine);
  const offers: FrontendMedicineOffer[] = [];

  for (const pharmacy of pharmacies) {
    for (const available of pharmacy.availableMedicines) {
      if (available.medicineId === matchedMedicine.id) {
        offers.push({
          id: `offer-${pharmacy.id}-${available.medicineId}`,
          medicineId: String(available.medicineId),
          pharmacyId: String(pharmacy.id),
          price: available.price || 0,
          discountPercentage: 0,
          discountFlat: 0,
          availability: available.quantity > 0
            ? available.quantity < 10
              ? "low_stock"
              : "in_stock"
            : "out_of_stock",
          availableQuantity: available.quantity,
          minOrderQuantity: 1,
          maxOrderQuantity: 10,
          validFrom: new Date().toISOString().split("T")[0],
          validTo: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
          isActive: true,
          effectivePrice: available.price || 0,
          medicine,
          pharmacy: mapPharmacy(pharmacy),
        });
      }
    }
  }

  const availableOffers = offers.filter((o) => o.availability !== "out_of_stock");
  const bestPrice = availableOffers.length > 0
    ? Math.min(...availableOffers.map((o) => o.effectivePrice))
    : 0;
  const bestDiscount = 0; // Backend doesn't provide discount in search
  const maxQuantity = availableOffers.length > 0
    ? Math.max(...availableOffers.map((o) => o.availableQuantity))
    : 0;

  return {
    medicine,
    offers,
    bestPrice,
    bestDiscount,
    maxQuantity,
    anyAvailable: availableOffers.length > 0,
  };
}

// ============================================================================
// Pharmacy Mappers
// ============================================================================

export function mapPharmacy(api: Pharmacy | PharmacyWithMedicines): FrontendPharmacy {
  return {
    id: String(api.id),
    name: api.name,
    nameAr: api.name,
    ownerName: "",
    ownerEmail: "",
    ownerPhone: "",
    licenseNumber: "",
    licenseExpiry: "",
    address: api.address,
    area: api.city,
    city: api.city,
    lat: api.latitude,
    lng: api.longitude,
    phone: api.phone || "",
    email: "",
    workingHours: "",
    deliveryFee: 0,
    etaMin: [0, 0],
    isOpen: true,
    isActive: (api as Pharmacy).is_active === 1 || true,
    status: "active",
    rating: 0,
    totalOrders: 0,
    createdAt: (api as Pharmacy).created_at || new Date().toISOString(),
    updatedAt: (api as Pharmacy).created_at || new Date().toISOString(),
  };
}

export function mapPharmacyInventoryItem(api: PharmacyInventoryItem): FrontendMedicineOffer {
  const medicine: FrontendMedicine = {
    id: String(api.medicineId),
    name: api.nameEn,
    nameAr: api.nameAr,
    activeIngredient: api.genericName || "",
    strength: api.strength || "",
    form: (api.dosageForm as FrontendMedicine["form"]) || "أقراص",
    packSize: "",
    category: "other",
    manufacturer: "",
    manufacturerAr: "",
    requiresPrescription: false,
  };

  return {
    id: `pharm-offer-${api.medicineId}`,
    medicineId: String(api.medicineId),
    pharmacyId: "", // Will be set by caller
    price: api.price || 0,
    discountPercentage: 0,
    discountFlat: 0,
    availability: api.availability || (api.quantity > 0 ? (api.quantity < 10 ? "low_stock" : "in_stock") : "out_of_stock"),
    availableQuantity: api.quantity,
    minOrderQuantity: 1,
    maxOrderQuantity: 10,
    validFrom: new Date().toISOString().split("T")[0],
    validTo: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
    isActive: true,
    effectivePrice: api.price || 0,
    medicine,
  };
}

// ============================================================================
// Warehouse Mappers
// ============================================================================

export function mapWarehouse(api: Warehouse | WarehouseWithMedicines): FrontendWarehouse {
  return {
    id: String(api.id),
    name: api.nameAr || api.name,
    nameAr: api.nameAr || api.name,
    ownerName: "",
    ownerEmail: "",
    ownerPhone: "",
    licenseNumber: "",
    licenseExpiry: "",
    address: api.address,
    area: api.city,
    city: api.city,
    lat: api.latitude,
    lng: api.longitude,
    phone: api.phone || "",
    email: "",
    workingHours: "",
    contactPerson: "",
    isActive: (api as Warehouse).is_active === 1 || true,
    status: "active",
    rating: 0,
    totalPharmacies: 0,
    totalOrders: 0,
    createdAt: (api as Warehouse).created_at || new Date().toISOString(),
    updatedAt: (api as Warehouse).created_at || new Date().toISOString(),
  };
}

export function mapWarehouseAvailableMedicine(
  api: WarehouseAvailableMedicine,
  warehouseId: string
): FrontendMedicineOffer {
  const medicine: FrontendMedicine = {
    id: String(api.medicineId),
    name: api.nameEn,
    nameAr: api.nameAr,
    activeIngredient: "",
    strength: "",
    form: "أقراص",
    packSize: "",
    category: "other",
    manufacturer: "",
    manufacturerAr: "",
    requiresPrescription: false,
  };

  return {
    id: `offer-${warehouseId}-${api.medicineId}`,
    medicineId: String(api.medicineId),
    warehouseId,
    price: api.price || 0,
    discountPercentage: 0,
    discountFlat: 0,
    availability: api.quantity > 0 ? (api.quantity < 20 ? "low_stock" : "in_stock") : "out_of_stock",
    availableQuantity: api.quantity,
    minOrderQuantity: 1,
    maxOrderQuantity: 100,
    validFrom: new Date().toISOString().split("T")[0],
    validTo: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
    isActive: true,
    effectivePrice: api.price || 0,
    medicine,
    warehouse: { id: warehouseId } as FrontendWarehouse,
  };
}

export function mapWarehouseInventoryItem(
  api: WarehouseInventoryItem,
  warehouseId: string
): InventoryItem {
  return {
    id: `inv-${warehouseId}-${api.medicineId}`,
    medicineId: String(api.medicineId),
    warehouseId,
    batchNumber: "",
    manufactureDate: "",
    expiryDate: "",
    quantity: api.quantity,
    reservedQuantity: 0,
    availableQuantity: api.quantity,
    damagedQuantity: 0,
    minStockLevel: 20,
    costPrice: 0,
    sellPrice: api.price || 0,
    location: "",
    isLowStock: api.quantity > 0 && api.quantity < 20,
    isExpiringSoon: false,
    daysToExpiry: 0,
    createdAt: api.updatedAt,
    updatedAt: api.updatedAt,
    medicine: {
      id: String(api.medicineId),
      name: api.nameEn,
      nameAr: api.nameAr,
      activeIngredient: api.genericName || "",
      strength: api.strength || "",
      form: (api.dosageForm as FrontendMedicine["form"]) || "أقراص",
      packSize: "",
      category: "other",
      manufacturer: "",
      manufacturerAr: "",
      requiresPrescription: false,
    },
  };
}

// ============================================================================
// Order Mappers
// ============================================================================

export function mapOrder(api: OrderResponse): PatientOrder {
  const statusMap: Record<string, PatientOrder["status"]> = {
    draft: "draft",
    placed: "received",
    preparing: "preparing",
    fulfilled: "delivered",
    cancelled: "cancelled",
    rejected: "rejected",
  };

  return {
    id: String(api.id),
    orderNumber: `ORD-${api.id}`,
    patientId: String(api.patientId),
    pharmacyId: String(api.pharmacyId),
    items: api.items.map(mapOrderItem),
    subtotal: api.items.reduce((sum, item) => sum + (item.unitPrice || 0) * item.quantity, 0),
    discountTotal: 0,
    deliveryFee: 0,
    total: api.totalEgp || 0,
    status: statusMap[api.status] || "received",
    statusHistory: api.statusHistory && api.statusHistory.length > 0
      ? api.statusHistory.map((entry) => ({
          status: (statusMap[entry.status] || entry.status) as PatientOrder["status"],
          at: entry.at,
          note: entry.note,
          by: String(entry.by),
        }))
      : [
          {
            status: statusMap[api.status] || "received",
            at: api.createdAt,
            note: "Order created",
            by: "system",
          },
        ],
    address: {
      id: "",
      label: "",
      street: api.pharmacyAddress,
      building: "",
      floor: "",
      apt: "",
      notes: "",
      phone: api.patientPhone,
      isDefault: true,
      createdAt: api.createdAt,
      updatedAt: api.createdAt,
    },
    paymentMethod: "cash",
    rxUploaded: Boolean(api.rxUploaded),
    rxImageUrl: api.rxImageUrl || undefined,
    createdAt: api.createdAt,
    updatedAt: api.updatedAt,
    pharmacy: {
      id: String(api.pharmacyId),
      name: api.pharmacyName,
      nameAr: api.pharmacyName,
      ownerName: "",
      ownerEmail: "",
      ownerPhone: "",
      licenseNumber: "",
      licenseExpiry: "",
      address: api.pharmacyAddress,
      area: "",
      city: "",
      lat: 0,
      lng: 0,
      phone: "",
      email: "",
      workingHours: "",
      deliveryFee: 0,
      etaMin: [0, 0],
      isOpen: true,
      isActive: true,
      status: "active",
      rating: 0,
      totalOrders: 0,
      createdAt: api.createdAt,
      updatedAt: api.createdAt,
    },
  };
}

function mapOrderItem(api: OrderItemResponse) {
  return {
    id: `item-${api.medicineId}`,
    medicineId: String(api.medicineId),
    offerId: "",
    quantity: api.quantity,
    unitPrice: api.unitPrice || 0,
    discountPercentage: 0,
    discountFlat: 0,
    lineTotal: api.lineTotal || 0,
    medicine: {
      id: String(api.medicineId),
      name: api.medicineNameEn,
      nameAr: api.medicineNameAr,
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
}

// ============================================================================
// Admin Mappers
// ============================================================================

export function mapAdminUser(api: AdminUser): UserSession {
  return {
    id: String(api.id),
    email: api.email,
    name: api.fullName,
    role: api.role,
    avatar: undefined,
    pharmacyId: undefined,
    warehouseId: undefined,
    permissions: api.role === "admin" ? ["*"] : [],
  };
}

export function mapAdminMedicine(api: AdminMedicine): FrontendMedicine {
  return {
    id: String(api.id),
    name: api.name_en,
    nameAr: api.name_ar,
    activeIngredient: api.generic_name || "",
    strength: api.strength || "",
    form: (api.dosage_form as FrontendMedicine["form"]) || "أقراص",
    packSize: "",
    category: mapCategory(""),
    manufacturer: "",
    manufacturerAr: "",
    barcode: api.barcode || undefined,
    requiresPrescription: false,
    categoryLabel: undefined,
    createdAt: api.created_at,
    updatedAt: api.created_at,
  };
}

export function mapAdminLocation(api: AdminLocation): FrontendPharmacy | FrontendWarehouse {
  const base = {
    id: String(api.id),
    name: api.name,
    nameAr: api.name,
    ownerName: "",
    ownerEmail: "",
    ownerPhone: "",
    licenseNumber: "",
    licenseExpiry: "",
    address: api.address,
    area: api.city,
    city: api.city,
    lat: api.latitude,
    lng: api.longitude,
    phone: api.phone || "",
    email: "",
    workingHours: "",
    isActive: api.is_active === 1,
    status: api.is_active === 1 ? "active" : "suspended" as const,
    rating: 0,
    createdAt: api.created_at,
    updatedAt: api.created_at,
  };

  // We can't distinguish pharmacy vs warehouse from this response alone
  // The caller should use the appropriate type
  return base as FrontendPharmacy;
}

// ============================================================================
// Stock Movement Mapper
// ============================================================================

export function mapStockMovement(api: StockAuditEntry): StockMovement {
  return {
    id: String(api.id),
    inventoryItemId: String(api.medicineId),
    type: api.newQuantity > (api.oldQuantity || 0) ? "in" : "out",
    quantity: Math.abs(api.newQuantity - (api.oldQuantity || 0)),
    previousQuantity: api.oldQuantity || 0,
    newQuantity: api.newQuantity,
    reason: "",
    referenceId: undefined,
    referenceType: undefined,
    performedBy: String(api.changedBy),
    createdAt: api.createdAt,
  };
}

// ============================================================================
// Category Helpers
// ============================================================================

function mapCategory(drugClass: string | null): FrontendMedicine["category"] {
  if (!drugClass) return "other";
  const lower = drugClass.toLowerCase();
  if (lower.includes("pain") || lower.includes("analgesic")) return "pain";
  if (lower.includes("cold") || lower.includes("allergy") || lower.includes("antihistamine")) return "cold";
  if (lower.includes("stomach") || lower.includes("digest") || lower.includes("gi")) return "stomach";
  if (lower.includes("heart") || lower.includes("cardio") || lower.includes("bp") || lower.includes("hypertension")) return "heart";
  if (lower.includes("antibiotic") || lower.includes("antimicrobial")) return "antibiotic";
  if (lower.includes("vitamin") || lower.includes("supplement")) return "vitamins";
  if (lower.includes("mental") || lower.includes("psych") || lower.includes("antidepress")) return "mental";
  if (lower.includes("diabetes") || lower.includes("insulin")) return "diabetes";
  if (lower.includes("derma") || lower.includes("skin")) return "dermatology";
  if (lower.includes("eye") || lower.includes("ophthalmic")) return "eye";
  if (lower.includes("respiratory") || lower.includes("asthma") || lower.includes("copd")) return "respiratory";
  return "other";
}

function mapCategoryLabel(drugClass: string): string {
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
  const cat = mapCategory(drugClass);
  return labels[cat] || drugClass;
}