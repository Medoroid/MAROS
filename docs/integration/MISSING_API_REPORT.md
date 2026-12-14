# MARO - Missing API Report

This document catalogs all frontend features that lack corresponding backend API endpoints. Each entry describes the gap and proposes the required endpoint.

---

## Missing APIs by Role

### 1. Patient Portal

#### 1.1 Password Reset / Email Verification
| Field | Details |
|---|---|
| **Role** | Patient |
| **Page** | `/auth/patient/forgot-password`, `/auth/patient/reset-password` |
| **Operation** | Request password reset email, verify token, set new password |
| **Required Data** | Email (request), Token + New Password (reset) |
| **Partial API?** | No |
| **Proposed Endpoints** | `POST /api/auth/password/reset-request`, `POST /api/auth/password/reset-confirm` |
| **Priority** | High |

#### 1.2 Prescription Upload
| Field | Details |
|---|---|
| **Role** | Patient |
| **Page** | `/patient/orders/[id]` |
| **Operation** | Upload prescription image for prescription-only medicines |
| **Required Data** | Order ID, Image file (multipart) |
| **Partial API?** | No |
| **Proposed Endpoint** | `POST /api/orders/:id/prescription` (multipart/form-data) |
| **Priority** | High |

#### 1.3 Real-time Order Tracking
| Field | Details |
|---|---|
| **Role** | Patient |
| **Page** | `/patient/orders/[id]` |
| **Operation** | WebSocket/polling for live order status updates |
| **Required Data** | Order ID, status updates |
| **Partial API?** | No |
| **Proposed Endpoint** | `GET /api/orders/:id/events` (SSE) or WebSocket `/ws/orders/:id` |
| **Priority** | Medium |

#### 1.4 Delivery Address Management (Backend)
| Field | Details |
|---|---|
| **Role** | Patient |
| **Page** | `/patient/addresses` |
| **Operation** | CRUD for delivery addresses |
| **Required Data** | Address fields (street, city, building, floor, apt, lat/lng) |
| **Partial API?** | No - currently LocalStorage only |
| **Proposed Endpoints** | `GET/POST /api/patient/addresses`, `PATCH/DELETE /api/patient/addresses/:id` |
| **Priority** | Medium |

#### 1.5 Saved Medicines / Price Alerts (Backend)
| Field | Details |
|---|---|
| **Role** | Patient |
| **Page** | `/patient/saved-medicines` |
| **Operation** | Save medicines, set price alerts |
| **Required Data** | Medicine ID, target price, alert preferences |
| **Partial API?** | No - currently LocalStorage only |
| **Proposed Endpoints** | `GET/POST /api/patient/saved-medicines`, `PATCH/DELETE /api/patient/saved-medicines/:medicineId` |
| **Priority** | Low |

---

### 2. Pharmacist Portal

#### 2.1 Purchase Orders (Pharmacist → Warehouse)
| Field | Details |
|---|---|
| **Role** | Pharmacist |
| **Page** | `/pharmacist/purchase-cart/review`, `/pharmacist/purchase-orders` |
| **Operation** | Create purchase orders to warehouses, view PO history |
| **Required Data** | Warehouse ID, Items (medicineId, quantity), Notes |
| **Partial API?** | No |
| **Proposed Endpoints** | `POST /api/pharmacy/:pharmacyId/purchase-orders`, `GET /api/pharmacy/:pharmacyId/purchase-orders`, `GET /api/pharmacy/:pharmacyId/purchase-orders/:id` |
| **Priority** | Critical |

#### 2.2 Purchase Order Status Updates (Warehouse → Pharmacist)
| Field | Details |
|---|---|
| **Role** | Pharmacist |
| **Page** | `/pharmacist/purchase-orders/[id]` |
| **Operation** | Receive status updates from warehouse (accepted, preparing, shipped, delivered) |
| **Required Data** | PO ID, new status, tracking info |
| **Partial API?** | No |
| **Proposed Endpoint** | WebSocket/SSE for PO status, or `GET /api/pharmacy/:pharmacyId/purchase-orders/:id/status` |
| **Priority** | Critical |

#### 2.3 Shipment Tracking
| Field | Details |
|---|---|
| **Role** | Pharmacist |
| **Page** | `/pharmacist/shipments` |
| **Operation** | View shipment details, track delivery |
| **Required Data** | Shipment ID, carrier, tracking number, estimated delivery |
| **Partial API?** | No |
| **Proposed Endpoints** | `GET /api/pharmacy/:pharmacyId/shipments`, `GET /api/pharmacy/:pharmacyId/shipments/:id` |
| **Priority** | High |

