/**
 * 120 deterministic warehouse offers (3 per medicine × 40 medicines).
 * Every id references an existing medicine and warehouse; values are fictional.
 */
import { medicines } from "./medicines";
import { warehouses } from "./warehouses";

const BASE_TIME = Date.parse("2026-11-20T10:00:00Z");

export const offers = medicines.flatMap((m, mi) =>
  [0, 1, 2].map((j) => {
    const wi = (mi + j * 3) % warehouses.length;
    const warehouse = warehouses[wi];
    const base = 38 + ((mi * 17) % 185);
    const price = Math.max(12, base + (((wi * 7) % 21) - 10));
    const discounted = mi % 3 === 0;
    const originalPrice = discounted ? Math.round(price * 1.18) : undefined;
    const discountPercentage = discounted ? Math.round((1 - price / originalPrice) * 100) : undefined;

    let availableQuantity = (mi * 7 + wi * 11) % 160;
    if (mi % 13 === 0) availableQuantity = 0;
    else availableQuantity += 4;
    const availability =
      availableQuantity === 0 ? "out_of_stock" : availableQuantity < 20 ? "low_stock" : "in_stock";

    const updatedAt = new Date(BASE_TIME - (mi % 10) * 86400000 - wi * 3600000).toISOString();

    return {
      id: `${m.id}-${warehouse.id}`,
      medicineId: m.id,
      warehouseId: warehouse.id,
      price,
      originalPrice,
      availableQuantity,
      minimumOrderQuantity: [1, 5, 10][mi % 3],
      discountPercentage,
      availability,
      updatedAt,
    };
  }),
);

export function getOffer(id) {
  return offers.find((o) => o.id === id) ?? null;
}

export function offersForMedicine(medicineId) {
  return offers.filter((o) => o.medicineId === medicineId);
}

export function offersForWarehouse(warehouseId) {
  return offers.filter((o) => o.warehouseId === warehouseId);
}
