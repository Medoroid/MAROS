// MARO Platform - Service Interfaces
// These define the contracts that both mock and HTTP implementations must follow

import type {
  UserSession,
  RegisterData,
  Medicine,
  MedicineSearchResult,
  MedicineFilters,
  Pharmacy,
  Warehouse,
  WarehouseBranch,
  OrderStatus,
  MedicineOffer,
  PriceRecord,
  InventoryItem,
  StockMovement,
  InventoryAdjustment,
  PatientOrder,
  PurchaseOrder,
  OrderFilters,
  Shipment,
  ShipmentFilters,
  ReturnRequest,
  ReturnFilters,
  Notification,
  Address,
  ReportType,
  ReportParams,
  ReportData,
  ActivityLog,
  LogFilters,
  PlatformSettings,
  Cart,
  CartItem,
  SavedMedicine,
  SearchHistoryItem,
  Supplier,
  PharmacyCustomer,
  Batch,
  WarehouseOffer,
  Paginated,
  ApiResponse,
} from "../../types";

// ============================================================================
// Auth Service
// ============================================================================

export interface AuthService {
  login(role: "patient" | "pharmacist" | "warehouse" | "admin", email: string, password: string): Promise<UserSession>;
  logout(): Promise<void>;
  getCurrentUser(): Promise<UserSession | null>;
  register(role: "patient" | "pharmacist" | "warehouse" | "admin", data: RegisterData): Promise<UserSession>;
  resetPassword(email: string): Promise<void>;
  updatePassword(oldPassword: string, newPassword: string): Promise<void>;
}

// ============================================================================
// Patient Service
// ============================================================================

export interface PatientService {
  // Medicines
  searchMedicines(filters: MedicineFilters): Promise<Paginated<MedicineSearchResult>>;
  getMedicineDetails(id: string): Promise<Medicine | null>;
  getMedicineOffers(medicineId: string): Promise<MedicineOffer[]>;

  // Pharmacies
  getAvailablePharmacies(medicineId: string): Promise<MedicineOffer[]>;
  getPharmacyDetails(id: string): Promise<Pharmacy | null>;
  searchPharmacies(query: string, filters?: { area?: string; isOpen?: boolean }): Promise<Pharmacy[]>;

  // Profile
  getProfile(): Promise<UserSession>;
  updateProfile(data: Partial<UserSession>): Promise<UserSession>;
  getAddresses(): Promise<Address[]>;
  saveAddress(address: Omit<Address, "id">): Promise<Address>;
  updateAddress(id: string, address: Partial<Address>): Promise<Address>;
  deleteAddress(id: string): Promise<void>;
  setDefaultAddress(id: string): Promise<void>;

  // Saved Medicines
  getSavedMedicines(): Promise<SavedMedicine[]>;
  saveMedicine(medicineId: string, notes?: string, priceAlert?: boolean, targetPrice?: number): Promise<SavedMedicine>;
  unsaveMedicine(medicineId: string): Promise<void>;
  updateSavedMedicine(medicineId: string, data: Partial<SavedMedicine>): Promise<SavedMedicine>;

  // Search History
  getSearchHistory(): Promise<SearchHistoryItem[]>;
  addSearchHistory(query: string, filters?: MedicineFilters, resultsCount?: number): Promise<void>;
  clearSearchHistory(): Promise<void>;

  // Notifications
  getNotifications(): Promise<Notification[]>;
  markNotificationRead(id: string): Promise<void>;
  markAllNotificationsRead(): Promise<void>;

  // Cart
  getCart(): Promise<Cart>;
  addToCart(offerId: string, quantity?: number): Promise<Cart>;
  updateCartItem(offerId: string, quantity: number): Promise<Cart>;
  removeCartItem(offerId: string): Promise<Cart>;
  clearCart(): Promise<Cart>;

  // Orders
  getOrders(filters?: OrderFilters): Promise<Paginated<PatientOrder>>;
  getOrderDetails(id: string): Promise<PatientOrder | null>;
  createOrder(data: { items: CartItem[]; addressId: string; paymentMethod: "cash" | "card_on_delivery"; rxImageUrl?: string; notes?: string }): Promise<PatientOrder>;
  uploadPrescription(orderId: string, imageUrl: string): Promise<PatientOrder>;
  cancelOrder(id: string): Promise<PatientOrder>;
}

// ============================================================================
// Pharmacist Service
// ============================================================================

