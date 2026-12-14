import { Suspense } from "react";
import { RoleAuthScreen } from "@/components/dashboard/role-auth-screen";

export const metadata = {
  title: "دخول الإدارة — MAROS",
  description: "دخول تجريبي لبوابة إدارة المنصة مع فصل صلاحيات admin و super_admin.",
};

export default function AdminLoginPage() {
  return (
    <Suspense fallback={<div className="grid min-h-screen place-items-center text-sm text-muted-foreground">جارٍ التحميل…</div>}>
      <RoleAuthScreen
        scope="admin"
        mode="login"
        loginPath="/admin/login"
        forgotPath="/admin/forgot-password"
        basePath="/admin"
        roleLabel="إدارة المنصة"
        titleAr="إدارة المنصة ومراقبة العمليات"
        titleEn="Operate the platform and monitor activity"
        subtitleAr="لوحة إدارة تجريبية للمستخدمين والصيدليات والمخازن والكتالوج، مع مراقبة طلبات المرضى وطلبات التوريد كبيانات منفصلة."
        subtitleEn="Demo administration for users, pharmacies, warehouses, and the catalogue, with separate read-only monitoring of patient and supply orders."
        highlights={[
          { ar: "فصل صلاحيات Admin / Super Admin", en: "Admin / Super Admin permission split" },
          { ar: "مراقبة الطلبات دون تعديلها", en: "Order monitoring without mutation" },
          { ar: "تصدير سجل النشاط للأعلى فقط", en: "Activity export for Super Admin only" },
        ]}
      />
    </Suspense>
  );
}
