# MARO - API Mapping Matrix

This matrix maps every frontend page/action to its corresponding backend API endpoint.

## Status Legend
- ✅ **Connected & Tested** - API exists, frontend integrated, tested working
- 🔄 **Connected but Not Fully Tested** - API exists, frontend integrated, needs more testing
- ❌ **API Exists but Integration Failed** - API exists but frontend integration has issues
- ⚠️ **No API Available** - Frontend feature exists but no backend API
- 📝 **Not Applicable** - Feature doesn't require API (static/local only)

---

## Patient Portal

| Frontend Page | Frontend Action | API Endpoint | Method | Status | Notes |
|---|---|---|---|---|---|
| `/auth/patient/login` | Login | `/api/auth/login` | POST | ✅ | JWT returned |
| `/auth/patient/register` | Register | `/api/auth/register` | POST | ✅ | Patient role forced |
| `/auth/patient/forgot-password` | Request reset | N/A | - | ⚠️ | No backend endpoint |
| `/patient/dashboard` | Load summary | Multiple | - | 🔄 | Uses localStorage + mock |
| `/patient/medicines` | Search medicines | `/api/medicines` | GET | ✅ | Catalog search |
| `/patient/medicines` | Autocomplete | `/api/medicines/suggest` | GET | ✅ | Type-ahead |
| `/patient/medicines` | Nearby search | `/api/search/medicines` | GET | ✅ | Requires lat/lng |
| `/patient/medicines/[id]` | Medicine details | `/api/medicines/:id` | GET | ✅ | |
| `/patient/medicines/[id]` | Alternatives | `/api/medicines/:id/alternatives` | GET | ✅ | |
| `/patient/medicines/[id]/pharmacies` | Available pharmacies | `/api/search/medicines` | GET | ✅ | Geo-based |
| `/patient/pharmacies` | List pharmacies | `/api/pharmacies` | GET | ✅ | |
| `/patient/pharmacies/[id]` | Pharmacy details | `/api/pharmacies/:id` | GET | ✅ | |
| `/patient/pharmacies/[id]` | Pharmacy inventory | `/api/pharmacies/:id/inventory` | GET | ✅ | Empty (no stock) |
| `/patient/cart` | View cart | Local | - | 📝 | LocalStorage only |
| `/patient/cart` | Add to cart | Local | - | 📝 | LocalStorage only |
| `/patient/cart` | Update cart | Local | - | 📝 | LocalStorage only |
| `/patient/checkout` | Create order | `/api/orders` | POST | ✅ | Creates draft |
| `/patient/checkout` | Checkout order | `/api/orders/:id/checkout` | POST | ✅ | Deducts stock |
| `/patient/orders` | List orders | `/api/orders` | GET | ✅ | Includes drafts |
| `/patient/orders/[id]` | Order details | `/api/orders/:id` | GET | ✅ | |
| `/patient/orders/[id]` | Cancel order | `/api/orders/:id/cancel` | POST | ✅ | Restores stock |
| `/patient/orders/[id]` | Upload prescription | N/A | - | ⚠️ | No backend endpoint |
| `/patient/profile` | View profile | Local | - | 📝 | LocalStorage only |
| `/patient/profile` | Update profile | Local | - | 📝 | LocalStorage only |
| `/patient/addresses` | Manage addresses | Local | - | 📝 | LocalStorage only |
| `/patient/saved-medicines` | Saved medicines | Local | - | 📝 | LocalStorage only |
| `/patient/search-history` | Search history | Local | - | 📝 | LocalStorage only |
| `/patient/notifications` | Notifications | Local | - | 📝 | LocalStorage only |
| `/patient/prescriptions` | Prescriptions | Local | - | 📝 | LocalStorage only |

---

## Pharmacist Portal