export interface PharmacistService {
  // Dashboard
  getDashboard(): Promise<{
    metrics: {
      totalOrders: number;
      pendingOrders: number;
      acceptedOrders: number;
      rejectedOrders: number;
      totalMedicines: number;
      lowStockCount: number;
      expiringSoonCount: number;
      totalSuppliers: number;
    };
    recentOrders: PurchaseOrder[];
    recentSearches: string[];
    recommendedOffers: MedicineOffer[];
    awaitingOrders: PurchaseOrder[];
    notifications: Notification[];
  }>;

  // Inventory Management
  getInventory(filters?: { category?: string; search?: string; stockStatus?: "all" | "in_stock" | "low_stock" | "out_of_stock" | "expiring"; page?: number; limit?: number }): Promise<Paginated<InventoryItem>>;
  getInventoryItem(id: string): Promise<InventoryItem | null>;
  createInventoryItem(data: Omit<InventoryItem, "id" | "createdAt" | "updatedAt" | "availableQuantity" | "isLowStock" | "isExpiringSoon" | "daysToExpiry">): Promise<InventoryItem>;
  updateInventoryItem(id: string, data: Partial<InventoryItem>): Promise<InventoryItem>;
  deleteInventoryItem(id: string): Promise<void>;
  adjustStock(adjustment: InventoryAdjustment): Promise<InventoryItem>;
  getStockMovements(filters?: { inventoryItemId?: string; type?: StockMovement["type"]; dateFrom?: string; dateTo?: string; page?: number; limit?: number }): Promise<Paginated<StockMovement>>;

  // Marketplace (Warehouse Search)
  searchWarehouseMedicines(filters: MedicineFilters): Promise<Paginated<MedicineSearchResult>>;
  compareWarehouses(medicineId: string): Promise<{
    medicine: Medicine;
    offers: MedicineOffer[];
    bestPrice: number;
    bestWarehouse: Warehouse | null;
  }>;
  getWarehouses(filters?: { search?: string; area?: string; isActive?: boolean }): Promise<Warehouse[]>;
  getWarehouseDetails(id: string): Promise<{ warehouse: Warehouse; offers: MedicineOffer[] } | null>;

  // Cart & Purchase Orders
  getCart(): Promise<Cart>;
  addToCart(offerId: string, quantity?: number): Promise<Cart>;
  updateCartItem(offerId: string, quantity: number): Promise<Cart>;
  removeCartItem(offerId: string): Promise<Cart>;
  clearCart(): Promise<Cart>;
  createPurchaseOrder(data: { items: CartItem[]; notes?: string }): Promise<PurchaseOrder>;
  getPurchaseOrders(filters?: OrderFilters): Promise<Paginated<PurchaseOrder>>;
  getPurchaseOrderDetails(id: string): Promise<PurchaseOrder | null>;
  cancelPurchaseOrder(id: string): Promise<PurchaseOrder>;

  // Shipments
  getShipments(filters?: ShipmentFilters): Promise<Paginated<Shipment>>;
  getShipmentDetails(id: string): Promise<Shipment | null>;
  confirmShipmentReceipt(id: string): Promise<Shipment>;
  reportShipmentIssue(id: string, issue: string): Promise<Shipment>;

  // Returns
  createReturn(data: { originalOrderId: string; items: Array<{ medicineId: string; quantity: number; reason: string }>; reasonDetails?: string }): Promise<ReturnRequest>;
  getReturns(filters?: ReturnFilters): Promise<Paginated<ReturnRequest>>;
  getReturnDetails(id: string): Promise<ReturnRequest | null>;

  // Suppliers
  getSuppliers(): Promise<Supplier[]>;
  getSupplierDetails(warehouseId: string): Promise<Supplier | null>;
  updateSupplierRelationship(warehouseId: string, data: Partial<Supplier>): Promise<Supplier>;

  // Offers
  getOffers(filters?: { warehouseId?: string; medicineId?: string; status?: "active" | "expired" | "all" }): Promise<MedicineOffer[]>;

  // Reports
  getReports(type: ReportType, params: ReportParams): Promise<ReportData>;

  // Profile
  getProfile(): Promise<Pharmacist>;
  updateProfile(data: Partial<Pharmacist>): Promise<Pharmacist>;

  // Notifications
  getNotifications(): Promise<Notification[]>;
  markNotificationRead(id: string): Promise<void>;
  markAllNotificationsRead(): Promise<void>;

