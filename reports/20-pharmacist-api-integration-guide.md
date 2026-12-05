# MAROS — Pharmacist API Integration Guide (Report 20)

**Date:** 2026-12-04
**Purpose:** Replace the mock provider with a real backend **without rewriting page components**.

---

## 1. Abstraction in place

UI components import only:

```js
import { getPharmacistService } from "@/lib/pharmacist/services/pharmacist-service";
```

`DATA_MODE` (`lib/pharmacist/types.js`, from `NEXT_PUBLIC_DATA_MODE`) selects:
- `mock` (default) → `MockPharmacistService`
- `http` → `HttpPharmacistService`

The mock implementation owns `localStorage` through `lib/pharmacist/repositories/pharmacist-repository.js`. UI code never imports datasets or storage directly.

---

## 2. Service interface (exact methods)

```js
getSession(): Promise<Session|null>
login(email, password): Promise<Session>
logout(): Promise<void>
getDashboard(): Promise<DashboardData>
getFilterOptions(): Promise<{ categories, dosageForms, warehouses }>
searchMedicines(filters): Promise<MedicineWithOffers[]>
getMedicineDetails(id): Promise<{medicine, offers}|null>
getWarehouseOffers(medicineId): Promise<WarehouseOffer[]>
getWarehouses(filters?): Promise<Warehouse[]>
getWarehouseDetails(id): Promise<{warehouse, offers, medicineCount}|null>
getOrders(filters?): Promise<PurchaseOrder[]>
getOrderById(id): Promise<PurchaseOrder|null>
getCart(): Promise<{warehouseId, rows, lines, subtotal, discountTotal, total}>
addToCart(offerId, quantity): Promise<Cart>
updateCartItem(offerId, quantity): Promise<Cart>
removeCartItem(offerId): Promise<Cart>
clearCart(): Promise<Cart>
createPurchaseOrder(payload): Promise<PurchaseOrder>
updateOrderStatus(id, status): Promise<PurchaseOrder>
getProfile(): Promise<PharmacyProfile>
updateProfile(payload): Promise<PharmacyProfile>
getNotifications(): Promise<PharmacistNotification[]>
markNotificationAsRead(id): Promise<void>
markAllNotificationsAsRead(): Promise<void>
getRecentSearches(): Promise<string[]>
addRecentSearch(query): Promise<string[]>
```

`getMedicineDetails`, `getOrders` and `getOrderById` enrich rows with `warehouse` / `medicine` objects so screens never look up mock data. Preserve that shape in the HTTP adapter.

---

## 3. Data models (from `lib/pharmacist/types.js`)

- `Medicine {id,name,nameAr,activeIngredient,strength,form,packSize,category,requiresPrescription}`
- `Warehouse {id,name,nameAr,address,area,phone,email,isActive,workingHours,contactPerson}`
- `WarehouseOffer {id,medicineId,warehouseId,price,originalPrice?,availableQuantity,minimumOrderQuantity,discountPercentage?,availability,updatedAt}`
- `PurchaseOrder {id,orderNumber,pharmacyId,warehouseId,items[],subtotal,discountTotal,total,status,notes?,createdAt,updatedAt,statusHistory[]}`
- `PurchaseOrderItem {offerId,medicineId,quantity,unitPrice,discount,lineTotal}`
- `PharmacyProfile {id,name,pharmacistName,phone,email,address,licenseNumber,workingHours}`
- `PharmacistNotification {id,type,title,body,orderId?,createdAt,read}`

Statuses: `pending | under_review | accepted | rejected | preparing | ready | completed | cancelled`. Allowed transitions are defined in `lib/pharmacist/utils/order-status.js` (`ALLOWED_TRANSITIONS`); the backend must enforce the same rules.

---

## 4. Suggested HTTP operations

