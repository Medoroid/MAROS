"use client";

import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { PhButton } from "./ui";

/** Shown inside the pharmacist shell when the demo session is absent. */
export function UnauthorizedScreen() {
  return (
    <div className="mx-auto max-w-lg border bg-card px-6 py-14 text-center">
      <span className="mx-auto grid size-12 place-items-center rounded bg-soft-warning text-warning">
        <ShieldAlert className="size-6" />
      </span>
      <h1 className="mt-5 text-lg font-bold text-navy">هذه المساحة تتطلب دخول الصيدلي</h1>
      <p className="mx-auto mt-2 max-w-sm text-xs leading-6 text-muted-foreground">
        أنت تتصفح مساحة توريد الصيدليات دون جلسة تجريبية. سجّل الدخول بحساب العرض للمتابعة — لا توجد صلاحيات حقيقية مرتبطة بهذا الحساب.
      </p>
      <div className="mt-6 flex justify-center gap-2">
        <PhButton as="link" href="/pharmacist/login">دخول الصيدلي</PhButton>
        <PhButton as="link" href="/" variant="outline">واجهة المريض</PhButton>
      </div>
    </div>
  );
}