  // Demo
  resetDemo(): Promise<void>;
}

export interface Pharmacist extends UserSession {
  pharmacy: Pharmacy;
}

// ============================================================================
// Warehouse Service
// ============================================================================

export interface WarehouseService {
  // Dashboard
  getDashboard(): Promise<{
    metrics: {
      totalMedicines: number;
      totalInventoryValue: number;
      lowStockCount: number;
      expiringSoonCount: number;
      totalPharmacies: number;
      pendingOrders: number;
      preparingOrders: number;
      shippedOrders: number;
      activeOffers: number;
      totalSales: number;
    };
    recentOrders: PurchaseOrder[];
    recentActivity: ActivityLog[];
    alerts: { type: "low_stock" | "expiring" | "pending_order"; count: number; message: string }[];
    chartData: { label: string; value: number }[];
  }>;

  // Medicine Catalog
  getCatalog(filters?: { search?: string; category?: string; page?: number; limit?: number }): Promise<Paginated<Medicine>>;
  getCatalogItem(id: string): Promise<Medicine | null>;
  createCatalogItem(data: Omit<Medicine, "id" | "createdAt" | "updatedAt" | "categoryLabel">): Promise<Medicine>;
  updateCatalogItem(id: string, data: Partial<Medicine>): Promise<Medicine>;
  deleteCatalogItem(id: string): Promise<void>;
  getCategories(): Promise<{ id: string; label: string }[]>;

  // Inventory
  getInventory(filters?: { search?: string; stockStatus?: "all" | "in_stock" | "low_stock" | "out_of_stock" | "expiring" | "damaged"; page?: number; limit?: number }): Promise<Paginated<InventoryItem>>;
  getInventoryItem(id: string): Promise<InventoryItem | null>;
  adjustInventory(adjustment: InventoryAdjustment): Promise<InventoryItem>;
  recordStockMovement(movement: Omit<StockMovement, "id" | "createdAt">): Promise<StockMovement>;
  getStockMovements(filters?: { inventoryItemId?: string; type?: StockMovement["type"]; dateFrom?: string; dateTo?: string; page?: number; limit?: number }): Promise<Paginated<StockMovement>>;
  getBatches(filters?: { medicineId?: string; expiringSoon?: boolean }): Promise<Batch[]>;

  // Pricing
  getPricing(filters?: { medicineId?: string; page?: number; limit?: number }): Promise<Paginated<PriceRecord>>;
  updatePricing(id: string, data: { sellPrice?: number; costPrice?: number; changeReason: string }): Promise<PriceRecord>;
  getPriceHistory(medicineId: string): Promise<PriceRecord[]>;

  // Offers
  getOffers(filters?: { status?: "active" | "scheduled" | "expired" | "all"; medicineId?: string; page?: number; limit?: number }): Promise<Paginated<WarehouseOffer>>;
  getOffer(id: string): Promise<WarehouseOffer | null>;
  createOffer(data: Omit<WarehouseOffer, "id" | "createdAt" | "updatedAt" | "usageCount">): Promise<WarehouseOffer>;
  updateOffer(id: string, data: Partial<WarehouseOffer>): Promise<WarehouseOffer>;
  deactivateOffer(id: string): Promise<void>;

  // Orders (Incoming from Pharmacies)
  getIncomingOrders(filters?: OrderFilters): Promise<Paginated<PurchaseOrder>>;
  getOrderDetails(id: string): Promise<PurchaseOrder | null>;
  updateOrderStatus(id: string, status: PurchaseOrder["status"], note?: string): Promise<PurchaseOrder>;
  prepareOrder(id: string, items: Array<{ itemId: string; batchNumber: string; quantity: number }>): Promise<PurchaseOrder>;

  // Shipments
  createShipment(data: { orderId: string; carrier?: string; trackingNumber?: string; estimatedDelivery: string; items: Array<{ medicineId: string; quantity: number; batchNumber: string }> }): Promise<Shipment>;
  getShipments(filters?: ShipmentFilters): Promise<Paginated<Shipment>>;
  getShipmentDetails(id: string): Promise<Shipment | null>;
  updateShipmentStatus(id: string, status: Shipment["status"]): Promise<Shipment>;

