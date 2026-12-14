# MARO - Integration Issues Report

This document records all issues encountered during the frontend-backend integration.

---

## 1. Request/Response Field Mapping Differences

### Issue: Snake_case vs camelCase
| Frontend Field | Backend Field | Resolution |
|---|---|---|
| `fullName` | `full_name` | Mapper converts |
| `nameAr` | `name_ar` | Mapper converts |
| `nameEn` | `name_en` | Mapper converts |
| `genericName` | `generic_name` | Mapper converts |
| `dosageForm` | `dosage_form` | Mapper converts |
| `referencePriceEgp` | `reference_price_egp` | Mapper converts |
| `catalogSource` | `catalog_source` | Mapper converts |
| `administrationRoute` | `administration_route` | Mapper converts |
| `drugClass` | `drug_class` | Mapper converts |
| `locationStatus` | `location_status` | Mapper converts |
| `sourceUrl` | `source_url` | Mapper converts |
| `isActive` | `is_active` | Mapper converts |
| `createdAt` | `created_at` | Mapper converts |
| `updatedAt` | `updated_at` | Mapper converts |
| `pharmacyId` | `pharmacy_id` | Mapper converts |
| `warehouseId` | `warehouse_id` | Mapper converts |
| `medicineId` | `medicine_id` | Mapper converts |
| `orderNumber` | N/A (computed) | Frontend generates |
| `patientId` | `patient_id` | Mapper converts |
| `totalEgp` | `total_egp` | Mapper converts |
| `checkedOutAt` | `checked_out_at` | Mapper converts |
| `completedAt` | `completed_at` | Mapper converts |
| `availableQuantity` | `quantity` (in inventory) | Mapper converts |
| `isDemo` | `is_demo` | Mapper converts |
| `stockDisclaimer` | N/A | Frontend adds |

### Issue: Nested Object Structure
| Frontend Expects | Backend Returns | Resolution |
|---|---|---|
| `medicine: { nameAr, nameEn, ... }` | Flat fields `name_ar`, `name_en` | Mapper creates nested object |
| `pharmacy: { name, address, ... }` | Flat fields in pharmacy object | Mapper creates nested object |
| `offers: [{ medicine, pharmacy, ... }]` | Separate arrays | Mapper joins by ID |
| `items: [{ medicine, offer, ... }]` | Separate arrays | Mapper joins by ID |

### Issue: Missing Fields in Backend
| Frontend Field | Backend Source | Resolution |
|---|---|---|
| `packSize` | Not in DB | Default empty string |
| `barcode` | `barcode` (nullable) | Pass through |
| `imageUrl` | Not in DB | Default undefined |
| `description` | Not in DB | Default undefined |
| `requiresPrescription` | Not in DB | Default false |
| `categoryLabel` | `drug_class` → mapped | Mapper computes |
| `manufacturerAr` | Same as manufacturer | Duplicate |
| `deliveryFee` | Not in DB | Default 0 |
| `etaMin` | Not in DB | Default [0,0] |
| `isOpen` | Not in DB | Default true |
| `rating` | Not in DB | Default 0 |
| `totalOrders` | Not in DB | Default 0 |
| `workingHours` | Not in DB | Default empty |

---

## 2. Authentication Issues

### Issue: Role Mapping
| Frontend Role | Backend Role | Notes |
|---|---|---|
| `patient` | `patient` | ✅ Match |
| `pharmacist` | `pharmacist` | ✅ Match |
| `warehouse` | `warehouse_manager` | ⚠️ Mapper converts |
| `admin` | `admin` | ✅ Match |

**Impact:** Frontend uses `warehouse` but backend expects `warehouse_manager`. Mapper handles this in `auth-service.ts`.

### Issue: Register Endpoint Restriction
- Backend `POST /api/auth/register` only allows `role: 'patient'`
- Frontend register forms for pharmacist/warehouse/admin will fail
- **Resolution:** Documented in MISSING_API_REPORT; admin must create these users via `/api/admin/users`

### Issue: No Logout Endpoint
- Backend uses stateless JWT (no server-side session)
- Frontend `logout()` only clears localStorage
- **Resolution:** Acceptable for JWT; documented

### Issue: No Password Reset/Email Verification
- Backend doesn't implement these
- Frontend forms exist but will error
- **Resolution:** Documented as missing APIs

---

## 3. CORS Issues

### Issue: CORS Configuration
**Backend Config** (`app.js`):
```javascript
const origins = (process.env.CORS_ORIGIN || 'http://localhost:3000,http://localhost:4200')
  .split(',').map(s => s.trim());
app.use(cors({ origin: (origin, cb) => !origin || origins.includes(origin) ? cb(null, true) : cb(null, false) }));
```

**Frontend Origin:** `http://localhost:3000`
**Status:** ✅ Configured correctly

### Issue: Credentials
- Backend uses `credentials: "include"` in fetch calls
- Cookies not used (JWT in header)
- **Status:** ✅ Works

---

## 4. Data Issues

### Issue: Empty Pharmacy Inventory
**Problem:** `/api/search/medicines` returns medicines but `pharmacies` array is empty
**Cause:** Database has 567 OSM pharmacies but `pharmacy_inventory` table is empty
**Impact:** Patient search shows medicines but no pharmacy availability
**Tested:** Confirmed via curl - returns `pharmacies: [], total: 0`
**Resolution:** Need to seed pharmacy inventory or add stock via pharmacist portal

### Issue: No Warehouse Inventory
**Problem:** Warehouse search returns no results
**Cause:** `warehouse_inventory` table empty
**Impact:** Pharmacist cannot compare warehouse prices
**Resolution:** Need to seed warehouse inventory

