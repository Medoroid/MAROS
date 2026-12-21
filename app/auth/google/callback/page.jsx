"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle, AlertCircle, CheckCircle2, ArrowLeft, ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import { handleGoogleCallback, isHttpMode, routeForRole } from "@/lib/auth/http-session";
import { GoogleLoginButtonEn } from "@/components/google-login-button";

export default function GoogleCallbackPage() {
  const router = useRouter();
  const [status, setStatus] = useState("processing");
  const [error, setError] = useState(null);

  useEffect(() => {
    handleGoogleCallback();

    const onSuccess = (event) => {
      setStatus("success");
      const { role } = event.detail;
      const target = routeForRole(role);
      toast.success("تم تسجيل الدخول عبر Google بنجاح!");
      router.push(target);
      router.refresh();
    };

    const onError = (event) => {
      setStatus("error");
      setError(event.detail.error || "فشل تسجيل الدخول عبر Google.");
      toast.error(event.detail.error || "فشل تسجيل الدخول عبر Google.");
    };

    window.addEventListener("maros-google-success", onSuccess);
    window.addEventListener("maros-google-error", onError);

    return () => {
      window.removeEventListener("maros-google-success", onSuccess);
      window.removeEventListener("maros-google-error", onError);
    };
  }, [router]);

  if (!isHttpMode()) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <ShieldAlert className="size-12 mx-auto text-muted-foreground mb-4" />
          <h2 className="text-xl font-bold text-navy">وضع غير مدعوم</h2>
          <p className="text-sm text-muted-foreground">وضع الاتصال بالباك إند غير مفعّل.</p>
        </div>
      </div>
    );
  }

  if (status === "processing") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <LoaderCircle className="size-12 mx-auto animate-spin text-brand-blue mb-4" />
          <p className="text-sm text-muted-foreground">جاري إتمام تسجيل الدخول عبر Google…</p>
        </div>
      </div>
    );
  }

  if (status === "success") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <div className="mx-auto size-16 rounded-full bg-teal/10 flex items-center justify-center mb-4">
            <CheckCircle2 className="size-8 text-teal" />
          </div>
          <h2 className="text-xl font-bold text-navy">تم تسجيل الدخول</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            جاري التوجيه إلى لوحة التحكم…
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="max-w-md text-center">
        <div className="mx-auto size-16 rounded-full bg-destructive/10 flex items-center justify-center mb-4">
          <AlertCircle className="size-8 text-destructive" />
        </div>
        <h2 className="text-xl font-bold text-navy">فشل تسجيل الدخول عبر Google</h2>
        <p className="mt-2 text-sm text-muted-foreground">{error || "حدث خطأ غير معروف."}</p>
        <div className="mt-6 space-y-3">
          <button
            onClick={() => {
              router.push("/auth/patient/login");
            }}
            className="w-full flex items-center justify-center gap-2 rounded-md border border-brand-blue bg-brand-blue px-4 py-2 text-sm font-medium text-brand-blue hover:bg-brand-blue/90"
          >
            <ArrowLeft className="size-4" /> العودة لتسجيل الدخول
          </button>
        </div>
      </div>
    </div>
  );
}
