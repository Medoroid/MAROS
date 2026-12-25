"use client";

import { Suspense, useEffect } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AlertCircle, ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { GoogleLoginButton } from "@/components/google-login-button";
import {
  getAuthErrorMessage,
  oauthErrorParamToCode,
} from "@/lib/auth/errors";
import { getGoogleOAuthLandingUrl } from "@/lib/auth/url";

function GoogleErrorContent() {
  const searchParams = useSearchParams();
  const errorCode = oauthErrorParamToCode(searchParams.get("error"));
  const message = getAuthErrorMessage(errorCode);

  useEffect(() => {
    toast.error(message);
  }, [message]);

  return (
    <div dir="rtl" className="flex min-h-screen items-center justify-center bg-background p-4">
      <div className="max-w-md text-center">
        <div className="mx-auto mb-4 flex size-16 items-center justify-center rounded-full bg-destructive/10">
          <AlertCircle className="size-8 text-destructive" />
        </div>
        <h2 className="text-xl font-bold text-navy">فشل تسجيل الدخول عبر Google</h2>
        <p className="mt-2 text-sm text-muted-foreground" role="alert">
          {message}
        </p>
        <div className="mt-6 space-y-3">
          <Link
            href="/auth/patient/login"
            className="flex w-full items-center justify-center gap-2 rounded-md border border-brand-blue bg-brand-blue px-4 py-2 text-sm font-medium text-white hover:bg-brand-blue/90"
          >
            <ArrowLeft className="size-4" /> العودة لتسجيل الدخول
          </Link>
          <GoogleLoginButton
            portal="patient"
            redirect={getGoogleOAuthLandingUrl()}
            size="md"
          />
        </div>
      </div>
    </div>
  );
}

export default function GoogleErrorPage() {
  return (
    <Suspense fallback={null}>
      <GoogleErrorContent />
    </Suspense>
  );
}
