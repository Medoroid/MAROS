/** Single entry point for the static demo dataset. UI code never imports here. */
export { categories, categoryLabel } from "./categories";
export { medicines, getMedicine, dosageForms } from "./medicines";
export { warehouses, getWarehouse } from "./warehouses";
export { offers, getOffer, offersForMedicine, offersForWarehouse } from "./offers";
export { orders } from "./orders";
export { pharmacy, DEMO_CREDENTIALS } from "./pharmacy";
export { notifications } from "./notifications";

import { categories } from "./categories";
import { medicines } from "./medicines";
import { warehouses } from "./warehouses";
import { offers } from "./offers";
import { orders } from "./orders";
import { validateDataset } from "../utils/validation";

export const dataset = { medicines, categories, warehouses, offers, orders };
export const datasetErrors = validateDataset(dataset);

if (datasetErrors.length > 0 && process.env.NODE_ENV !== "production") {
  console.warn("[MAROS pharmacist] demo dataset integrity issues:", datasetErrors);
}