#### 2.4 Returns Management
| Field | Details |
|---|---|
| **Role** | Pharmacist |
| **Page** | `/pharmacist/returns` |
| **Operation** | Create return requests, track return status |
| **Required Data** | Original PO ID, Items (medicineId, quantity, reason, batch), Reason details |
| **Partial API?** | No |
| **Proposed Endpoints** | `POST /api/pharmacy/:pharmacyId/returns`, `GET /api/pharmacy/:pharmacyId/returns`, `GET /api/pharmacy/:pharmacyId/returns/:id` |
| **Priority** | High |

#### 2.5 Supplier Relationship Management
| Field | Details |
|---|---|
| **Role** | Pharmacist |
| **Page** | `/pharmacist/suppliers` (not yet built) |
| **Operation** | Manage warehouse relationships, preferred suppliers |
| **Required Data** | Warehouse ID, credit terms, preferred categories, notes |
| **Partial API?** | No |
| **Proposed Endpoints** | `GET/POST /api/pharmacy/:pharmacyId/suppliers`, `PATCH /api/pharmacy/:pharmacyId/suppliers/:warehouseId` |
| **Priority** | Medium |

#### 2.6 Reports & Analytics
| Field | Details |
|---|---|
| **Role** | Pharmacist |
| **Page** | `/pharmacist/reports` (not yet built) |
| **Operation** | Inventory value, purchase trends, supplier performance |
| **Required Data** | Date range, filters, report type |
| **Partial API?** | No |
| **Proposed Endpoint** | `GET /api/pharmacy/:pharmacyId/reports?type=:type&dateFrom=&dateTo=` |
| **Priority** | Medium |

#### 2.7 Notifications (Backend)
| Field | Details |
|---|---|
| **Role** | Pharmacist |
| **Page** | `/pharmacist/notifications` |
| **Operation** | Real-time notifications for orders, stock, shipments |
| **Required Data** | Notification type, entity ID, read status |
| **Partial API?** | No - currently LocalStorage only |
| **Proposed Endpoints** | `GET /api/pharmacy/:pharmacyId/notifications`, `PATCH /api/pharmacy/:pharmacyId/notifications/:id/read` |
| **Priority** | High |

---

### 3. Warehouse Portal

#### 3.1 Incoming Order Management
| Field | Details |
|---|---|
| **Role** | Warehouse Manager |
| **Page** | `/warehouse/orders`, `/warehouse/orders/[id]` |
| **Operation** | View incoming POs, accept/reject, update status |
| **Required Data** | PO ID, new status (under_review, accepted, rejected, preparing, ready_to_ship, shipped), Notes |
| **Partial API?** | No |
| **Proposed Endpoints** | `GET /api/warehouse/:warehouseId/orders`, `GET /api/warehouse/:warehouseId/orders/:id`, `PATCH /api/warehouse/:warehouseId/orders/:id/status` |
| **Priority** | Critical |

#### 3.2 Order Preparation & Packing
| Field | Details |
|---|---|
| **Role** | Warehouse Manager |
| **Page** | `/warehouse/orders/[id]` |
| **Operation** | Assign batches, quantities for shipment |
| **Required Data** | PO ID, Items with batch numbers and quantities |
| **Partial API?** | No |
| **Proposed Endpoint** | `POST /api/warehouse/:warehouseId/orders/:id/prepare` |
| **Priority** | Critical |

#### 3.3 Shipment Creation & Management
| Field | Details |
|---|---|
| **Role** | Warehouse Manager |
| **Page** | `/warehouse/shipments`, `/warehouse/shipments/new` |
| **Operation** | Create shipments, assign carrier, tracking |
| **Required Data** | Order ID, carrier, tracking number, estimated delivery, Items with batch numbers |
| **Partial API?** | No |
| **Proposed Endpoints** | `POST /api/warehouse/:warehouseId/shipments`, `GET /api/warehouse/:warehouseId/shipments`, `PATCH /api/warehouse/:warehouseId/shipments/:id/status` |
| **Priority** | Critical |

