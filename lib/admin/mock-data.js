/**
 * Admin demo dataset. Fictional accounts and organisation records only.
 * The two order datasets are deliberately NOT copied here: the service reads
 * the existing patient-order and pharmacist purchase-order repositories.
 */
import { pharmacies as patientPharmacies } from "@/lib/data";
import { warehouses as pharmacistWarehouses } from "@/lib/pharmacist/mock-data/warehouses";
import { categories as pharmacistCategories } from "@/lib/pharmacist/mock-data/categories";

export const ADMIN_STORAGE_KEY = "maros-admin-v1";

const SEEDED_AT = "2026-11-01T08:00:00.000Z";

const PATIENT_NAMES = [
  "أحمد محمد (تجريبي)",
  "سارة عادل (تجريبي)",
  "خالد محمود (تجريبي)",
  "منى السيد (تجريبي)",
  "يوسف رشاد (تجريبي)",
  "مريم كمال (تجريبي)",
  "حسن الصديق (تجريبي)",
  "هند رضا (تجريبي)",
  "مصطفى حلمي (تجريبي)",
  "رنا شوقي (تجريبي)",
  "نور الدين (تجريبي)",
  "ليلى حسن (تجريبي)",
];

const PHARMACIST_NAMES = [
  "د. محمود صيدلي (تجريبي)",
  "د. نهى فؤاد (تجريبي)",
  "د. عمر سمير (تجريبي)",
  "د. إيمان حسن (تجريبي)",
  "د. طارق منصور (تجريبي)",
  "د. هبة رمضان (تجريبي)",
];

const WAREHOUSE_NAMES = [
  "أ. خالد مدير المخزن (تجريبي)",
  "أ. سارة مديرة المخزن (تجريبي)",
  "أ. منى مسؤولة المخزن (تجريبي)",
  "أ. أحمد مشرف المخزن (تجريبي)",
];

const USER_MONTHS = ["2026-06", "2026-07", "2026-08", "2026-09", "2026-10", "2026-11", "2026-12"];

function monthDate(month, day) {
  return `${month}-${String(day).padStart(2, "0")}T10:00:00.000Z`;
}

function buildUsers() {
  const users = [];
  PATIENT_NAMES.forEach((name, i) => {
    const month = USER_MONTHS[i % USER_MONTHS.length];
    users.push({
      id: `USR-PAT-${String(i + 1).padStart(3, "0")}`,
      name,
      email: i === 0 ? "patient@demo.maro" : `patient${i + 1}@demo.maro`,
      role: "patient",
      status: i === 10 ? "pending" : i === 7 ? "suspended" : "active",
      phone: `+20 100 000 03${String(i + 1).padStart(2, "0")}`,
      linkedId: `pat${i + 1}`,
      linkedLabel: "ملف مريض تجريبي",
      createdAt: monthDate(month, 3 + i),
      lastLoginAt: i === 10 ? null : monthDate(month, 18 + (i % 8)),
      demo: true,
    });
  });
  PHARMACIST_NAMES.forEach((name, i) => {
    const month = USER_MONTHS[(i + 2) % USER_MONTHS.length];
    const pharmacy = patientPharmacies[i];
    users.push({
      id: `USR-PHR-${String(i + 1).padStart(3, "0")}`,
      name,
      email: i === 0 ? "pharmacist@demo.maro" : `pharmacist${i + 1}@demo.maro`,
      role: "pharmacist",
      status: i === 4 ? "pending" : i === 5 ? "suspended" : "active",
      phone: `+20 100 000 04${String(i + 1).padStart(2, "0")}`,
      linkedId: pharmacy?.id ?? `p${i + 1}`,
      linkedLabel: pharmacy?.name ?? "صيدلية تجريبية",
      pharmacyId: pharmacy?.id ?? `p${i + 1}`,
      createdAt: monthDate(month, 11 + i),
      lastLoginAt: i >= 4 ? null : monthDate(month, 22),
      demo: true,
    });
  });
  WAREHOUSE_NAMES.forEach((name, i) => {
    const month = USER_MONTHS[(i + 1) % USER_MONTHS.length];
    const warehouse = pharmacistWarehouses[i];
    users.push({
      id: `USR-WH-${String(i + 1).padStart(3, "0")}`,
      name,
      email: i === 0 ? "warehouse@demo.maro" : `warehouse${i + 1}@demo.maro`,
      role: "warehouse",
      status: i === 2 ? "pending" : i === 3 ? "suspended" : "active",
      phone: `+20 100 000 05${String(i + 1).padStart(2, "0")}`,
      linkedId: warehouse?.id ?? `w${i + 1}`,
      linkedLabel: warehouse?.nameAr ?? "مخزن تجريبي",
      warehouseId: warehouse?.id ?? `w${i + 1}`,
      createdAt: monthDate(month, 16 + i),
      lastLoginAt: i >= 2 ? null : monthDate(month, 25),
      demo: true,
    });
  });
  users.push({
    id: "USR-ADM-001",
    name: "مدير النظام (تجريبي)",
    email: "admin@demo.maro",
    role: "admin",
    adminRole: "admin",
    status: "active",
    phone: "+20 100 000 0601",
    linkedId: null,
    linkedLabel: "حساب إدارة تجريبي",
    createdAt: monthDate("2026-01", 10),
    lastLoginAt: "2026-12-10T09:00:00.000Z",
    demo: true,
  });
  users.push({
    id: "USR-ADM-002",
    name: "مدير المنصة الأعلى (تجريبي)",
    email: "superadmin@demo.maro",
    role: "admin",
    adminRole: "super_admin",
    status: "active",
    phone: "+20 100 000 0602",
    linkedId: null,
    linkedLabel: "حساب إدارة تجريبي",
    createdAt: monthDate("2026-01", 11),
    lastLoginAt: "2026-12-11T08:30:00.000Z",
    demo: true,
  });
  return users;
}

