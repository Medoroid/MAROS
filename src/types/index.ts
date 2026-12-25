// MARO Platform - Shared TypeScript Types
// All domain entities, enums, and interfaces

// ============================================================================
// Base Types
// ============================================================================

export type Role = "patient" | "pharmacist" | "warehouse" | "admin";

export type DataMode = "mock" | "api";

export interface BaseEntity {
  id: string;
  createdAt: string;
  updatedAt: string;
}

export interface Paginated<T> {
  data: T[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

// ============================================================================
// User & Authentication
// ============================================================================

export interface UserSession {
  id: string;
  email: string;
  name: string;
  role: Role;
  phone?: string;
  avatar?: string;
  pharmacyId?: string;
  warehouseId?: string;
  permissions: string[];
}

export interface RegisterData {
  email: string;
  password: string;
  name: string;
  phone?: string;
  role: Role;
  // Role-specific
  pharmacyName?: string;
  pharmacyLicense?: string;
  pharmacyAddress?: string;
  warehouseName?: string;
  warehouseLicense?: string;
  warehouseAddress?: string;
}

// ============================================================================
// Medicine Catalog (Global)
// ============================================================================

export type DosageForm =
  | "أقراص"
  | "كبسولات"
  | "شراب"
  | "شراب معلق"
  | "بخاخ أنف"
  | "بخاخ استنشاق"
  | "قطرات عين"
  | "جل"
  | "كريم"
  | "مرهم"
  | "أقراص فوارة"
  | "أكياس فوارة"
  | "حقن"
  | "أقراص مهبلية"
  | "تحاميل";

export type MedicineCategory =
  | "pain"
  | "cold"
  | "stomach"
  | "heart"
  | "antibiotic"
  | "vitamins"
  | "mental"
  | "diabetes"
  | "dermatology"
  | "eye"
  | "respiratory"
  | "other";

export interface Medicine extends BaseEntity {
  name: string;           // Brand name (English)
  nameAr: string;         // Brand name (Arabic)
  activeIngredient: string; // Generic name
  strength: string;       // e.g., "500 mg", "10 mg/5ml"
  form: DosageForm;
  packSize: string;       // e.g., "علبة 30 قرص", "زجاجة 100 مل"
  category: MedicineCategory;
  manufacturer: string;   // Company name
  manufacturerAr: string;
  barcode?: string;
  imageUrl?: string;
  description?: string;
  descriptionAr?: string;
  requiresPrescription: boolean;
  // Reference price in EGP (when provided by the backend catalog)
  price?: number;
  referencePriceEgp?: number;
  // Computed
  categoryLabel?: string;
}

export interface MedicineSearchResult {
  medicine: Medicine;
  offers: MedicineOffer[];
  bestPrice: number;
  bestDiscount: number;
  maxQuantity: number;
  anyAvailable: boolean;
}

export interface MedicineFilters {
  q?: string;
  category?: MedicineCategory;
  form?: DosageForm;
  manufacturer?: string;
  strength?: string;
  priceMin?: number;
  priceMax?: number;
  availability?: "in_stock" | "low_stock" | "out_of_stock";
  requiresPrescription?: boolean;
  sort?: "price" | "discount" | "quantity" | "name" | "relevance";
  page?: number;
  limit?: number;
}

// ============================================================================
// Pharmacy
// ============================================================================

export interface Pharmacy extends BaseEntity {
  name: string;
  nameAr: string;
  ownerName: string;
  ownerEmail: string;
  ownerPhone: string;
  licenseNumber: string;
  licenseExpiry: string;
  address: string;
  area: string;
  city: string;
  lat: number;
  lng: number;
  phone: string;
  email: string;
  workingHours: string;
  deliveryFee: number;
  etaMin: [number, number];
  isOpen: boolean;
  isActive: boolean;
  status: "pending" | "active" | "suspended" | "rejected";
  rating: number;
  totalOrders: number;
  branches?: PharmacyBranch[];
}

export interface PharmacyBranch extends BaseEntity {
  pharmacyId: string;
  name: string;
  address: string;
  phone: string;
  managerName: string;
  isMain: boolean;
}

// ============================================================================
// Warehouse
// ============================================================================

export interface Warehouse extends BaseEntity {
  name: string;
  nameAr: string;
  ownerName: string;
  ownerEmail: string;
  ownerPhone: string;
  licenseNumber: string;
  licenseExpiry: string;
  address: string;
  area: string;
  city: string;
  lat: number;
  lng: number;
  phone: string;
  email: string;
  workingHours: string;
  contactPerson: string;
  isActive: boolean;
  status: "pending" | "active" | "suspended" | "rejected";
  rating: number;
  totalPharmacies: number;
  totalOrders: number;
  branches?: WarehouseBranch[];
}

export interface WarehouseBranch extends BaseEntity {
  warehouseId: string;
  name: string;
  address: string;
  phone: string;
  managerName: string;
  isMain: boolean;
}

// ============================================================================
// Offers & Pricing
// ============================================================================

export type Availability = "in_stock" | "low_stock" | "out_of_stock";

export interface MedicineOffer extends BaseEntity {
  medicineId: string;
  pharmacyId?: string;     // For pharmacy offers (patient-facing)
  warehouseId?: string;    // For warehouse offers (pharmacist-facing)
  price: number;           // Base price in EGP
  discountPercentage?: number; // 0-100
  discountFlat?: number;   // Fixed amount discount
  availability: Availability;
  availableQuantity: number;
  minOrderQuantity?: number;
  maxOrderQuantity?: number;
  validFrom?: string;
  validTo?: string;
  isActive: boolean;
  // Computed
  effectivePrice: number;
  medicine?: Medicine;
  pharmacy?: Pharmacy;
  warehouse?: Warehouse;
}

export interface PriceRecord extends BaseEntity {
  medicineId: string;
  warehouseId: string;
  costPrice: number;       // Purchase cost
  sellPrice: number;       // Selling price to pharmacies
  previousSellPrice?: number;
  margin: number;          // Percentage
  effectiveFrom: string;
  effectiveTo?: string;
  changedBy: string;
  changeReason?: string;
}

export interface BulkPricingTier {
  minQuantity: number;
  maxQuantity?: number;
  price: number;
  discountPercentage: number;
}

// ============================================================================
// Inventory
// ============================================================================

export interface InventoryItem extends BaseEntity {
  medicineId: string;
  pharmacyId?: string;
  warehouseId?: string;
  batchNumber: string;
  manufactureDate: string;
  expiryDate: string;
  quantity: number;           // Total received
  reservedQuantity: number;   // Allocated to orders
  availableQuantity: number;  // quantity - reservedQuantity
  damagedQuantity: number;
  minStockLevel: number;
  costPrice: number;
  sellPrice: number;
  location?: string;          // Shelf/zone
  // Computed
  isLowStock: boolean;
  isExpiringSoon: boolean;    // Within 30 days
  daysToExpiry: number;
  medicine?: Medicine;
}

export interface StockMovement extends BaseEntity {
  inventoryItemId: string;
  type: "in" | "out" | "adjustment" | "transfer" | "reservation" | "release" | "damage" | "return";
  quantity: number;
  previousQuantity: number;
  newQuantity: number;
  reason: string;
  referenceId?: string;       // Order ID, shipment ID, etc.
  referenceType?: "order" | "shipment" | "return" | "adjustment" | "transfer";
  performedBy: string;
}

export interface InventoryAdjustment {
  inventoryItemId: string;
  delta: number;              // Positive or negative
  reason: string;
  referenceId?: string;
  referenceType?: string;
}

// ============================================================================
// Orders
// ============================================================================

export type PatientOrderStatus =
  | "awaiting_rx"
  | "received"
  | "preparing"
  | "out"
  | "delivered"
  | "cancelled"
  | "rejected";

export type PurchaseOrderStatus =
  | "draft"
  | "submitted"
  | "under_review"
  | "accepted"
  | "rejected"
  | "preparing"
  | "ready_to_ship"
  | "shipped"
  | "delivered"
  | "cancelled";

export type OrderStatus = PatientOrderStatus | PurchaseOrderStatus;

export interface OrderStatusHistoryEntry {
  status: OrderStatus;
  at: string;
  note: string;
  by: string;
  demo?: boolean;
}

export interface OrderItem {
  id: string;
  medicineId: string;
  offerId?: string;
  quantity: number;
  unitPrice: number;
  discountPercentage?: number;
  discountFlat?: number;
  lineTotal: number;
  medicine?: Medicine;
  offer?: MedicineOffer;
}

export interface PatientOrder extends BaseEntity {
  orderNumber: string;
  patientId: string;
  pharmacyId: string;
  items: OrderItem[];
  subtotal: number;
  discountTotal: number;
  deliveryFee: number;
  total: number;
  status: PatientOrderStatus;
  statusHistory: OrderStatusHistoryEntry[];
  address: Address;
  paymentMethod: "cash" | "card_on_delivery";
  rxUploaded: boolean;
  rxImageUrl?: string;
  requiresPrescription?: boolean;
  prescriptionStatus?: "pending" | "approved" | "rejected" | null;
  prescriptionRejectionReason?: string | null;
  rejectionReason?: string | null;
  discountCode?: string | null;
  notes?: string;
  patientEmail?: string;
  pharmacy?: Pharmacy;
  itemSnapshots?: Array<{ nameAr?: string; name?: string; quantity?: number }>;
}

export interface PurchaseOrder extends BaseEntity {
  orderNumber: string;
  pharmacyId: string;
  warehouseId: string;
  items: OrderItem[];
  subtotal: number;
  discountTotal: number;
  total: number;
  status: PurchaseOrderStatus;
  statusHistory: OrderStatusHistoryEntry[];
  notes?: string;
  warehouse?: Warehouse;
  pharmacy?: Pharmacy;
  shipments?: Shipment[];
}

export interface OrderFilters {
  q?: string;
  status?: OrderStatus;
  pharmacyId?: string;
  warehouseId?: string;
  patientId?: string;
  dateFrom?: string;
  dateTo?: string;
  minAmount?: number;
  maxAmount?: number;
  page?: number;
  limit?: number;
  sort?: "createdAt" | "total" | "status";
  order?: "asc" | "desc";
}

// ============================================================================
// Shipments
// ============================================================================

export type ShipmentStatus =
  | "preparing"
  | "ready"
  | "shipped"
  | "delivered"
  | "delayed"
  | "cancelled"
  | "returned";

export interface Shipment extends BaseEntity {
  shipmentNumber: string;
  orderId: string;
  pharmacyId: string;
  warehouseId: string;
  items: ShipmentItem[];
  status: ShipmentStatus;
  statusHistory: OrderStatusHistoryEntry[];
  carrier?: string;
  trackingNumber?: string;
  shippedAt?: string;
  estimatedDelivery?: string;
  deliveredAt?: string;
  notes?: string;
  order?: PurchaseOrder;
}

export interface ShipmentItem {
  id: string;
  medicineId: string;
  quantity: number;
  batchNumber?: string;
  expiryDate?: string;
}

export interface ShipmentFilters {
  q?: string;
  status?: ShipmentStatus;
  pharmacyId?: string;
  warehouseId?: string;
  orderId?: string;
  dateFrom?: string;
  dateTo?: string;
  page?: number;
  limit?: number;
}

// ============================================================================
// Returns
// ============================================================================

export type ReturnStatus =
  | "requested"
  | "under_review"
  | "approved"
  | "rejected"
  | "received"
  | "inspected"
  | "restocked"
  | "damaged";

export type ReturnReason =
  | "expired"
  | "damaged"
  | "wrong_item"
  | "excess_stock"
  | "pharmacy_closed"
  | "patient_return"
  | "quality_issue"
  | "other";

export interface ReturnRequest extends BaseEntity {
  returnNumber: string;
  originalOrderId: string;
  pharmacyId: string;
  warehouseId: string;
  items: ReturnItem[];
  reason: ReturnReason;
  reasonDetails?: string;
  status: ReturnStatus;
  statusHistory: OrderStatusHistoryEntry[];
  requestedBy: string;
  reviewedBy?: string;
  reviewedAt?: string;
  inspectionResult?: "pass" | "fail" | "partial";
  inspectionNotes?: string;
  inspectedBy?: string;
  inspectedAt?: string;
  warehouse?: Warehouse;
  pharmacy?: Pharmacy;
}

export interface ReturnItem {
  id: string;
  medicineId: string;
  originalQuantity: number;
  returnQuantity: number;
  unitPrice: number;
  lineTotal: number;
  batchNumber?: string;
  expiryDate?: string;
  medicine?: Medicine;
}

export interface ReturnFilters {
  q?: string;
  status?: ReturnStatus;
  pharmacyId?: string;
  warehouseId?: string;
  orderId?: string;
  reason?: ReturnReason;
  dateFrom?: string;
  dateTo?: string;
  page?: number;
  limit?: number;
}

// ============================================================================
// Notifications
// ============================================================================

export type NotificationType =
  | "patient_order_new"
  | "order_accepted"
  | "order_rejected"
  | "order_shipped"
  | "order_delivered"
  | "purchase_order_new"
  | "po_accepted"
  | "po_rejected"
  | "shipment_created"
  | "shipment_delivered"
  | "return_requested"
  | "return_approved"
  | "return_received"
  | "low_stock"
  | "expiry_warning"
  | "price_update"
  | "offer_active"
  | "system";

export interface Notification extends BaseEntity {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  read: boolean;
  entityId?: string;        // Order ID, shipment ID, etc.
  entityType?: "order" | "shipment" | "return" | "offer" | "medicine";
  actionUrl?: string;
  metadata?: Record<string, unknown>;
}

// ============================================================================
// Address
// ============================================================================

export interface Address extends BaseEntity {
  label: string;           // "المنزل", "العمل"
  street: string;
  building: string;
  floor: string;
  apt: string;
  notes: string;
  phone: string;
  isDefault: boolean;
  lat?: number;
  lng?: number;
}

// ============================================================================
// Reports & Analytics
// ============================================================================

export type ReportType =
  | "inventory_value"
  | "low_stock"
  | "expiring_soon"
  | "purchase_trends"
  | "supplier_performance"
  | "sales"
  | "inventory_turnover"
  | "profitability"
  | "returns"
  | "user_growth"
  | "pharmacy_onboarding"
  | "warehouse_coverage"
  | "order_volume"
  | "medicine_gaps"
  | "revenue";

export interface ReportParams {
  dateFrom?: string;
  dateTo?: string;
  pharmacyId?: string;
  warehouseId?: string;
  category?: MedicineCategory;
  groupBy?: "day" | "week" | "month" | "year";
  limit?: number;
}

export interface ReportData {
  type: ReportType;
  generatedAt: string;
  params: ReportParams;
  summary: Record<string, number | string>;
  rows: Record<string, unknown>[];
  charts?: ChartData[];
}

export interface ChartData {
  type: "line" | "bar" | "pie" | "area";
  title: string;
  labels: string[];
  datasets: {
    label: string;
    data: number[];
    backgroundColor?: string | string[];
    borderColor?: string;
  }[];
}

// ============================================================================
// Activity Logs (Audit)
// ============================================================================

export interface ActivityLog extends BaseEntity {
  userId: string;
  userName: string;
  userRole: Role;
  action: string;           // "create", "update", "delete", "approve", "reject", "status_change"
  entityType: string;       // "medicine", "order", "user", "pharmacy", "warehouse", "offer"
  entityId: string;
  entityName?: string;
  oldValues?: Record<string, unknown>;
  newValues?: Record<string, unknown>;
  ipAddress?: string;
  userAgent?: string;
  metadata?: Record<string, unknown>;
}

export interface LogFilters {
  userId?: string;
  action?: string;
  entityType?: string;
  entityId?: string;
  dateFrom?: string;
  dateTo?: string;
  page?: number;
  limit?: number;
}

// ============================================================================
// Settings
// ============================================================================

export interface PlatformSettings {
  platformName: string;
  platformNameAr: string;
  logoUrl: string;
  contactEmail: string;
  contactPhone: string;
  address: string;
  defaultLanguage: "ar" | "en";
  supportedLanguages: ("ar" | "en")[];
  currency: "EGP";
  timezone: string;
  maintenanceMode: boolean;
  features: {
    patientPortal: boolean;
    pharmacistPortal: boolean;
    warehousePortal: boolean;
    adminPortal: boolean;
    deliveryTracking: boolean;
    prescriptionUpload: boolean;
    priceComparison: boolean;
    offers: boolean;
    returns: boolean;
    reports: boolean;
  };
  notifications: {
    emailEnabled: boolean;
    smsEnabled: boolean;
    pushEnabled: boolean;
    templates: Record<string, string>;
  };
}

// ============================================================================
// Cart
// ============================================================================

export interface CartItem {
  offerId: string;
  quantity: number;
  lineTotal?: number;
  offer?: MedicineOffer;
}

export interface Cart {
  warehouseId?: string | null;
  pharmacyId?: string | null;
  pharmacy?: { id: string; name: string; address?: string; city?: string; phone?: string | null } | null;
  items: CartItem[];
  subtotal: number;
  deliveryFee?: number;
  discountTotal?: number;
  total: number;
  count: number;
  requiresPrescription?: boolean;
}

// ============================================================================
// Saved Medicines (Patient)
// ============================================================================

export interface SavedMedicine {
  medicineId: string;
  savedAt: string;
  notes?: string;
  priceAlert?: boolean;
  targetPrice?: number;
  medicine?: Medicine;
}

// ============================================================================
// Search History (Patient)
// ============================================================================

export interface SearchHistoryItem {
  id?: string;
  medicineId?: string | null;
  query: string;
  searchedAt: string;
  resultsCount: number;
  filters?: MedicineFilters | Record<string, unknown>;
}

// ============================================================================
// Supplier Relationship (Pharmacist)
// ============================================================================

export interface Supplier {
  warehouse: Warehouse;
  relationshipStatus: "active" | "inactive" | "preferred" | "blocked";
  totalOrders: number;
  totalSpent: number;
  lastOrderAt?: string;
  avgDeliveryDays: number;
  rating: number;
  notes?: string;
}

// ============================================================================
// Customer (Warehouse)
// ============================================================================

export interface PharmacyCustomer {
  pharmacy: Pharmacy;
  segment: "gold" | "silver" | "bronze" | "new";
  totalOrders: number;
  totalSpent: number;
  lastOrderAt?: string;
  creditLimit: number;
  currentBalance: number;
  paymentTerms: number;     // Days
  preferredCategories: MedicineCategory[];
  notes?: string;
}

// ============================================================================
// Batch (Warehouse)
// ============================================================================

export interface Batch extends BaseEntity {
  medicineId: string;
  warehouseId: string;
  batchNumber: string;
  manufactureDate: string;
  expiryDate: string;
  receivedQuantity: number;
  availableQuantity: number;
  costPrice: number;
  supplierId?: string;
  supplierName?: string;
  location?: string;
  qualityStatus: "pending" | "approved" | "rejected" | "quarantine";
  qualityNotes?: string;
  qualityCheckedBy?: string;
  qualityCheckedAt?: string;
}

// ============================================================================
// Offer (Warehouse)
// ============================================================================

export interface WarehouseOffer extends BaseEntity {
  medicineId: string;
  warehouseId: string;
  name: string;
  nameAr: string;
  description?: string;
  descriptionAr?: string;
  discountPercentage: number;
  discountFlat?: number;
  minQuantity: number;
  maxQuantity?: number;
  validFrom: string;
  validTo: string;
  isActive: boolean;
  applicablePharmacies?: string[];  // Empty = all
  applicableSegments?: ("gold" | "silver" | "bronze" | "new")[];
  usageCount: number;
  maxUsage?: number;
  medicine?: Medicine;
}

// ============================================================================
// API Response Wrappers
// ============================================================================

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: Array<{ field: string; message: string }>;
  };
  meta?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface ApiError {
  code: string;
  message: string;
  details?: Array<{ field: string; message: string }>;
}

// ============================================================================
// Service Interfaces (for backend integration)
// ============================================================================

export interface ServiceResponse<T> {
  data: T;
  error?: Error;
}