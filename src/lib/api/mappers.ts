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

export function medicineRequiresPrescription(api: Medicine): boolean {
  const flag: unknown = api.requires_prescription ?? api.requiresPrescription;
  return flag === 1 || flag === true || flag === "1" || flag === "true";
}

export function mapMedicine(api: Medicine): FrontendMedicine {
  const drugClass = api.drug_class ?? api.drugClass ?? "";
  const referencePrice = api.reference_price_egp ?? api.referencePriceEgp ?? undefined;
  const createdAt = api.created_at ?? api.createdAt ?? new Date().toISOString();
  return {
    id: String(api.id),
    name: api.name_en || api.name_ar || "",
    nameAr: api.name_ar || api.name_en || "",
    activeIngredient: api.generic_name || "",
    strength: api.strength || "",
    form: (api.dosage_form as FrontendMedicine["form"]) || "أقراص",
    packSize: "", // Not in backend
    category: mapCategory(drugClass || null),
    manufacturer: api.manufacturer || "",
    manufacturerAr: api.manufacturer || "",
    barcode: api.barcode || undefined,
    imageUrl: undefined,
    description: undefined,
    descriptionAr: undefined,
    requiresPrescription: medicineRequiresPrescription(api),
    price: referencePrice ?? undefined,
    referencePriceEgp: referencePrice ?? undefined,
    categoryLabel: drugClass ? mapCategoryLabel(drugClass) : undefined,
    createdAt,
    updatedAt: createdAt,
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
          id: `pharm-offer-${pharmacy.id}-${available.medicineId}`,
          createdAt: available.updatedAt || new Date().toISOString(),
          updatedAt: available.updatedAt || new Date().toISOString(),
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

export function mapPharmacyInventoryItem(
  api: PharmacyInventoryItem,
  pharmacyId = "",
  pharmacy?: FrontendPharmacy
): FrontendMedicineOffer {
  const flag: unknown = api.requiresPrescription;
  const requiresPrescription = flag === 1 || flag === true || flag === "1" || flag === "true";
  const medicine: FrontendMedicine = {
    id: String(api.medicineId),
    name: api.nameEn,
    nameAr: api.nameAr,
    activeIngredient: api.genericName || "",
    strength: api.strength || "",
    form: (api.dosageForm as FrontendMedicine["form"]) || "أقراص",
    packSize: "",
    category: mapCategory(null),
    manufacturer: "",
    manufacturerAr: "",
    requiresPrescription,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  const pid = String(pharmacyId || "");
  const quantity = api.quantity || 0;
  const now = new Date();
  const validTo = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000).toISOString().split("T")[0];

  return {
    id: pid ? `pharm-offer-${pid}-${api.medicineId}` : `pharm-offer-${api.medicineId}`,
    medicineId: String(api.medicineId),
    pharmacyId: pid,
    createdAt: api.updatedAt || now.toISOString(),
    updatedAt: api.updatedAt || now.toISOString(),
    price: api.price ?? 0,
    discountPercentage: 0,
    discountFlat: 0,
    availability: quantity > 0 ? (quantity < 10 ? "low_stock" : "in_stock") : "out_of_stock",
    availableQuantity: quantity,
    minOrderQuantity: 1,
    maxOrderQuantity: 100,
    validFrom: now.toISOString().split("T")[0],
    validTo,
    isActive: true,
    effectivePrice: api.price ?? 0,
    medicine,
    pharmacy,
  };
}

// ============================================================================
// Warehouse Mappers
// ============================================================================

export function mapWarehouse(api: Warehouse | WarehouseWithMedicines): FrontendWarehouse {
  return {
    id: String(api.id),
    name: (api as Warehouse).nameAr || api.name,
    nameAr: (api as Warehouse).nameAr || api.name,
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
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  return {
    id: `offer-${warehouseId}-${api.medicineId}`,
    createdAt: api.updatedAt || new Date().toISOString(),
    updatedAt: api.updatedAt || new Date().toISOString(),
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
      createdAt: api.updatedAt,
      updatedAt: api.updatedAt,
    },
  };
}

// ============================================================================
// Order Mappers
// ============================================================================

export function resolveOrderStatus(
  apiStatus: string,
  requiresPrescription: boolean,
  rxUploaded: boolean
): PatientOrder["status"] {
  switch (apiStatus) {
    case "placed":
      return requiresPrescription && !rxUploaded ? "awaiting_rx" : "received";
    case "draft":
      return requiresPrescription && !rxUploaded ? "awaiting_rx" : "received";
    case "preparing":
      return "preparing";
    case "fulfilled":
      return "delivered";
    case "cancelled":
      return "cancelled";
    case "rejected":
      return "rejected";
    default:
      return "received";
  }
}

export function mapOrder(api: OrderResponse): PatientOrder {
  const requiresPrescription = Boolean(api.requiresPrescription);
  const rxUploaded = Boolean(api.rxUploaded);
  const status = resolveOrderStatus(api.status, requiresPrescription, rxUploaded);
  const subtotal = api.subtotal !== undefined && api.subtotal !== null
    ? api.subtotal
    : api.items.reduce((sum, item) => sum + (item.unitPrice || 0) * item.quantity, 0);
  const discountTotal = api.discountEgp || 0;
  const deliveryFee = api.deliveryFee || 0;
  const total = api.totalEgp !== null && api.totalEgp !== undefined
    ? api.totalEgp
    : Math.max(0, subtotal + deliveryFee - discountTotal);
  const snapshot = api.deliveryAddress || null;
  const address: PatientOrder["address"] = snapshot
    ? {
        id: snapshot.id !== undefined && snapshot.id !== null ? String(snapshot.id) : "",
        label: snapshot.label || "عنوان التوصيل",
        street: snapshot.street || "",
        building: snapshot.building || "",
        floor: snapshot.floor || "",
        apt: snapshot.apt || "",
        notes: snapshot.notes || "",
        phone: snapshot.phone || api.patientPhone || "",
        isDefault: true,
        lat: snapshot.lat ?? undefined,
        lng: snapshot.lng ?? undefined,
        createdAt: api.createdAt,
        updatedAt: api.updatedAt,
      }
    : {
        id: "",
        label: "عنوان التوصيل",
        street: api.pharmacyAddress || "",
        building: "",
        floor: "",
        apt: "",
        notes: "",
        phone: api.patientPhone || "",
        isDefault: true,
        createdAt: api.createdAt,
        updatedAt: api.createdAt,
      };
  const history = api.statusHistory && api.statusHistory.length > 0
    ? api.statusHistory.map((entry) => ({
        status: resolveOrderStatus(entry.status, requiresPrescription, rxUploaded),
        at: entry.at,
        note: entry.note || "",
        by: entry.by !== undefined && entry.by !== null ? String(entry.by) : "system",
      }))
    : [
        {
          status,
          at: api.createdAt,
          note: "تم إنشاء الطلب",
          by: "system",
        },
      ];

  const items = api.items.map((item) => mapOrderItem(item, api, requiresPrescription));

  return {
    id: String(api.id),
    orderNumber: `ORD-${api.id}`,
    patientId: String(api.patientId),
    pharmacyId: String(api.pharmacyId),
    items,
    itemSnapshots: items.map((item) => ({
      nameAr: item.medicine?.nameAr,
      name: item.medicine?.name,
      quantity: item.quantity,
    })),
    subtotal,
    discountTotal,
    deliveryFee,
    total,
    status,
    statusHistory: history,
    address,
    paymentMethod: api.paymentMethod || "cash",
    rxUploaded,
    rxImageUrl: api.rxImageUrl || undefined,
    requiresPrescription,
    prescriptionStatus: api.prescriptionStatus ?? null,
    prescriptionRejectionReason: api.prescriptionRejectionReason ?? null,
    rejectionReason: api.rejectionReason ?? null,
    discountCode: api.discountCode ?? null,
    notes: api.notes || "",
    patientEmail: api.patientEmail,
    createdAt: api.createdAt,
    updatedAt: api.updatedAt,
    pharmacy: {
      id: String(api.pharmacyId),
      name: api.pharmacyName || "الصيدلية",
      nameAr: api.pharmacyName || "الصيدلية",
      ownerName: "",
      ownerEmail: "",
      ownerPhone: "",
      licenseNumber: "",
      licenseExpiry: "",
      address: api.pharmacyAddress || "",
      area: "",
      city: "",
      lat: 0,
      lng: 0,
      phone: "",
      email: "",
      workingHours: "",
      deliveryFee,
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

function mapOrderItem(api: OrderItemResponse, order: OrderResponse, requiresPrescription: boolean) {
  const unitPrice = api.unitPrice ?? 0;
  return {
    id: `item-${order.id}-${api.medicineId}`,
    medicineId: String(api.medicineId),
    offerId: `pharm-offer-${order.pharmacyId}-${api.medicineId}`,
    quantity: api.quantity,
    unitPrice,
    discountPercentage: 0,
    discountFlat: 0,
    lineTotal: api.lineTotal ?? unitPrice * api.quantity,
    medicine: {
      id: String(api.medicineId),
      name: api.medicineNameEn,
      nameAr: api.medicineNameAr,
      activeIngredient: "",
      strength: "",
      form: "أقراص" as const,
      packSize: "",
      category: "other" as const,
      manufacturer: "",
      manufacturerAr: "",
      requiresPrescription,
      createdAt: order.createdAt,
      updatedAt: order.createdAt,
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
    role: api.role === "warehouse_manager" ? "warehouse" : api.role,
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
    updatedAt: api.createdAt,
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