/**
 * Admin service entry point. Screens import only this module.
 * Set NEXT_PUBLIC_DATA_MODE=http to activate the real API adapter.
 */
import { MockAdminService } from "./service";
import { HttpAdminService } from "./http-admin-service";

const DATA_MODE = process.env.NEXT_PUBLIC_DATA_MODE === "http" ? "http" : "mock";

let instance = null;

export function getAdminService() {
  if (!instance) {
    instance = DATA_MODE === "http" ? new HttpAdminService() : new MockAdminService();
  }
  return instance;
}