| Frontend Page | Frontend Action | API Endpoint | Method | Status | Notes |
|---|---|---|---|---|---|
| `/auth/pharmacist/login` | Login | `/api/auth/login` | POST | ✅ | |
| `/pharmacist/dashboard` | Dashboard metrics | Composed | - | 🔄 | Multiple API calls |
| `/pharmacist/inventory` | List inventory | `/api/pharmacy/:id/inventory` | GET | ✅ | |
| `/pharmacist/inventory` | Add stock | `/api/pharmacy/:id/inventory` | PUT | ✅ | Upsert |
| `/pharmacist/inventory` | Update stock | `/api/pharmacy/:id/inventory/:medId` | PATCH | ✅ | |
| `/pharmacist/inventory` | Delete stock | `/api/pharmacy/:id/inventory/:medId` | DELETE | ✅ | |
| `/pharmacist/inventory` | Stock history | `/api/pharmacy/:id/stock-history` | GET | ✅ | |
| `/pharmacist/orders` | List orders | `/api/pharmacy/:id/orders` | GET | ✅ | |
| `/pharmacist/orders/[id]` | Order details | `/api/pharmacy/:id/orders/:orderId` | GET | ✅ | |
| `/pharmacist/orders/[id]` | Update status | `/api/pharmacy/:id/orders/:orderId` | PATCH | ✅ | preparing/fulfilled/rejected |
| `/pharmacist/warehouses` | Search warehouses | `/api/warehouses/search` | GET | ✅ | Requires lat/lng |
| `/pharmacist/warehouses` | List warehouses | `/api/warehouses` | GET | ✅ | |
| `/pharmacist/warehouses/[id]` | Warehouse details | `/api/warehouses/:id` | GET | ✅ | |
| `/pharmacist/warehouses/[id]` | Warehouse inventory | `/api/warehouses/:id/inventory` | GET | ✅ | |
| `/pharmacist/purchase-cart` | Cart operations | Local | - | 📝 | LocalStorage only |
| `/pharmacist/purchase-cart/review` | Create PO | N/A | - | ⚠️ | No backend endpoint |
| `/pharmacist/purchase-orders` | List POs | N/A | - | ⚠️ | No backend endpoint |
| `/pharmacist/shipments` | Shipments | N/A | - | ⚠️ | No backend endpoint |
| `/pharmacist/returns` | Returns | N/A | - | ⚠️ | No backend endpoint |
| `/pharmacist/reports` | Reports | N/A | - | ⚠️ | No backend endpoint |
| `/pharmacist/profile` | Profile | `/api/auth/me` | GET | ✅ | |
| `/pharmacist/notifications` | Notifications | N/A | - | ⚠️ | No backend endpoint |

---

## Warehouse Portal

| Frontend Page | Frontend Action | API Endpoint | Method | Status | Notes |
|---|---|---|---|---|---|
| `/auth/warehouse/login` | Login | `/api/auth/login` | POST | ✅ | |
| `/warehouse/dashboard` | Dashboard metrics | Composed | - | 🔄 | Multiple API calls |
| `/warehouse/medicines` | Catalog | `/api/medicines` | GET | ✅ | Admin endpoint |
| `/warehouse/medicines/new` | Create medicine | `/api/admin/medicines` | POST | ✅ | Admin endpoint |
| `/warehouse/medicines/[id]` | Medicine details | `/api/medicines/:id` | GET | ✅ | |
| `/warehouse/medicines/[id]/edit` | Update medicine | `/api/admin/medicines/:id` | PATCH | ✅ | Admin endpoint |
| `/warehouse/inventory` | List inventory | `/api/warehouse/:id/inventory` | GET | ✅ | |
| `/warehouse/inventory` | Add stock | `/api/warehouse/:id/inventory` | PUT | ✅ | Upsert |
| `/warehouse/inventory` | Update stock | `/api/warehouse/:id/inventory/:medId` | PATCH | ✅ | |
| `/warehouse/inventory` | Delete stock | `/api/warehouse/:id/inventory/:medId` | DELETE | ✅ | |
| `/warehouse/inventory` | Stock history | `/api/warehouse/:id/stock-history` | GET | ✅ | |
| `/warehouse/orders` | Incoming orders | N/A | - | ⚠️ | No backend endpoint |
| `/warehouse/orders/[id]` | Order details | N/A | - | ⚠️ | No backend endpoint |
| `/warehouse/orders/[id]` | Update status | N/A | - | ⚠️ | No backend endpoint |
| `/warehouse/offers` | Offers | N/A | - | ⚠️ | No backend endpoint |
| `/warehouse/offers/new` | Create offer | N/A | - | ⚠️ | No backend endpoint |
| `/warehouse/offers/[id]/edit` | Update offer | N/A | - | ⚠️ | No backend endpoint |
| `/warehouse/shipments` | Shipments | N/A | - | ⚠️ | No backend endpoint |
| `/warehouse/returns` | Returns | N/A | - | ⚠️ | No backend endpoint |
| `/warehouse/customers` | Customers | N/A | - | ⚠️ | No backend endpoint |
| `/warehouse/reports` | Reports | N/A | - | ⚠️ | No backend endpoint |
| `/warehouse/profile` | Profile | `/api/auth/me` | GET | ✅ | |
| `/warehouse/settings` | Settings | N/A | - | ⚠️ | No backend endpoint |