export const adminUsersSeed = buildUsers();

export const adminPharmaciesSeed = patientPharmacies.map((pharmacy, i) => ({
  id: pharmacy.id,
  name: pharmacy.name,
  nameEn: pharmacy.name,
  area: pharmacy.area,
  phone: `+20 100 000 07${String(i + 1).padStart(2, "0")}`,
  email: `pharmacy${i + 1}@demo.maro`,
  licenseNumber: `DEMO-PH-${String(1001 + i)}`,
  ownerName: `مالك تجريبي ${i + 1}`,
  managerName: PHARMACIST_NAMES[i] ?? null,
  userId: i < PHARMACIST_NAMES.length ? `USR-PHR-${String(i + 1).padStart(3, "0")}` : null,
  status: i % 7 === 0 ? "pending" : i % 11 === 0 ? "suspended" : "active",
  open: pharmacy.open,
  hours: pharmacy.hours,
  createdAt: `2026-0${(i % 6) + 2}-12T10:00:00.000Z`,
  updatedAt: SEEDED_AT,
  isDemo: true,
}));

export const adminWarehousesSeed = pharmacistWarehouses.map((warehouse, i) => ({
  id: warehouse.id,
  name: warehouse.name,
  nameAr: warehouse.nameAr,
  area: warehouse.area,
  address: warehouse.address,
  phone: `+20 100 000 08${String(i + 1).padStart(2, "0")}`,
  email: `warehouse${i + 1}@demo.maro`,
  licenseNumber: `DEMO-WH-${String(1001 + i)}`,
  ownerName: warehouse.contactPerson,
  managerName: WAREHOUSE_NAMES[i] ?? null,
  userId: i < WAREHOUSE_NAMES.length ? `USR-WH-${String(i + 1).padStart(3, "0")}` : null,
  status: i === 5 ? "pending" : i === 7 ? "suspended" : "active",
  workingHours: warehouse.workingHours,
  createdAt: `2026-0${(i % 6) + 1}-15T10:00:00.000Z`,
  updatedAt: SEEDED_AT,
  isDemo: true,
}));

const CATEGORY_EN = {
  pain: "Pain & fever",
  cold: "Cold & allergy",
  stomach: "Stomach & digestion",
  heart: "Heart & blood pressure",
  antibiotic: "Antibiotics",
  vitamins: "Vitamins & supplements",
  diabetes: "Diabetes",
  mental: "Mental health",
  dermatology: "Dermatology",
  eye: "Eye care",
  respiratory: "Respiratory",
};

export const adminCategoriesSeed = pharmacistCategories.map((category, i) => ({
  id: category.id,
  label: category.label,
  labelEn: CATEGORY_EN[category.id] ?? category.id,
  description: `تصنيف تجريبي: ${category.label}. لا توجد بيانات تصنيف حقيقية.`,
  isActive: i !== 9,
  createdAt: `2026-01-${String(5 + i).padStart(2, "0")}T10:00:00.000Z`,
  updatedAt: SEEDED_AT,
  isDemo: true,
}));