  // Returns
  getReturns(filters?: ReturnFilters): Promise<Paginated<ReturnRequest>>;
  getReturnDetails(id: string): Promise<ReturnRequest | null>;
  reviewReturn(id: string, decision: "approve" | "reject", note?: string): Promise<ReturnRequest>;
  receiveReturn(id: string, inspectionResult: "pass" | "fail" | "partial", notes?: string, items?: Array<{ itemId: string; acceptedQuantity: number; rejectedQuantity: number }>): Promise<ReturnRequest>;

  // Customers (Pharmacies)
  getCustomers(filters?: { search?: string; segment?: string; status?: string; page?: number; limit?: number }): Promise<Paginated<PharmacyCustomer>>;
  getCustomerDetails(id: string): Promise<PharmacyCustomer | null>;
  updateCustomer(id: string, data: Partial<PharmacyCustomer>): Promise<PharmacyCustomer>;

  // Reports
  getReports(type: ReportType, params: ReportParams): Promise<ReportData>;

  // Profile
  getProfile(): Promise<WarehouseProfile>;
  updateProfile(data: Partial<WarehouseProfile>): Promise<WarehouseProfile>;

  // Settings
  getSettings(): Promise<WarehouseSettings>;
  updateSettings(data: Partial<WarehouseSettings>): Promise<WarehouseSettings>;

  // Demo
  resetDemo(): Promise<void>;
}

export interface WarehouseProfile extends UserSession {
  warehouse: Warehouse;
}

export interface WarehouseSettings {
  notifications: {
    email: boolean;
    sms: boolean;
    newOrder: boolean;
    orderStatus: boolean;
    lowStock: boolean;
    expiry: boolean;
    returns: boolean;
  };
  branches: WarehouseBranch[];
  users: Array<{ id: string; name: string; email: string; role: "manager" | "staff"; active: boolean }>;
}

// ============================================================================
// Admin Service
// ============================================================================

export interface AdminService {
  // Dashboard
  getDashboard(): Promise<{
    metrics: {
      totalUsers: number;
      totalPatients: number;
      totalPharmacies: number;
      totalWarehouses: number;
      pendingApprovals: number;
      activePharmacies: number;
      activeWarehouses: number;
      totalOrders: number;
      completedOrders: number;
      cancelledOrders: number;
      platformRevenue: number;
    };
    userGrowth: { period: string; patients: number; pharmacies: number; warehouses: number }[];
    orderVolume: { period: string; patientOrders: number; purchaseOrders: number }[];
    recentActivity: ActivityLog[];
  }>;

  // User Management
  getUsers(filters?: { role?: "patient" | "pharmacist" | "warehouse" | "admin"; status?: "active" | "suspended" | "pending"; search?: string; page?: number; limit?: number }): Promise<Paginated<UserSession>>;
  getUserDetails(id: string): Promise<UserSession | null>;
  updateUser(id: string, data: Partial<UserSession>): Promise<UserSession>;
  suspendUser(id: string): Promise<void>;
  activateUser(id: string): Promise<void>;
  deleteUser(id: string): Promise<void>;

  // Pharmacy Management
  getPharmacies(filters?: { status?: "pending" | "active" | "suspended" | "rejected"; search?: string; city?: string; page?: number; limit?: number }): Promise<Paginated<Pharmacy>>;
  getPharmacyDetails(id: string): Promise<Pharmacy | null>;
  approvePharmacy(id: string): Promise<void>;
  rejectPharmacy(id: string, reason: string): Promise<void>;
  suspendPharmacy(id: string): Promise<void>;
  activatePharmacy(id: string): Promise<void>;
  getPharmacyDocuments(id: string): Promise<Array<{ type: string; url: string; status: "pending" | "approved" | "rejected" }>>;

  // Warehouse Management
  getWarehouses(filters?: { status?: "pending" | "active" | "suspended" | "rejected"; search?: string; city?: string; page?: number; limit?: number }): Promise<Paginated<Warehouse>>;
  getWarehouseDetails(id: string): Promise<Warehouse | null>;
  approveWarehouse(id: string): Promise<void>;
  rejectWarehouse(id: string, reason: string): Promise<void>;
  suspendWarehouse(id: string): Promise<void>;
  activateWarehouse(id: string): Promise<void>;
  getWarehouseDocuments(id: string): Promise<Array<{ type: string; url: string; status: "pending" | "approved" | "rejected" }>>;

