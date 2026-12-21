"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, ArrowLeft } from "lucide-react";
import { ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import { GoogleLoginButtonEn } from "@/components/google-login-button";

export default function GoogleErrorPage() {
  const router = useRouter();
  const params = typeof window !== "undefined" ? new URLSearchParams(window.location.search) : null;
  const errFromUrl = params ? (params.get("error") || "oauth_error") : null;
  const [error, setError] = useState(errFromUrl);

  useEffect(() => {
    if (errFromUrl) {
      toast.error(errFromUrl);
    }
  }, [errFromUrl]);

  const errorMessages = {
    invalid_state: "طلب OAuth غير صالح (انتهت صلاحية الجلسة أو تلاعب فيها).",
    missing_code_or_state: "رد ناقص من موفر المصادقة.",
    token_exchange_failed: "فشل في استبدال رمز التفويض برموز الدخول.",
    id_token_verification_failed: "فشل في التحقق من هوية Google.",
    no_id_token_payload: "لا تحتوي استجابة Google على بيانات هوية صالحة.",
    unverified_email: "بريد إلكتروني غير موثق من Google.",
    account_inactive: "الحساب غير نشط أو موقوف.",
    missing_tokens: "لم تصل رموز الدخول من الخادم.",
    provider_error: "حدث خطأ في موفر المصادقة Google.",
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="max-w-md text-center">
        <div className="mx-auto size-16 rounded-full bg-destructive/10 flex items-center justify-center mb-4">
          <AlertCircle className="size-8 text-destructive" />
        </div>
        <h2 className="text-xl font-bold text-navy">فشل تسجيل الدخول عبر Google</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          {errorMessages[error] || error || "حدث خطأ غير معروف."}
        </p>
        <div className="mt-6 space-y-3">
          <button
            onClick={() => {
              router.push("/auth/patient/login");
            }}
            className="w-full flex items-center justify-center gap-2 rounded-md border border-brand-blue bg-brand-blue px-4 py-2 text-sm font-medium text-brand-blue hover:bg-brand-blue/90"
          >
            <ArrowLeft className="size-4" /> العودة لتسجيل الدخول
          </button>
          <GoogleLoginButtonEn portal="patient" redirect={`${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/auth/google/callback`} size="md" />
        </div>
      </div>
    </div>
  );
}
