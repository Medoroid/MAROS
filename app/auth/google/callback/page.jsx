"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { LoaderCircle, AlertCircle, CheckCircle2, ArrowLeft, ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import { handleGoogleCallback, isHttpMode, routeForRole } from "@/lib/auth/http-session";
import { getAuthErrorMessage } from "@/lib/auth/errors";

export default function GoogleCallbackPage() {
  const router = useRouter();
  const [status, setStatus] = useState("processing");
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;

    (async () => {
      // Always await the unified result: the session is stored (and the
      // maros-google-success event fired) only after /auth/me succeeds.
      const result = await handleGoogleCallback();
      if (!active) return;

      if (result.ok) {
        setStatus("success");
        toast.success("تم تسجيل الدخول عبر Google بنجاح!");
        router.push(routeForRole(result.session.role));
        router.refresh();
        return;
      }

      const message = getAuthErrorMessage(result.error);
      setStatus("error");
      setError(message);
      toast.error(message);
    })();

    return () => {
      active = false;
    };
  }, [router]);

  if (!isHttpMode()) {
    return (
      <div dir="rtl" className="flex min-h-screen items-center justify-center bg-background">
        <div className="text-center">
          <ShieldAlert className="mx-auto mb-4 size-12 text-muted-foreground" />
          <h2 className="text-xl font-bold text-navy">وضع غير مدعوم</h2>
          <p className="text-sm text-muted-foreground">وضع الاتصال بالباك إند غير مفعّل.</p>
        </div>
      </div>
    );
  }

  if (status === "processing") {
    return (
      <div dir="rtl" className="flex min-h-screen items-center justify-center bg-background">
        <div className="text-center">
          <LoaderCircle className="mx-auto mb-4 size-12 animate-spin text-brand-blue" />
          <p className="text-sm text-muted-foreground">جاري إتمام تسجيل الدخول عبر Google…</p>
        </div>
      </div>
    );
  }

  if (status === "success") {
    return (
      <div dir="rtl" className="flex min-h-screen items-center justify-center bg-background">
        <div className="text-center">
          <div className="mx-auto mb-4 flex size-16 items-center justify-center rounded-full bg-teal/10">
            <CheckCircle2 className="size-8 text-teal" />
          </div>
          <h2 className="text-xl font-bold text-navy">تم تسجيل الدخول</h2>
          <p className="mt-2 text-sm text-muted-foreground">جاري التوجيه إلى لوحة التحكم…</p>
        </div>
      </div>
    );
  }

  return (
    <div dir="rtl" className="flex min-h-screen items-center justify-center bg-background p-4">
      <div className="max-w-md text-center">
        <div className="mx-auto mb-4 flex size-16 items-center justify-center rounded-full bg-destructive/10">
          <AlertCircle className="size-8 text-destructive" />
        </div>
        <h2 className="text-xl font-bold text-navy">فشل تسجيل الدخول عبر Google</h2>
        <p className="mt-2 text-sm text-muted-foreground" role="alert">
          {error || "حدث خطأ غير معروف."}
        </p>
        <div className="mt-6 space-y-3">
          <Link
            href="/auth/patient/login"
            className="flex w-full items-center justify-center gap-2 rounded-md border border-brand-blue bg-brand-blue px-4 py-2 text-sm font-medium text-white hover:bg-brand-blue/90"
          >
            <ArrowLeft className="size-4" /> العودة لتسجيل الدخول
          </Link>
          <Link
            href="/auth/google/link"
            className="block text-xs font-semibold text-brand-blue hover:underline"
          >
            الذهاب إلى صفحة ربط الحساب
          </Link>
        </div>
      </div>
    </div>
  );
}