export const adminActivitySeed = [
  {
    id: "ACT-1001",
    action: "user.registered",
    actionLabel: "تسجيل مستخدم جديد",
    actor: "patient@demo.maro",
    actorName: "أحمد محمد (تجريبي)",
    entityType: "user",
    entityId: "USR-PAT-001",
    entityLabel: "أحمد محمد (تجريبي)",
    detail: "تسجيل حساب مريض في البيئة التجريبية.",
    at: "2026-12-09T09:15:00.000Z",
    demo: true,
  },
  {
    id: "ACT-1002",
    action: "pharmacy.status",
    actionLabel: "تحديث حالة صيدلية",
    actor: "superadmin@demo.maro",
    actorName: "مدير المنصة الأعلى (تجريبي)",
    entityType: "pharmacy",
    entityId: "p8",
    entityLabel: "صيدلية تجريبية",
    detail: "اعتماد صيدلية تجريبية بعد مراجعة البيانات.",
    at: "2026-12-08T14:40:00.000Z",
    demo: true,
  },
  {
    id: "ACT-1003",
    action: "category.status",
    actionLabel: "تعطيل تصنيف",
    actor: "admin@demo.maro",
    actorName: "مدير النظام (تجريبي)",
    entityType: "category",
    entityId: "eye",
    entityLabel: "العين",
    detail: "تعطيل تصنيف تجريبي لأغراض العرض فقط.",
    at: "2026-12-07T11:20:00.000Z",
    demo: true,
  },
  {
    id: "ACT-1004",
    action: "warehouse.status",
    actionLabel: "تحديث حالة مخزن",
    actor: "admin@demo.maro",
    actorName: "مدير النظام (تجريبي)",
    entityType: "warehouse",
    entityId: "w6",
    entityLabel: "مخزن تجريبي",
    detail: "إعادة مخزن إلى حالة انتظار الاعتماد.",
    at: "2026-12-05T13:10:00.000Z",
    demo: true,
  },
  {
    id: "ACT-1005",
    action: "user.status",
    actionLabel: "تحديث حالة مستخدم",
    actor: "admin@demo.maro",
    actorName: "مدير النظام (تجريبي)",
    entityType: "user",
    entityId: "USR-PAT-008",
    entityLabel: "هند رضا (تجريبي)",
    detail: "تعليق حساب تجريبي للمراجعة.",
    at: "2026-12-04T16:05:00.000Z",
    demo: true,
  },
  {
    id: "ACT-1006",
    action: "admin.login",
    actionLabel: "دخول إدارة",
    actor: "superadmin@demo.maro",
    actorName: "مدير المنصة الأعلى (تجريبي)",
    entityType: "session",
    entityId: "USR-ADM-002",
    entityLabel: "مدير المنصة الأعلى (تجريبي)",
    detail: "فتح جلسة إدارة تجريبية.",
    at: "2026-12-11T08:30:00.000Z",
    demo: true,
  },
];

export const adminNotificationsSeed = [
  {
    id: "AN-001",
    type: "user_pending",
    title: "حسابات بانتظار المراجعة",
    body: "توجد حسابات تجريبية بحالة قيد الانتظار في قائمة المستخدمين.",
    href: "/admin/users?status=pending",
    createdAt: "2026-12-09T09:30:00.000Z",
    read: false,
    demo: true,
  },
  {
    id: "AN-002",
    type: "pharmacy_pending",
    title: "صيدلية بانتظار الاعتماد",
    body: "راجع بيانات الصيدليات التجريبية ذات الحالة pending.",
    href: "/admin/pharmacies?status=pending",
    createdAt: "2026-12-08T14:45:00.000Z",
    read: false,
    demo: true,
  },
  {
    id: "AN-003",
    type: "orders",
    title: "طلبات جديدة على المنصة",
    body: "طلبات المرضى وطلبات التوريد تُعرض منفصلة في مركز الطلبات.",
    href: "/admin/orders",
    createdAt: "2026-12-08T10:00:00.000Z",
    read: true,
    demo: true,
  },
  {
    id: "AN-004",
    type: "activity",
    title: "سجل النشاط متاح",
    body: "يمكنك مراجعة النشاط الإداري وأحداث الطلبات في سجل واحد.",
    href: "/admin/activity",
    createdAt: "2026-12-06T12:00:00.000Z",
    read: true,
    demo: true,
  },
];