  // Medicine Catalog
  getMedicines(filters?: { search?: string; category?: string; manufacturer?: string; page?: number; limit?: number }): Promise<Paginated<Medicine>>;
  createMedicine(data: Omit<Medicine, "id" | "createdAt" | "updatedAt" | "categoryLabel">): Promise<Medicine>;
  updateMedicine(id: string, data: Partial<Medicine>): Promise<Medicine>;
  deleteMedicine(id: string): Promise<void>;
  findDuplicateMedicines(): Promise<Array<{ primary: Medicine; duplicates: Medicine[] }>>;
  mergeMedicines(primaryId: string, duplicateIds: string[]): Promise<void>;
  getCategories(): Promise<{ id: string; label: string }[]>;
  getManufacturers(): Promise<string[]>;

  // Platform Orders
  getPlatformOrders(filters?: OrderFilters): Promise<Paginated<PatientOrder | PurchaseOrder>>;
  getOrderDetails(id: string): Promise<PatientOrder | PurchaseOrder | null>;

  // Platform Offers
  getPlatformOffers(filters?: { status?: "active" | "expired" | "violation"; warehouseId?: string; page?: number; limit?: number }): Promise<Paginated<MedicineOffer | WarehouseOffer>>;
  deactivateOffer(id: string, offerType: "pharmacy" | "warehouse"): Promise<void>;

  // Analytics
  getAnalytics(type: "users" | "pharmacies" | "warehouses" | "orders" | "medicines" | "revenue", params: ReportParams): Promise<ReportData>;

  // Activity Logs
  getActivityLogs(filters?: LogFilters): Promise<Paginated<ActivityLog>>;

  // Settings
  getSettings(): Promise<PlatformSettings>;
  updateSettings(data: Partial<PlatformSettings>): Promise<PlatformSettings>;

  // Demo
  resetDemo(): Promise<void>;
}

// ============================================================================
// Medicine Service (Shared)
// ============================================================================

export interface MedicineService {
  search(filters: MedicineFilters): Promise<Paginated<MedicineSearchResult>>;
  getById(id: string): Promise<Medicine | null>;
  getOffers(medicineId: string, source: "pharmacy" | "warehouse", entityId?: string): Promise<MedicineOffer[]>;
  getCategories(): Promise<{ id: string; label: string }[]>;
  getManufacturers(): Promise<string[]>;
  getForms(): Promise<string[]>;
}

// ============================================================================
// Order Service (Shared)
// ============================================================================

export interface OrderService {
  getPatientOrders(filters: OrderFilters): Promise<Paginated<PatientOrder>>;
  getPurchaseOrders(filters: OrderFilters): Promise<Paginated<PurchaseOrder>>;
  getOrderById(id: string): Promise<PatientOrder | PurchaseOrder | null>;
  updateOrderStatus(id: string, status: OrderStatus, note?: string): Promise<PatientOrder | PurchaseOrder>;
  getOrderStatusHistory(id: string): Promise<{ status: string; at: string; note: string; by: string }[]>;
}

// ============================================================================
// Inventory Service (Shared)
// ============================================================================

export interface InventoryService {
  getPharmacyInventory(pharmacyId: string, filters?: any): Promise<Paginated<InventoryItem>>;
  getWarehouseInventory(warehouseId: string, filters?: any): Promise<Paginated<InventoryItem>>;
  adjustStock(adjustment: InventoryAdjustment): Promise<InventoryItem>;
  getStockMovements(filters: any): Promise<Paginated<StockMovement>>;
  getBatches(warehouseId: string, filters?: any): Promise<Batch[]>;
}

// ============================================================================
// Shipment Service (Shared)
// ============================================================================

export interface ShipmentService {
  getShipments(filters: ShipmentFilters): Promise<Paginated<Shipment>>;
  getShipmentById(id: string): Promise<Shipment | null>;
  createShipment(data: any): Promise<Shipment>;
  updateShipmentStatus(id: string, status: Shipment["status"]): Promise<Shipment>;
  confirmDelivery(id: string): Promise<Shipment>;
}

// ============================================================================
// Return Service (Shared)
// ============================================================================

export interface ReturnService {
  getReturns(filters: ReturnFilters): Promise<Paginated<ReturnRequest>>;
  getReturnById(id: string): Promise<ReturnRequest | null>;
  createReturn(data: any): Promise<ReturnRequest>;
  reviewReturn(id: string, decision: "approve" | "reject", note?: string): Promise<ReturnRequest>;
  receiveReturn(id: string, result: any): Promise<ReturnRequest>;
}