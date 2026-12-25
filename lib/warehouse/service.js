/**
 * Warehouse service entry point. Screens import only this module, never
 * localStorage or mock datasets. A future HTTP adapter can replace the mock
 * class without touching pages.
 */
import { MockWarehouseService } from "./mock-warehouse-service";
import { HttpWarehouseService } from "./http-warehouse-service";
import { getDataMode } from "@/lib/auth/data-mode";

const DATA_MODE = getDataMode();

let instance = null;

export function getWarehouseService() {
  if (!instance) {
    instance = DATA_MODE === "http" ? new HttpWarehouseService() : new MockWarehouseService();
  }
  return instance;
}
