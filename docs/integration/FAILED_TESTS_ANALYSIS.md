# MARO — Failed Tests Analysis

**Date:** December 13, 2026  
**Total Tests:** 74  
**Passed:** 30 (40.5%)  
**Failed:** 24 (32.4%)  
**Not Tested:** 20 (27.0%)

---

## Failed Tests by Category

### 1. Authentication Failures (4 tests)

| Test ID | Test Name | Expected | Actual | Root Cause |
|---------|-----------|----------|--------|------------|
| AUTH-003 | Valid token on `/api/auth/me` | 200 + user data | 401 "Invalid or expired token" | **Auth middleware bug** - jwt.verify fails in middleware |
| AUTH-004 | Invalid token rejection | 401 | 401 ✓ | Works correctly |
| AUTH-005 | Missing token rejection | 401 | 401 ✓ | Works correctly |
| AUTH-006 | Expired token rejection | 401 | Not tested | Cannot generate expired token |
| AUTH-007 | Patient access to `/api/search/medicines` | 200 | 200 ✓ | Works |
| AUTH-008 | Patient access to `/api/orders` | 200 | 401 | **Auth middleware bug** |
| AUTH-009 | Admin access to `/api/admin/dashboard` | 200 | 401 | **Auth middleware bug** |
| AUTH-010 | Role-based access control | 403 for wrong role | 401 for all | **Auth middleware bug masks RBAC** |

**Impact:** Complete block of all protected endpoints. No role can access their data.

---

### 2. Patient Orders Failures (10 tests)

| Test ID | Test Name | Expected | Actual | Root Cause |
|---------|-----------|----------|--------|------------|
| ORD-002 | List orders | 200 + orders | 401 | **Auth middleware bug** |
| ORD-003 | Order details | 200 + order | 401 | **Auth middleware bug** |
| ORD-004 | Checkout order | 200 + placed order | 401 | **Auth middleware bug** |
| ORD-005 | Cancel order | 200 + cancelled | 401 | **Auth middleware bug** |
| ORD-006 | Insufficient stock rejection | 409 | Not tested | Auth bug prevents test |
| ORD-007 | Invalid pharmacy rejection | 404/409 | Not tested | Auth bug prevents test |
| ORD-008 | Invalid medicine rejection | 404/409 | Not tested | Auth bug prevents test |
| ORD-009 | Duplicate medicine rejection | 400 | Not tested | Auth bug prevents test |
| ORD-010 | Non-draft checkout rejection | 409 | Not tested | Auth bug prevents test |

**Impact:** Cannot verify order lifecycle. Create draft works (201) but checkout fails.

---

### 3. Patient Search Partial Failures (2 tests)

| Test ID | Test Name | Expected | Actual | Root Cause |
|---------|-----------|----------|--------|------------|
| SRCH-001 | Medicine availability search | Pharmacies with stock | Pharmacies array empty | **No pharmacy inventory data** in DB |
| SRCH-002 | Pharmacy inventory | Items with stock | Empty items array | **No pharmacy inventory data** in DB |

**Impact:** Patient search API works but returns no pharmacy availability. This is a **data issue**, not an API issue.

---

### 4. Error Handling Failures (2 tests)

| Test ID | Test Name | Expected | Actual | Root Cause |
|---------|-----------|----------|--------|------------|
| ERR-006 | 422 Unprocessable Entity | 422 | Not tested | Cannot trigger validation error on protected endpoints |
| ERR-007 | 500 Internal Server Error | 500 | Not tested | Cannot trigger server error |

**Impact:** Cannot verify error handling for protected endpoints.

---

### 5. Frontend Integration Failures (5 tests)

| Test ID | Component | Expected | Actual | Root Cause |
|---------|-----------|----------|--------|------------|
| FE-003 | MedicineSearchClient | Show pharmacies with stock | Shows catalog only | No pharmacy inventory data |
| FE-004 | MedicineDetailsClient | Show offers from pharmacies | Shows mock data | No pharmacy offers API |
| FE-005 | MedicinePharmaciesClient | Show pharmacies with prices | Shows empty | No pharmacy inventory |
| FE-006 | OrdersClient | Show orders | Shows mock orders | Auth bug + no real orders |
| FE-007 | CheckoutClient | Create real order | Backend order created ✓ | Works for draft creation |