#### 3.4 Returns Processing
| Field | Details |
|---|---|
| **Role** | Warehouse Manager |
| **Page** | `/warehouse/returns`, `/warehouse/returns/[id]` |
| **Operation** | Review/approve returns, inspect, restock |
| **Required Data** | Return ID, decision (approve/reject), inspection result (pass/fail/partial), accepted quantities per item |
| **Partial API?** | No |
| **Proposed Endpoints** | `GET /api/warehouse/:warehouseId/returns`, `PATCH /api/warehouse/:warehouseId/returns/:id/review`, `POST /api/warehouse/:warehouseId/returns/:id/receive` |
| **Priority** | High |

#### 3.5 Customer (Pharmacy) Management
| Field | Details |
|---|---|
| **Role** | Warehouse Manager |
| **Page** | `/warehouse/customers`, `/warehouse/customers/[id]` |
| **Operation** | View pharmacy customers, credit limits, order history |
| **Required Data** | Pharmacy ID, segment, credit limit, payment terms |
| **Partial API?** | No |
| **Proposed Endpoints** | `GET /api/warehouse/:warehouseId/customers`, `GET /api/warehouse/:warehouseId/customers/:pharmacyId`, `PATCH /api/warehouse/:warehouseId/customers/:pharmacyId` |
| **Priority** | Medium |

#### 3.6 Offers & Promotions
| Field | Details |
|---|---|
| **Role** | Warehouse Manager |
| **Page** | `/warehouse/offers`, `/warehouse/offers/new`, `/warehouse/offers/[id]/edit` |
| **Operation** | Create/manage promotional offers for pharmacies |
| **Required Data** | Medicine ID, discount %, validity dates, min/max quantity, applicable pharmacies/segments |
| **Partial API?** | No |
| **Proposed Endpoints** | `GET/POST /api/warehouse/:warehouseId/offers`, `GET/PATCH/DELETE /api/warehouse/:warehouseId/offers/:id` |
| **Priority** | Medium |

#### 3.7 Warehouse Reports
| Field | Details |
|---|---|
| **Role** | Warehouse Manager |
| **Page** | `/warehouse/reports` (not yet built) |
| **Operation** | Sales, inventory turnover, profitability, expiry, returns |
| **Required Data** | Report type, date range, filters |
| **Partial API?** | No |
| **Proposed Endpoint** | `GET /api/warehouse/:warehouseId/reports?type=:type&dateFrom=&dateTo=` |
| **Priority** | Medium |

#### 3.8 Notifications (Backend)
| Field | Details |
|---|---|
| **Role** | Warehouse Manager |
| **Page** | `/warehouse/notifications` |
| **Operation** | Real-time notifications for new orders, returns, stock alerts |
| **Required Data** | Notification type, entity ID, read status |
| **Partial API?** | No - currently LocalStorage only |
| **Proposed Endpoints** | `GET /api/warehouse/:warehouseId/notifications`, `PATCH /api/warehouse/:warehouseId/notifications/:id/read` |
| **Priority** | High |

#### 3.9 Profile & Settings (Backend)
| Field | Details |
|---|---|
| **Role** | Warehouse Manager |
| **Page** | `/warehouse/profile`, `/warehouse/settings` |
| **Operation** | Update warehouse info, manage branches, users, notification preferences |
| **Required Data** | Warehouse details, branch info, user assignments, notification settings |
| **Partial API?** | No - currently LocalStorage only |
| **Proposed Endpoints** | `GET/PATCH /api/warehouse/:warehouseId/profile`, `GET/PATCH /api/warehouse/:warehouseId/settings` |
| **Priority** | Medium |

---

### 4. Admin Portal

#### 4.1 Categories Management
| Field | Details |
|---|---|
| **Role** | Admin |
| **Page** | `/admin/categories` |
| **Operation** | CRUD for medicine categories |
| **Required Data** | Label (AR/EN), description, isActive |
| **Partial API?** | No |
| **Proposed Endpoints** | `GET/POST /api/admin/categories`, `PATCH/DELETE /api/admin/categories/:id` |
| **Priority** | Medium |

#### 4.2 Platform Orders Overview
| Field | Details |
|---|---|
| **Role** | Admin |
| **Page** | `/admin/orders` |
| **Operation** | View all patient and purchase orders across platform |
| **Required Data** | Filters (kind, status, date range, pharmacy, warehouse) |
| **Partial API?** | No |
| **Proposed Endpoint** | `GET /api/admin/orders?kind=patient|supply&...` |
| **Priority** | High |

