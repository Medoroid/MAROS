/**
 * Future real-API adapter. It is NOT active by default and no fake endpoints
 * are created in this repository. When the Backend is ready, set
 * NEXT_PUBLIC_DATA_MODE=http and NEXT_PUBLIC_PHARMACIST_API_URL, then map the
 * paths below to the real contract (see reports/20). The UI needs no changes.
 */
const API_URL = process.env.NEXT_PUBLIC_PHARMACIST_API_URL ?? "";

async function request(path, options = {}) {
  if (!API_URL) throw new Error("NEXT_PUBLIC_PHARMACIST_API_URL غير مضبط — لا يوجد خادم فعلي بعد.");
  const response = await fetch(`${API_URL.replace(/\/$/, "")}${path}`, {
    credentials: "include",
    headers: { "Content-Type": "application/json", ...(options.headers ?? {}) },
    ...options,
  });
  if (!response.ok) throw new Error(`طلب API فشل (${response.status})`);
  return response.json();
}

const notMapped = (name) => () => {
  throw new Error(`HttpPharmacistService.${name} needs a real endpoint mapping in reports/20.`);
};

export class HttpPharmacistService {
  getSession() {
    return request("/pharmacist/session");
  }
  login(email, password) {
    return request("/pharmacist/auth/login", { method: "POST", body: JSON.stringify({ email, password }) });
  }
  logout() {
    return request("/pharmacist/auth/logout", { method: "POST" });
  }
  getDashboard() {
    return request("/pharmacist/dashboard");
  }
  getFilterOptions() {
    return request("/pharmacist/filters");
  }
  searchMedicines(filters) {
    const query = new URLSearchParams(
      Object.fromEntries(Object.entries(filters ?? {}).filter(([, v]) => v !== "" && v !== undefined)),
    ).toString();
    return request(`/pharmacist/medicines?${query}`);
  }
  getMedicineDetails(id) {
    return request(`/pharmacist/medicines/${encodeURIComponent(id)}`);
  }
  getWarehouseOffers(medicineId) {
    return request(`/pharmacist/medicines/${encodeURIComponent(medicineId)}/offers`);
  }
  getWarehouses(filters) {
    const query = new URLSearchParams(filters ?? {}).toString();
    return request(`/pharmacist/warehouses?${query}`);
  }
  getWarehouseDetails(id) {
    return request(`/pharmacist/warehouses/${encodeURIComponent(id)}`);
  }
  getOrders(filters) {
    const query = new URLSearchParams(filters ?? {}).toString();
    return request(`/pharmacist/orders?${query}`);
  }
  getOrderById(id) {
    return request(`/pharmacist/orders/${encodeURIComponent(id)}`);
  }
  getCart() {
    return notMapped("getCart")();
  }
  addToCart() {
    return notMapped("addToCart")();
  }
  updateCartItem() {
    return notMapped("updateCartItem")();
  }
  removeCartItem() {
    return notMapped("removeCartItem")();
  }
  clearCart() {
    return notMapped("clearCart")();
  }
  createPurchaseOrder(payload) {
    return request("/pharmacist/orders", { method: "POST", body: JSON.stringify(payload) });
  }
  updateOrderStatus(id, status) {
    return request(`/pharmacist/orders/${encodeURIComponent(id)}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    });
  }
  getProfile() {
    return request("/pharmacist/profile");
  }
  updateProfile(payload) {
    return request("/pharmacist/profile", { method: "PATCH", body: JSON.stringify(payload) });
  }
  getNotifications() {
    return request("/pharmacist/notifications");
  }
  markNotificationAsRead(id) {
    return request(`/pharmacist/notifications/${encodeURIComponent(id)}/read`, { method: "PATCH" });
  }
  markAllNotificationsAsRead() {
    return request("/pharmacist/notifications/read-all", { method: "PATCH" });
  }
  getRecentSearches() {
    return notMapped("getRecentSearches")();
  }
  addRecentSearch() {
    return notMapped("addRecentSearch")();
  }
}