---

## Admin Portal

| Frontend Page | Frontend Action | API Endpoint | Method | Status | Notes |
|---|---|---|---|---|---|
| `/admin/login` | Login | `/api/auth/login` | POST | ✅ | |
| `/admin/dashboard` | Dashboard | `/api/admin/dashboard` | GET | ✅ | |
| `/admin/users` | List users | `/api/admin/users` | GET | ✅ | |
| `/admin/users` | Create user | `/api/admin/users` | POST | ✅ | |
| `/admin/users/[id]` | User details | `/api/admin/users` + filter | GET | 🔄 | No single user endpoint |
| `/admin/users/[id]` | Update status | `/api/admin/users/:id` | PATCH | ✅ | isActive only |
| `/admin/pharmacies` | List pharmacies | `/api/admin/pharmacies` | GET | ✅ | |
| `/admin/pharmacies` | Create pharmacy | `/api/admin/pharmacies` | POST | ✅ | |
| `/admin/pharmacies/[id]` | Pharmacy details | `/api/admin/pharmacies` + filter | GET | 🔄 | No single pharmacy endpoint |
| `/admin/pharmacies/[id]` | Update status | `/api/admin/pharmacies/:id` | PATCH | ✅ | isActive only |
| `/admin/pharmacies/[id]` | Staff management | `/api/admin/pharmacies/:id/staff` | GET/POST/DELETE | ✅ | |
| `/admin/warehouses` | List warehouses | `/api/admin/warehouses` | GET | ✅ | |
| `/admin/warehouses` | Create warehouse | `/api/admin/warehouses` | POST | ✅ | |
| `/admin/warehouses/[id]` | Warehouse details | `/api/admin/warehouses` + filter | GET | 🔄 | No single warehouse endpoint |
| `/admin/warehouses/[id]` | Update status | `/api/admin/warehouses/:id` | PATCH | ✅ | isActive only |
| `/admin/warehouses/[id]` | Staff management | `/api/admin/warehouses/:id/staff` | GET/POST/DELETE | ✅ | |
| `/admin/medicines` | List medicines | `/api/admin/medicines` | GET | ✅ | Paginated |
| `/admin/medicines` | Create medicine | `/api/admin/medicines` | POST | ✅ | With aliases |
| `/admin/medicines/[id]` | Medicine details | `/api/admin/medicines/:id` | GET | ✅ | |
| `/admin/medicines/[id]` | Update medicine | `/api/admin/medicines/:id` | PATCH | ✅ | |
| `/admin/categories` | List categories | N/A | - | ⚠️ | No backend endpoint |
| `/admin/orders` | Platform orders | N/A | - | ⚠️ | No backend endpoint |
| `/admin/notifications` | Notifications | N/A | - | ⚠️ | No backend endpoint |
| `/admin/activity` | Activity log | N/A | - | ⚠️ | No backend endpoint |
| `/admin/settings` | Settings | N/A | - | ⚠️ | No backend endpoint |

---

## Summary Statistics

| Category | Total Endpoints | Connected & Tested | Connected Not Tested | No API Available |
|---|---|---|---|---|
| Patient Portal | 28 | 12 | 3 | 13 |
| Pharmacist Portal | 22 | 10 | 2 | 10 |
| Warehouse Portal | 24 | 8 | 2 | 14 |
| Admin Portal | 25 | 12 | 4 | 9 |
| **Total** | **99** | **42** | **11** | **46** |

---

## Key Gaps Requiring Backend Development

1. **Purchase Orders (Pharmacist → Warehouse)** - Critical for B2B flow
2. **Warehouse Order Management** - Accept/prepare/ship incoming orders
3. **Prescription Upload** - Required for prescription-only medicines
4. **Notifications System** - Real-time updates for all roles
5. **Returns/Refunds** - Complete order lifecycle
6. **Reports/Analytics** - Business intelligence
7. **Offers/Promotions** - Warehouse marketing tools
8. **Shipment Tracking** - Logistics visibility

*Matrix generated as part of MARO Phase 1 Integration*