#### 4.3 Notifications Management
| Field | Details |
|---|---|
| **Role** | Admin |
| **Page** | `/admin/notifications` |
| **Operation** | View/send platform-wide notifications |
| **Required Data** | Notification type, target roles, title, body, action URL |
| **Partial API?** | No |
| **Proposed Endpoints** | `GET/POST /api/admin/notifications`, `PATCH /api/admin/notifications/:id` |
| **Priority** | Medium |

#### 4.4 Activity Log / Audit Trail
| Field | Details |
|---|---|
| **Role** | Admin |
| **Page** | `/admin/activity` |
| **Operation** | View all system activity with filters |
| **Required Data** | Filters (user, action, entity, date range), pagination |
| **Partial API?** | No |
| **Proposed Endpoint** | `GET /api/admin/activity?...` |
| **Priority** | Medium |

#### 4.5 Platform Settings
| Field | Details |
|---|---|
| **Role** | Admin |
| **Page** | `/admin/settings` |
| **Operation** | Configure platform name, support email, notices, retention policies |
| **Required Data** | Settings object |
| **Partial API?** | No |
| **Proposed Endpoints** | `GET/PATCH /api/admin/settings` |
| **Priority** | Low |

#### 4.6 User-Pharmacy/Warehouse Assignment (Enhanced)
| Field | Details |
|---|---|
| **Role** | Admin |
| **Page** | `/admin/users/[id]`, `/admin/pharmacies/[id]`, `/admin/warehouses/[id]` |
| **Operation** | Assign users to multiple pharmacies/warehouses, view assignments |
| **Required Data** | User ID, Pharmacy/Warehouse IDs, Role |
| **Partial API?** | Partial - staff endpoints exist but not multi-assignment |
| **Proposed Enhancement** | Allow many-to-many in staff tables, add `GET /api/admin/users/:id/assignments` |
| **Priority** | Medium |

---

## Summary by Priority

### Critical (Block B2B Flow)
1. Pharmacist: Create Purchase Orders → Warehouse
2. Pharmacist: Receive PO Status Updates
3. Warehouse: Incoming Order Management
4. Warehouse: Order Preparation & Packing
5. Warehouse: Shipment Creation

### High (Core Features)
6. Patient: Prescription Upload
7. Patient: Password Reset
8. Pharmacist: Shipment Tracking
9. Pharmacist: Returns Management
10. Pharmacist: Notifications (Backend)
11. Warehouse: Returns Processing
12. Warehouse: Notifications (Backend)
13. Admin: Platform Orders Overview

### Medium (Important)
14. Patient: Address Management (Backend)
15. Patient: Saved Medicines (Backend)
16. Pharmacist: Supplier Management
17. Pharmacist: Reports
18. Warehouse: Customer Management
19. Warehouse: Offers & Promotions
20. Warehouse: Reports
21. Warehouse: Profile/Settings (Backend)
22. Admin: Categories Management
23. Admin: Notifications Management
24. Admin: Activity Log
25. Admin: User Assignment Enhancement

### Low (Nice to Have)
26. Patient: Real-time Order Tracking
27. Patient: Price Alerts
28. Admin: Platform Settings
29. Warehouse: Multiple Branch Support

---

## Implementation Notes

### API Design Principles
1. **RESTful** - Use standard HTTP methods and status codes
2. **Scoped by Role** - Endpoints under `/api/patient/`, `/api/pharmacy/:id/`, `/api/warehouse/:id/`, `/api/admin/`
3. **Consistent Naming** - snake_case for JSON, plural resources
4. **Pagination** - `page`, `limit` query params with `total`, `totalPages` in response
5. **Filtering** - Query params for all list endpoints
6. **Error Format** - `{ error: "CODE", message: "...", details?: [...] }`

### Authentication
- All endpoints (except auth) require `Authorization: Bearer <jwt>`
- Role-based access enforced in middleware
- Pharmacy/warehouse scope enforced via `pharmacy_staff`/`warehouse_staff` tables

### Database Considerations
- New tables needed: `purchase_orders`, `purchase_order_items`, `shipments`, `shipment_items`, `returns`, `return_items`, `notifications`, `categories`, `warehouse_offers`, `customer_profiles`
- Foreign keys to existing tables (`users`, `pharmacies`, `warehouses`, `medicines`)
- Audit trails via `stock_audit` pattern

---

*Report generated as part of MARO Phase 1 Integration - Ready for Phase 2 Backlog*