export const adminSettingsSeed = {
  platformName: "MAROS — بيئة تجريبية",
  supportEmail: "support@demo.maro",
  activityRetentionDays: 180,
  platformNotice: "نسخة عرض ببيانات وهمية. لا توجد صلاحيات إنتاجية ولا تكامل خلفي.",
  updatedAt: SEEDED_AT,
};

export const ADMIN_STATUS_OPTIONS = {
  users: ["active", "pending", "suspended"],
  pharmacies: ["active", "pending", "suspended"],
  warehouses: ["active", "pending", "suspended"],
  categories: ["active", "inactive"],
};

/**
 * الصلاحيات المتاحة لإدارة الأدوار. كل صلاحية لها معرف وصفة عربية وإنجليزية.
 */
export const AVAILABLE_PERMISSIONS = [
  { id: "users.view", ar: "عرض المستخدمين", en: "View users" },
  { id: "users.update", ar: "تعديل حالة المستخدمين", en: "Change user status" },
  { id: "users.roles", ar: "تعديل أدوار المستخدمين", en: "Change user roles" },
  { id: "pharmacies.view", ar: "عرض الصيدليات", en: "View pharmacies" },
  { id: "pharmacies.update", ar: "تعديل حالة الصيدليات", en: "Change pharmacy status" },
  { id: "warehouses.view", ar: "عرض المخازن", en: "View warehouses" },
  { id: "warehouses.update", ar: "تعديل حالة المخازن", en: "Change warehouse status" },
  { id: "catalog.view", ar: "عرض كتالوج الأدوية", en: "View medicine catalogue" },
  { id: "catalog.manage", ar: "إدارة كتالوج الأدوية", en: "Manage medicine catalogue" },
  { id: "categories.view", ar: "عرض التصنيفات", en: "View categories" },
  { id: "categories.manage", ar: "إدارة التصنيفات", en: "Manage categories" },
  { id: "orders.view", ar: "مراقبة الطلبات", en: "Monitor orders" },
  { id: "notifications.view", ar: "عرض الإشعارات", en: "View notifications" },
  { id: "activity.view", ar: "عرض سجل النشاط", en: "View activity log" },
  { id: "activity.export", ar: "تصدير سجل النشاط", en: "Export activity log" },
  { id: "settings.view", ar: "عرض الإعدادات", en: "View platform settings" },
  { id: "settings.manage", ar: "تعديل إعدادات المنصة", en: "Edit platform settings" },
];

/**
 * الأدوار الأولية في النظام. super_admin لا يُحذف ولا يُعدل.
 */
export const adminRolesSeed = [
  {
    id: "role-super-admin",
    name: "مدير المنصة الأعلى",
    nameAr: "مدير المنصة الأعلى",
    description: "صلاحية كاملة على جميع أقسام المنصة بما في ذلك الأدوار والإعدادات الحساسة.",
    permissionIds: [
      "users.view", "users.update", "users.roles",
      "pharmacies.view", "pharmacies.update",
      "warehouses.view", "warehouses.update",
      "catalog.view", "catalog.manage",
      "categories.view", "categories.manage",
      "orders.view",
      "notifications.view",
      "activity.view", "activity.export",
      "settings.view", "settings.manage",
    ],
    userCount: 1,
    isSystem: true,
    createdAt: "2026-01-10T10:00:00.000Z",
    updatedAt: SEEDED_AT,
    isDemo: true,
  },
  {
    id: "role-admin",
    name: "مدير منصة",
    nameAr: "مدير منصة",
    description: "عرض وإدارة المستخدمين والصيدليات والمخازن والطلبات دون تعديل الأدوار أو الإعدادات الحساسة.",
    permissionIds: [
      "users.view", "users.update",
      "pharmacies.view", "pharmacies.update",
      "warehouses.view", "warehouses.update",
      "catalog.view", "catalog.manage",
      "categories.view", "categories.manage",
      "orders.view",
      "notifications.view",
      "activity.view",
      "settings.view",
    ],
    userCount: 1,
    isSystem: false,
    createdAt: "2026-01-11T10:00:00.000Z",
    updatedAt: SEEDED_AT,
    isDemo: true,
  },
  {
    id: "role-viewer",
    name: "مشاهد",
    nameAr: "مشاهد",
    description: "عرض فقط للبيانات والتقارير دون أي صلاحية تعديل.",
    permissionIds: [
      "users.view",
      "pharmacies.view",
      "warehouses.view",
      "catalog.view",
      "categories.view",
      "orders.view",
      "notifications.view",
      "activity.view",
      "settings.view",
    ],
    userCount: 0,
    isSystem: false,
    createdAt: "2026-01-12T10:00:00.000Z",
    updatedAt: SEEDED_AT,
    isDemo: true,
  },
];