| Method | Path | Payload / result |
|---|---|---|
| GET | `/pharmacist/session` | `Session|null` |
| POST | `/pharmacist/auth/login` | `{email,password}` → `Session` |
| POST | `/pharmacist/auth/logout` | — |
| GET | `/pharmacist/dashboard` | `DashboardData` |
| GET | `/pharmacist/filters` | filter options |
| GET | `/pharmacist/medicines?q=&category=&form=&warehouseId=&priceMin=&priceMax=&availability=&requiresPrescription=&sort=` | `MedicineWithOffers[]` |
| GET | `/pharmacist/medicines/:id` | details + offers |
| GET | `/pharmacist/medicines/:id/offers` | offers |
| GET | `/pharmacist/warehouses?q=&area=&isActive=` | warehouses |
| GET | `/pharmacist/warehouses/:id` | details + offers |
| GET | `/pharmacist/orders?q=&warehouseId=&status=` | orders |
| GET | `/pharmacist/orders/:id` | order |
| POST | `/pharmacist/orders` | `{items:[{offerId,quantity}],notes}` → created order |
| PATCH | `/pharmacist/orders/:id/status` | `{status}` → updated order |
| GET/PATCH | `/pharmacist/profile` | profile |
| GET | `/pharmacist/notifications` | notifications |
| PATCH | `/pharmacist/notifications/:id/read` | — |
| PATCH | `/pharmacist/notifications/read-all` | — |
| PUT/DELETE | `/pharmacist/cart` | cart operations (server-side cart recommended) |
| GET/POST | `/pharmacist/recent-searches` | recent search terms |

Current cart and recent-search methods in `HttpPharmacistService` throw explicit "needs mapping" errors — that is intentional; no fake endpoints were created.

---

## 5. Example payloads / response

**Create order (request)**
```json
{
  "items": [{ "offerId": "m2-w1", "quantity": 5 }],
  "notes": "يرجى مراجعة الكمية"
}
```

**Create order (response)** — must include `orderNumber`, `status: "pending"`, full `items[]` with `unitPrice`, `discount`, `lineTotal`, computed `subtotal / discountTotal / total`, `createdAt / updatedAt` and a `statusHistory` entry. The success screen reads `id` and `orderNumber`.

**Dashboard** — must return `metrics` with `totalOrders, pendingOrders, acceptedOrders, rejectedOrders, warehouseMedicines, warehouses`, plus `recentOrders`, `recentSearches`, `recommendedOffers`, `awaitingOrders`, `notifications`.

---

## 6. Error handling

- Services throw `Error(message)`; screens display `error.message` in Arabic via `PhEmpty` or toasts. Keep that contract.
- Use non-2xx status → `throw new Error(...)` in `request()`; map 401/403 to the unauthorized state via the provider session.
- Validate stock and minimum order quantity on the server as well (`validateCartItem` is frontend-only).
- Never trust client-supplied `unitPrice`, `discount` or totals: recompute from the offer snapshot on the server.

---

## 7. Authentication integration points

1. Replace demo credentials in `lib/pharmacist/types.js` with a real auth call.
2. Use an httpOnly cookie session; read it server-side. The current guard in `app/pharmacist/(dashboard)/layout.jsx` is a client-side demo guard — replace with a server layout guard using `cookies()` and `redirect('/pharmacist/login')` (Cache Components requires this to sit behind a Suspense boundary; see `node_modules/next/dist/docs/01-app/02-guides/authentication-with-cache-components.md`).
3. Keep `login()` in `PharmacistProvider` as the single mutation point; the login screen and shell need no changes.
4. Remove the demo tag from `components/pharmacist/pharmacist-shell.jsx` only after real data is connected.

---

## 8. Environment variables

```txt
NEXT_PUBLIC_DATA_MODE=mock        # mock | http
NEXT_PUBLIC_PHARMACIST_API_URL=   # required when mode=http
```
`NEXT_PUBLIC_*` is inlined into the client bundle (per Next 16 env docs); never put secrets here. A future server-only API base URL belongs in a non-public variable read by route handlers.

---

## 9. Exact files to modify for real API

1. `lib/pharmacist/types.js` — set `DATA_MODE`, remove demo credentials.
2. `lib/pharmacist/services/http-pharmacist-service.js` — map remaining cart / recent-search methods and error mapping.
3. `lib/pharmacist/services/pharmacist-service.js` — no change needed unless additional providers are added.
4. `app/pharmacist/(dashboard)/layout.jsx` — server-side session guard.
5. `components/pharmacist/pharmacist-provider.jsx` — real session refresh, optional server-driven cart.
6. `components/pharmacist/pharmacist-shell.jsx` — remove demo indicator and demo-only copy.
7. `components/pharmacist/auth-screen.jsx` — remove one-click demo fill and demo credential panel.
8. `reports/19`/`21` — update status after integration.

Page components under `components/pharmacist/*-screen.jsx` and all route wrappers under `app/pharmacist/**` need **no changes**.
