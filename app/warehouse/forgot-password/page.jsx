import { Suspense } from "react";
import { RoleAuthScreen } from "@/components/dashboard/role-auth-screen";

export const metadata = {
  title: "استعادة كلمة المرور — بوابة المخزن — MAROS",
  description: "شاشة استعادة كلمة مرور تجريبية بدون إرسال بريد فعلي.",
};

export default function WarehouseForgotPasswordPage() {
  return (
    <Suspense fallback={<div className="grid min-h-screen place-items-center text-sm text-muted-foreground">جارٍ التحميل…</div>}>
      <RoleAuthScreen
        scope="warehouse"
        mode="forgot"
        loginPath="/warehouse/login"
        forgotPath="/warehouse/forgot-password"
        basePath="/warehouse"
        roleLabel="بوابة المخزن"
        titleAr="استعادة كلمة المرور"
        titleEn="Password recovery"
        subtitleAr="محاكاة فقط — لا يتم إرسال بريد."
        subtitleEn="Simulation only — no email is sent."
      />
    </Suspense>
  );
}
