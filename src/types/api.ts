// MARO Platform - Backend API Types
// These types match the DawaLink Backend API responses exactly

// ============================================================================
// Base Types
// ============================================================================

export interface PaginatedResponse<T> {
  items: T[];
  page: number;
  limit: number;
  total: number;
  totalPages?: number;
}

export interface ApiErrorResponse {
  error: string;
  message: string;
  details?: Array<{ path: string; message: string }>;
}

// ============================================================================
// Authentication
// ============================================================================

export interface RegisterRequest {
  fullName: string;
  email: string;
  password: string;
  phone?: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface UserResponse {
  id: number;
  fullName: string;
  email: string;
  phone: string | null;
  role: 'patient' | 'pharmacist' | 'warehouse_manager' | 'admin';
}

export interface AuthResponse {
  user: UserResponse;
  token: string;
}

export interface MeResponse {
  user: UserResponse;
  pharmacies: Array<{ id: number; name: string }>;
  warehouses: Array<{ id: number; name: string }>;
}

// ============================================================================
// Medicines (Catalog)
// ============================================================================

export interface Medicine {
  id: number;
  name_ar: string;
  name_en: string;
  generic_name: string | null;
  strength: string | null;
  dosage_form: string | null;
  barcode: string | null;
  administration_route: string | null;
  manufacturer: string | null;
  drug_class: string | null;
  reference_price_egp: number | null;
  catalog_source: string | null;
  catalog_source_id: string | null;
  is_active: number;
  created_at: string;
  requires_prescription?: number;
  aliases?: string[];
  // Catalog search (/medicines?search=, /medicines/suggest, /search/medicines)
  // returns a camelCase subset of the same fields.
  drugClass?: string | null;
  referencePriceEgp?: number | null;
  requiresPrescription?: number | boolean;
  administrationRoute?: string | null;
  catalogSource?: string | null;
  catalogSourceId?: string | null;
  isActive?: number;
  createdAt?: string;
}

export interface MedicineSearchResponse {
  query: string;
  matchedMedicines: Medicine[];
  pharmacies: PharmacyWithMedicines[];
  total: number;
  unit: 'km';
  distanceMethod: 'straight-line';
  mapAttribution: string;
  stockDisclaimer: string;
}

export interface PharmacyWithMedicines {
  id: number;
  name: string;
  address: string;
  city: string;
  phone: string | null;
  latitude: number;
  longitude: number;
  locationStatus: string;
  source: string | null;
  sourceUrl: string | null;
  availableMedicines: AvailableMedicine[];
}

export interface AvailableMedicine {
  medicineId: number;
  nameAr: string;
  nameEn: string;
  genericName: string | null;
  strength: string | null;
  dosageForm: string | null;
  quantity: number;
  price: number | null;
  updatedAt: string;
  isDemo: boolean;
  stockStatus: 'PHARMACY_REPORTED' | 'SYNTHETIC_DEMO';
}

export interface MedicineSuggestion {
  query: string;
  items: Array<Medicine & { matchScore: number }>;
}

export interface MedicineAlternativesResponse {
  source: Medicine;
  items: Medicine[];
  notice: string;
}

// ============================================================================
// Pharmacies
// ============================================================================

export interface Pharmacy {
  id: number;
  name: string;
  address: string;
  city: string;
  phone: string | null;
  latitude: number;
  longitude: number;
  locationStatus: string;
  source: string | null;
  sourceUrl: string | null;
  is_active?: number;
  created_at?: string;
}

export interface PharmacyInventoryResponse {
  items: PharmacyInventoryItem[];
  stockDisclaimer: string;
}

export interface PharmacyInventoryItem {
  medicineId: number;
  nameAr: string;
  nameEn: string;
  genericName: string | null;
  strength: string | null;
  dosageForm: string | null;
  requiresPrescription?: number | boolean;
  quantity: number;
  price: number | null;
  updatedAt: string;
  isDemo: boolean;
}

// ============================================================================
// Warehouses
// ============================================================================

export interface Warehouse {
  id: number;
  name: string;
  nameAr?: string;
  address: string;
  city: string;
  phone: string | null;
  latitude: number;
  longitude: number;
  is_active?: number;
  created_at?: string;
}

export interface WarehouseSearchResponse {
  query: string;
  matchedMedicines: Medicine[];
  warehouses: WarehouseWithMedicines[];
  total: number;
  unit: 'km';
  distanceMethod: 'straight-line';
}

export interface WarehouseWithMedicines {
  id: number;
  name: string;
  address: string;
  city: string;
  phone: string | null;
  latitude: number;
  longitude: number;
  availableMedicines: WarehouseAvailableMedicine[];
}

export interface WarehouseAvailableMedicine {
  medicineId: number;
  nameAr: string;
  nameEn: string;
  quantity: number;
  price: number | null;
  updatedAt: string;
  isDemo: boolean;
}

export interface WarehouseInventoryResponse {
  items: WarehouseInventoryItem[];
}

export interface WarehouseInventoryItem {
  medicineId: number;
  nameAr: string;
  nameEn: string;
  genericName: string | null;
  strength: string | null;
  dosageForm: string | null;
  quantity: number;
  price: number | null;
  isDemo: boolean;
  updatedAt: string;
}

// ============================================================================
// Stock Management (Pharmacy & Warehouse)
// ============================================================================

export interface InventoryUpsertRequest {
  medicineId: number;
  quantity: number;
  price?: number | null;
}

export interface InventoryPatchRequest {
  quantity?: number;
  price?: number | null;
}

export interface InventoryItemResponse {
  medicineId: number;
  quantity: number;
  price: number | null;
  is_demo: number;
  updated_at: string;
}

export interface StockAuditEntry {
  id: number;
  medicineId: number;
  medicineName: string;
  oldQuantity: number | null;
  newQuantity: number;
  changedBy: number;
  changedByName: string;
  createdAt: string;
}

export interface LocationInfo {
  id: number;
  name: string;
  address: string;
  city: string;
  phone: string | null;
  latitude: number;
  longitude: number;
  locationStatus?: string;
  source?: string | null;
  sourceUrl?: string | null;
}

// ============================================================================
// Orders (Patient Orders)
// ============================================================================

export interface DeliveryAddressSnapshot {
  id?: number | string | null;
  label?: string | null;
  street: string;
  building?: string | null;
  floor?: string | null;
  apt?: string | null;
  notes?: string | null;
  phone?: string | null;
  lat?: number | null;
  lng?: number | null;
}

export type PaymentMethod = 'cash' | 'card_on_delivery';

export interface OrderCreateRequest {
  pharmacyId: number;
  items: Array<{
    medicineId: number;
    quantity: number;
  }>;
  addressId?: number;
  deliveryAddress?: DeliveryAddressSnapshot;
  paymentMethod?: PaymentMethod;
  notes?: string | null;
  deliveryFee?: number;
}

export interface OrderCheckoutRequest {
  addressId?: number;
  deliveryAddress?: DeliveryAddressSnapshot;
  paymentMethod?: PaymentMethod;
  notes?: string | null;
  deliveryFee?: number;
  discountCode?: string | null;
}

export interface OrderItemResponse {
  medicineId: number;
  medicineNameAr: string;
  medicineNameEn: string;
  quantity: number;
  unitPrice: number | null;
  lineTotal: number | null;
}

export interface OrderStatusHistoryEntry {
  status: string;
  at: string;
  note: string;
  by: number | string;
}

export interface OrderResponse {
  id: number;
  patientId: number;
  pharmacyId: number;
  status: 'draft' | 'placed' | 'preparing' | 'fulfilled' | 'cancelled' | 'rejected';
  totalEgp: number | null;
  createdAt: string;
  updatedAt: string;
  checkedOutAt: string | null;
  completedAt: string | null;
  pharmacyName: string;
  pharmacyAddress: string;
  patientName: string;
  patientPhone: string;
  requiresPrescription?: boolean;
  rxUploaded?: boolean;
  rxImageUrl?: string | null;
  addressId?: number | null;
  deliveryAddress?: DeliveryAddressSnapshot | null;
  paymentMethod?: PaymentMethod;
  deliveryFee?: number;
  notes?: string | null;
  prescriptionStatus?: 'pending' | 'approved' | 'rejected' | null;
  prescriptionRejectionReason?: string | null;
  rejectionReason?: string | null;
  discountCode?: string | null;
  discountEgp?: number;
  subtotal?: number | null;
  patientEmail?: string;
  statusHistory?: OrderStatusHistoryEntry[];
  items: OrderItemResponse[];
}

export interface PatientOrdersResponse {
  items: OrderResponse[];
  page?: number;
  limit?: number;
  total?: number;
  totalPages?: number;
}

export interface PharmacyOrderFilters {
  status?: 'placed' | 'preparing' | 'fulfilled' | 'cancelled' | 'rejected';
  limit?: number;
}

export interface PharmacyOrdersResponse {
  items: OrderResponse[];
}

// ============================================================================
// Admin
// ============================================================================

export interface AdminDashboardResponse {
  patients: number;
  pharmacists: number;
  warehouseManagers: number;
  activePharmacies: number;
  activeWarehouses: number;
  activeMedicines: number;
  pharmacyItemsInStock: number;
  syntheticPharmacyInventoryLines: number;
  warehouseItemsInStock: number;
  syntheticWarehouseInventoryLines: number;
  lowPharmacyStocks: Array<{
    pharmacyId: number;
    pharmacyName: string;
    medicineId: number;
    medicineName: string;
    quantity: number;
  }>;
}

export interface AdminUser {
  id: number;
  fullName: string;
  email: string;
  phone: string | null;
  role: 'patient' | 'pharmacist' | 'warehouse_manager' | 'admin';
  isActive: number;
  createdAt: string;
}

export interface AdminUsersResponse {
  items: AdminUser[];
}

export interface AdminCreateUserRequest {
  fullName: string;
  email: string;
  password: string;
  phone?: string;
  role: 'patient' | 'pharmacist' | 'warehouse_manager' | 'admin';
}

export interface AdminMedicine {
  id: number;
  name_ar: string;
  name_en: string;
  generic_name: string | null;
  strength: string | null;
  dosage_form: string | null;
  barcode: string | null;
  is_active: number;
  created_at: string;
  aliases?: string[];
}

export interface AdminMedicinesResponse {
  items: AdminMedicine[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface AdminMedicineCreateRequest {
  nameAr: string;
  nameEn: string;
  genericName?: string | null;
  strength?: string | null;
  dosageForm?: string | null;
  barcode?: string | null;
  aliases?: string[];
}

export interface AdminLocation {
  id: number;
  name: string;
  address: string;
  city: string;
  phone: string | null;
  latitude: number;
  longitude: number;
  is_active: number;
  created_at: string;
}

export interface AdminLocationCreateRequest {
  name: string;
  address: string;
  city: string;
  phone?: string | null;
  latitude: number;
  longitude: number;
}

export interface AdminLocationUpdateRequest {
  name?: string;
  address?: string;
  city?: string;
  phone?: string | null;
  latitude?: number;
  longitude?: number;
  isActive?: boolean;
}

export interface AdminStaffAssignment {
  userId: number;
}

export interface AdminStaffResponse {
  items: Array<{
    id: number;
    fullName: string;
    email: string;
    role: string;
    isActive: number;
  }>;
}

// ============================================================================
// Patient portal
// ============================================================================

export interface AddressResponse {
  id: number;
  label: string;
  street: string;
  building: string;
  floor: string;
  apt: string;
  notes: string;
  phone: string;
  lat: number | null;
  lng: number | null;
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AddressCreateRequest {
  label: string;
  street: string;
  building?: string;
  floor?: string;
  apt?: string;
  notes?: string;
  phone?: string;
  lat?: number;
  lng?: number;
  isDefault?: boolean;
}

export interface AddressesResponse {
  items: AddressResponse[];
}

export interface SavedMedicineResponse {
  medicineId: number;
  savedAt: string;
  notes: string;
  priceAlert: boolean;
  targetPrice: number | null;
  medicine: {
    id: number;
    nameAr: string;
    nameEn: string;
    genericName: string | null;
    strength: string | null;
    dosageForm: string | null;
    barcode: string | null;
    referencePriceEgp: number | null;
  };
}

export interface SavedMedicinesResponse {
  items: SavedMedicineResponse[];
}

export interface SavedMedicineCreateRequest {
  medicineId: number;
  notes?: string;
  priceAlert?: boolean;
  targetPrice?: number | null;
}

export interface NotificationResponse {
  id: number;
  type: string;
  title: string;
  body: string;
  read: boolean;
  data: Record<string, unknown> | null;
  createdAt: string;
}

export interface NotificationsResponse {
  items: NotificationResponse[];
  unread: number;
}

export interface PatientProfileResponse {
  id: number;
  fullName: string;
  email: string;
  phone: string | null;
  role: string;
}

// ----------------------------------------------------------------------------
// Cart (server-side, per patient)
// ----------------------------------------------------------------------------

export interface CartItemResponse {
  medicineId: number;
  pharmacyId: number;
  quantity: number;
  medicineNameAr: string;
  medicineNameEn: string;
  requiresPrescription?: boolean;
  medicineStrength?: string | null;
  medicineDosageForm?: string | null;
  medicineGenericName?: string | null;
  medicineManufacturer?: string | null;
  unitPrice: number | null;
  availableQuantity?: number | null;
  lineTotal: number | null;
  pharmacyName?: string | null;
  pharmacyAddress?: string | null;
  pharmacyCity?: string | null;
  pharmacyPhone?: string | null;
}

export interface CartResponse {
  pharmacyId: number | null;
  pharmacy?: {
    id: number;
    name: string;
    address: string;
    city: string;
    phone: string | null;
  } | null;
  items: CartItemResponse[];
  count: number;
  requiresPrescription?: boolean;
  subtotal: number;
  deliveryFee: number;
  total: number;
}

export interface CartAddRequest {
  pharmacyId: number;
  medicineId: number;
  quantity?: number;
}

export interface CartUpdateRequest {
  medicineId: number;
  quantity: number;
}

// ----------------------------------------------------------------------------
// Search history
// ----------------------------------------------------------------------------

export interface SearchHistoryResponseItem {
  id: number;
  query: string;
  medicineId: number | null;
  searchedAt: string;
  resultsCount: number;
  filters: Record<string, unknown> | null;
}

export interface SearchHistoryResponse {
  items: SearchHistoryResponseItem[];
}

export interface SearchHistoryCreateRequest {
  query: string;
  medicineId?: number | null;
  resultsCount?: number;
  filters?: Record<string, unknown> | null;
}

// ----------------------------------------------------------------------------
// Discount codes
// ----------------------------------------------------------------------------

export interface DiscountApplyRequest {
  code: string;
  subtotal?: number;
}

export interface DiscountApplyResponse {
  code: string;
  description: string | null;
  discountType: 'percent' | 'fixed';
  value: number;
  subtotal: number;
  discountAmount: number;
  message: string;
}

// ============================================================================
// Admin extras
// ============================================================================

export interface AdminSettingsResponse {
  settings: Record<string, unknown>;
}

export interface AdminCategory {
  id: number;
  name: string;
  nameEn: string | null;
  slug: string;
  isActive: boolean;
  createdAt: string;
}

export interface AdminCategoriesResponse {
  items: AdminCategory[];
}

export interface AdminActivityEntry {
  id: number;
  actorId: number | null;
  actorName: string | null;
  action: string;
  entityType: string;
  entityId: number | null;
  details: Record<string, unknown> | null;
  createdAt: string;
}

export interface AdminActivityResponse {
  items: AdminActivityEntry[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

// ============================================================================
// Health & System
// ============================================================================

export interface HealthResponse {
  status: 'ok';
  service: string;
}

export interface ApiInfoResponse {
  name: string;
  version: string;
  swagger: string;
  health: string;
}