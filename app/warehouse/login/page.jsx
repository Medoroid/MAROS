import { Suspense } from "react";
import { RoleAuthScreen } from "@/components/dashboard/role-auth-screen";

export const metadata = {
  title: "دخول المخزن — MAROS",
  description: "دخول تجريبي لبوابة المخزن مع جلسة معزولة وبيانات وهمية.",
};

export default function WarehouseLoginPage() {
  return (
    <Suspense fallback={<div className="grid min-h-screen place-items-center text-sm text-muted-foreground">جارٍ التحميل…</div>}>
      <RoleAuthScreen
        scope="warehouse"
        mode="login"
        loginPath="/warehouse/login"
        forgotPath="/warehouse/forgot-password"
        basePath="/warehouse"
        roleLabel="بوابة المخزن"
        titleAr="إدارة مخزون المخزن وطلبات الصيدليات"
        titleEn="Manage warehouse stock and pharmacy orders"
        subtitleAr="بوابة مستقلة لمدير المخزن: راقب الطلبات الواردة، قرر القبول أو الرفض، وأدر الأدوية والمخزون والعروض."
        subtitleEn="An independent portal for warehouse managers: monitor incoming orders, accept or reject, and manage medicines, stock, and offers."
        highlights={[
          { ar: "طلبات التوريد من مسار الصيدلي نفسه", en: "Purchase orders from the same pharmacist flow" },
          { ar: "مخزون محجوز تلقائيًا عند القبول", en: "Stock reserved automatically on acceptance" },
          { ar: "جلسة معزولة ببيانات تجريبية", en: "Isolated session with demo data" },
        ]}
      />
    </Suspense>
  );
}