/**
 * عروض المنصة التجريبية بحالات مختلفة.
 */
export const adminPlatformOffersSeed = [
  {
    id: "off-platform-1",
    title: "خصم 겨울 على المسكنات",
    titleAr: "خصم شتوي على المسكنات",
    type: "percentage",
    value: 15,
    minOrderValue: 100,
    maxDiscount: 50,
    startDate: "2026-12-01",
    endDate: "2026-12-31",
    status: "active",
    usageCount: 142,
    usageLimit: 500,
    applicableTo: "all",
    medicineIds: [],
    pharmacyIds: [],
    warehouseIds: [],
    description: "خصم بنسبة 15% على جميع أدوية المسكنات لمشتريات تزيد عن 100 جنيه.",
    createdAt: "2026-11-15T09:00:00.000Z",
    updatedAt: SEEDED_AT,
    isDemo: true,
  },
  {
    id: "off-platform-2",
    title: "عرضantibiotics الموسمي",
    titleAr: "عرض مضادات حيوية موسمي",
    type: "fixed_amount",
    value: 30,
    minOrderValue: 200,
    maxDiscount: null,
    startDate: "2026-11-01",
    endDate: "2026-11-30",
    status: "expired",
    usageCount: 89,
    usageLimit: 200,
    applicableTo: "category",
    medicineIds: [],
    pharmacyIds: [],
    warehouseIds: [],
    categoryIds: ["antibiotic"],
    description: "خصم ثابت 30 جنيه على طلبات مضادات حيوية تزيد عن 200 جنيه.",
    createdAt: "2026-10-20T10:00:00.000Z",
    updatedAt: SEEDED_AT,
    isDemo: true,
  },
  {
    id: "off-platform-3",
    title: "عروض رأس السنة على الفيتامينات",
    titleAr: "عروض رأس السنة على الفيتامينات",
    type: "percentage",
    value: 20,
    minOrderValue: 150,
    maxDiscount: 100,
    startDate: "2027-01-01",
    endDate: "2027-01-15",
    status: "scheduled",
    usageCount: 0,
    usageLimit: 300,
    applicableTo: "category",
    medicineIds: [],
    pharmacyIds: [],
    warehouseIds: [],
    categoryIds: ["vitamins"],
    description: "خصم بنسبة 20% على جميع مكملات الفيتامينات خلال أول أسبوعين من يناير.",
    createdAt: "2026-12-10T11:00:00.000Z",
    updatedAt: SEEDED_AT,
    isDemo: true,
  },
  {
    id: "off-platform-4",
    title: "عرض تجريبي معطل",
    titleAr: "عرض تجريبي معطل",
    type: "percentage",
    value: 10,
    minOrderValue: 0,
    maxDiscount: 25,
    startDate: "2026-10-01",
    endDate: "2026-10-31",
    status: "draft",
    usageCount: 0,
    usageLimit: 100,
    applicableTo: "all",
    medicineIds: [],
    pharmacyIds: [],
    warehouseIds: [],
    description: "مسودة عرض تجريبي غير مفعلة بعد.",
    createdAt: "2026-09-25T14:00:00.000Z",
    updatedAt: SEEDED_AT,
    isDemo: true,
  },
  {
    id: "off-platform-5",
    title: "شحن مجاني فوق 300 جنيه",
    titleAr: "شحن مجاني فوق 300 جنيه",
    type: "free_shipping",
    value: 0,
    minOrderValue: 300,
    maxDiscount: null,
    startDate: "2026-12-15",
    endDate: "2026-12-31",
    status: "active",
    usageCount: 67,
    usageLimit: 1000,
    applicableTo: "all",
    medicineIds: [],
    pharmacyIds: [],
    warehouseIds: [],
    description: "توصيل مجاني لجميع الطلبات التي تزيد قيمتها عن 300 جنيه.",
    createdAt: "2026-12-01T08:00:00.000Z",
    updatedAt: SEEDED_AT,
    isDemo: true,
  },
];

/**
 * إعدادات المنصة الموسعة. تُدمج مع الإعدادات القائمة في состояния.
 */
export const adminPlatformSettingsExtension = {
  supportPhone: "+20 100 000 0900",
  defaultCurrency: "EGP",
  taxRate: 14,
  defaultShippingFee: 25,
  updatedAt: SEEDED_AT,
};
