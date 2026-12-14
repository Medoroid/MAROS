"use client";

import { ShieldAlert } from "lucide-react";
import { DashButton } from "./ui";
import { useDashboardLocale } from "./locale";

export function RoleUnauthorized({ roleLabelAr, roleLabelEn, loginPath, homePath = "/" }) {
  const { tr } = useDashboardLocale();
  return (
    <div className="mx-auto max-w-lg border bg-card px-6 py-14 text-center">
      <span className="mx-auto grid size-12 place-items-center rounded bg-soft-warning text-warning">
        <ShieldAlert className="size-6" />
      </span>
      <h1 className="mt-5 text-lg font-bold text-navy">
        {tr(`هذه المساحة تتطلب دخول ${roleLabelAr}`, `This area requires ${roleLabelEn} access`)}
      </h1>
      <p className="mx-auto mt-2 max-w-sm text-xs leading-6 text-muted-foreground">
        {tr(
          "لا توجد جلسة تجريبية صالحة لهذا الدور. سجّل الدخول من الحساب المخصص للمتابعة؛ لا توجد صلاحيات إنتاجية مرتبطة بهذا الحساب.",
          "No valid demo session exists for this role. Sign in with the dedicated demo account to continue; no production permissions are attached.",
        )}
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <DashButton as="link" href={loginPath}>{tr("تسجيل الدخول", "Sign in")}</DashButton>
        <DashButton as="link" href={homePath} variant="outline">{tr("واجهة المريض", "Patient app")}</DashButton>
      </div>
    </div>
  );
}
