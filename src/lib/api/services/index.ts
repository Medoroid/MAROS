// MARO Platform - API Services Barrel Export
// Re-exports all service modules

export { authService } from "./auth";
export { medicinesService } from "./medicines";
export { searchService } from "./search";
export { ordersService } from "./orders";
export { warehousesService } from "./warehouses";
export { stockService } from "./stock";
export { adminService } from "./admin";
export { patientService } from "./patient";

// Re-export client utilities
export {
  api,
  auth,
  isApiError,
  getErrorMessage,
  getErrorCode,
  getErrorStatus,
  fetchAuthenticatedBlob,
} from "@/lib/api/client";
export type { ApiError } from "@/lib/api/client";