### Issue: Admin User Not Seeded
**Problem:** Default admin password in `.env` is placeholder
**Cause:** `SEED_ADMIN_PASSWORD=CHANGE_ME_TO_A_NEW_16_CHAR_MINIMUM_SECRET`
**Impact:** Cannot test admin portal without manual DB update
**Resolution:** Set proper password in `.env` and re-run `npm run db:seed`

### Issue: Medicine Data from External Source
**Observation:** Medicines loaded from Egyptian drug database (CC0)
- 18,000+ medicines in DB
- Fields: `catalog_source`, `catalog_source_id`, `reference_price_egp`
- No local pharmacy pricing
**Impact:** Reference prices only, not actual pharmacy prices
**Resolution:** Expected - pharmacies add their own pricing via inventory API

---

## 5. Integration Issues

### Issue: Patient Service Mix of Backend + LocalStorage
**Problem:** `patientService.ts` uses backend APIs for medicines/orders but LocalStorage for:
- Profile
- Addresses
- Favorites
- Search history
- Notifications
- Cart
**Reason:** No backend endpoints exist for these
**Status:** Documented in MISSING_API_REPORT.md

### Issue: Pharmacist Service HTTP Adapter Incomplete
**Problem:** `http-pharmacist-service.js` implements many methods but:
- Purchase orders: throws "not supported"
- Notifications: empty array
- Cart: uses LocalStorage
- Recent searches: LocalStorage
**Reason:** Backend endpoints don't exist
**Status:** Documented in MISSING_API_REPORT.md

### Issue: Warehouse Service HTTP Adapter Incomplete
**Problem:** Similar to pharmacist - many endpoints missing
**Status:** Documented in MISSING_API_REPORT.md

### Issue: Admin Service HTTP Adapter Partial
**Problem:** Some admin endpoints missing:
- Single user/pharmacy/warehouse detail (only list endpoints)
- Categories management
- Platform orders
- Notifications
- Activity log
- Settings
**Status:** Documented in MISSING_API_REPORT.md

---

## 6. Frontend Component Integration Status

### Fully Integrated (Backend APIs)
| Component | Page | Status |
|---|---|---|
| `MedicineSearchClient` | `/patient/medicines` | ✅ Uses `searchService` + `medicinesService` |
| `MedicinePharmaciesClient` | `/patient/medicines/[id]/pharmacies` | ✅ Uses `searchService` |
| `OrdersClient` | `/patient/orders` | ✅ Uses `ordersService` |
| `LoginForm` (patient) | `/auth/patient/login` | ✅ Uses `authService` |
| `RegisterForm` | `/auth/patient/register` | ✅ Uses `authService` |

### Partially Integrated (Mixed)
| Component | Page | Status |
|---|---|---|
| `PatientShell` | All patient pages | ✅ Auth via backend, counts via mock |
| `PatientGuard` | All patient pages | ✅ Auth via backend |
| `MedicineDetailsClient` | `/patient/medicines/[id]` | ⚠️ Uses mock for details/offers |
| `CheckoutClient` | `/patient/checkout` | ⚠️ Uses mock for cart/addresses, backend for order create |

### Not Integrated (Mock Only)
| Component | Page | Reason |
|---|---|---|
| `ProfileClient` | `/patient/profile` | No backend API |
| `AddressesClient` | `/patient/addresses` | No backend API |
| `SavedMedicinesClient` | `/patient/saved-medicines` | No backend API |
| `SearchHistoryClient` | `/patient/search-history` | No backend API |
| `NotificationsClient` | `/patient/notifications` | No backend API |
| `CartClient` | `/patient/cart` | No backend API |
| All Pharmacist components | `/pharmacist/*` | HTTP adapter incomplete |
| All Warehouse components | `/warehouse/*` | HTTP adapter incomplete |
| All Admin components | `/admin/*` | HTTP adapter incomplete |

---

## 7. Testing Gaps

### Not Tested
1. **Pharmacist login → inventory management flow** - Requires pharmacist user + pharmacy assignment
2. **Warehouse login → inventory management flow** - Requires warehouse user + assignment
3. **Admin login → user/pharmacy/warehouse management** - Requires admin user with proper password
4. **End-to-end patient order flow** - Requires pharmacy inventory
5. **Token refresh/expiry handling** - JWT expires in 12h
6. **401/403 error handling UI** - Redirect to login
7. **Network error handling UI** - Offline state
8. **Arabic RTL with real data** - Layout with long Arabic strings

### Test Environment Needed
- Seed pharmacy inventory for at least 1 pharmacy
- Seed warehouse inventory for at least 1 warehouse
- Create pharmacist user assigned to pharmacy
- Create warehouse user assigned to warehouse
- Set proper admin password

---

## 8. Resolved Issues

| Issue | Resolution |
|---|---|
| No API client layer | Created `src/lib/api/client.ts` with interceptors, error handling |
| No TypeScript types for backend | Created `src/types/api.ts` matching OpenAPI spec |
| No service layer | Created `src/lib/api/services/*.ts` for all endpoints |
| No field mapping | Created `src/lib/api/mappers.ts` |
| Mock auth only | Created `src/lib/auth/auth-service.ts` with JWT |
| Mock patient service only | Created `src/lib/services/patient.ts` with backend calls |
| No env config | Created `.env.example` and `.env.local` |
| No pharmacist HTTP adapter | Created `lib/pharmacist/services/http-pharmacist-service.js` |
| No warehouse HTTP adapter | Created `lib/warehouse/http-warehouse-service.js` |
| No admin HTTP adapter | Created `lib/admin/http-admin-service.js` |
| No service entry points | Updated pharmacist/warehouse/admin entry points |

---

*Report generated as part of MARO Phase 1 Integration*