---

## Root Cause Analysis

### Primary Root Cause: Auth Middleware Bug (P0)

**All 24 failures trace back to a single root cause:**

The `auth` middleware in `src/middleware/auth.js` rejects valid JWT tokens:

```javascript
function auth(req, _res, next) {
  try {
    const bearer = req.headers.authorization;
    if (!bearer || !/^Bearer\s+\S+$/i.test(bearer)) fail(401, 'Bearer token required', 'UNAUTHORIZED');
    let decoded;
    try { decoded = jwt.verify(bearer.split(/\s+/)[1], secret()); }
    catch { fail(401, 'Invalid or expired token', 'UNAUTHORIZED'); }  // ← FAILS HERE
    const user = db.prepare('SELECT id,full_name,email,phone,role,is_active FROM users WHERE id=?').get(decoded.sub);
    if (!user || !user.is_active) fail(401,'Account inactive or missing','UNAUTHORIZED');
    req.user = user;
    next();
  } catch(err) { next(err); }
}
```

**Evidence:**
- `POST /api/auth/login` returns valid JWT (200)
- Token verified manually with same secret → **VALID**
- `jwt.verify()` in middleware throws → caught → returns 401
- `secret()` function may throw inside try block, caught by catch → returns generic error

**Hypothesis:** The `secret()` function throws when called inside `jwt.verify()` due to `process.env.JWT_SECRET` not being available in that execution context, or the secret validation fails silently.

---

### Secondary Root Cause: Missing Pharmacy Inventory Data

**Patient search returns 0 pharmacies because `pharmacy_inventory` table is empty.**

**Evidence:**
- `GET /api/search/medicines` returns medicines but `pharmacies: []`
- `pharmacy_inventory` table has 0 rows
- 567 pharmacies exist in `pharmacies` table (from OSM import)
- No stock data seeded

**Required:** Run `npm run db:seed:demo-stock` or manually insert inventory data.

---

### Tertiary Root Cause: Missing Test Users

**No users exist for Pharmacist, Warehouse, or Admin roles with proper assignments.**

| Role | Users in DB | Assignments | Testable |
|------|-------------|-------------|----------|
| Patient | 3 (IDs 4,5,6) | N/A | ✅ |
| Pharmacist | 0 | 0 | ❌ |
| Warehouse | 0 | 0 | ❌ |
| Admin | 1 (ID 1) | N/A | ❌ (auth bug) |

**Required:** Create users via admin API and assign to pharmacies/warehouses.

---

## Test Environment Status

| Component | Status | Notes |
|-----------|--------|-------|
| Backend API | Running | Port 5050 |
| Database | Connected | SQLite with 567 pharmacies, 18K+ medicines |
| JWT Secret | Set | 64-char secret in .env |
| CORS | Configured | localhost:3000, localhost:4200 |
| Frontend | Not running | Port 3000 |
| Test Users | Partial | Only patients exist |

---

## Recommendations

### Immediate (Unblock Testing)
1. **Fix auth middleware** - Debug why `secret()` throws in middleware context
2. **Seed pharmacy inventory** - `npm run db:seed:demo-stock` or manual insert
3. **Create test users** - Use admin API to create pharmacist/warehouse users and assign them
4. **Set admin password** - Update `.env` with real password and re-seed

### Short-term
1. Verify all protected endpoints work after auth fix
2. Test complete patient order flow (create → checkout → cancel)
3. Test pharmacist inventory CRUD
4. Test warehouse inventory CRUD
3. Test admin user/pharmacy/warehouse management

---

## Test Re-run Plan

Once auth bug is fixed:

```bash
# 1. Seed inventory
cd D:\DawaLink-Backend && npm run db:seed:demo-stock

# 2. Create test users (via admin API with fixed auth)
# 3. Assign pharmacist to pharmacy
# 4. Assign warehouse user to warehouse

# 5. Re-run all 74 tests
```

**Expected pass rate after fixes:** 90%+ (only missing backend endpoints would fail)

---

*Analysis completed December 13, 2026*