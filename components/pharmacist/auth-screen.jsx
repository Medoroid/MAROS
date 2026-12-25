"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Building2, LoaderCircle, ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import { usePharmacist } from "./pharmacist-provider";
import { PhButton, PhField, PhInput, PhNotice } from "./ui";
import { friendlyAuthError, forgotPassword, isHttpMode, routeForRole } from "@/lib/auth/http-session";
import { GoogleLoginButton } from "@/components/google-login-button";
import { DemoButtons } from "@/components/auth/DemoButtons";
import { isDemoEnabled } from "@/lib/auth/demo-mode";
import { getGoogleOAuthLandingUrl } from "@/lib/auth/url";

const DEMO_PHARMACIST = { email: "pharmacist@demo.maro", password: "demo1234" };

export function PharmacistAuthScreen({ mode = "login" }) {
  const router = useRouter();
  const { login } = usePharmacist();
  const httpMode = isHttpMode();
  const demoEnabled = isDemoEnabled();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [devLink, setDevLink] = useState(null);
  const isForgot = mode === "forgot";

  async function submit(event) {
    event.preventDefault();
    setError(null);
    setBusy(true);
    try {
      if (isForgot) {
        const result = await forgotPassword(String(email).trim().toLowerCase());
        setDevLink(result?.devResetUrl || null);
        setSent(true);
        return;
      }
      const session = await login(email, password);
      toast.success(httpMode ? "تم تسجيل الدخول بنجاح." : "تم الدخول إلى الحساب التجريبي.");
      // Route by the real backend role (admin cross-portal login supported).
      router.push(httpMode ? routeForRole(session?.role || "pharmacist") : "/pharmacist/dashboard");
    } catch (err) {
      setError(httpMode ? friendlyAuthError(err) : (err?.message ?? "تعذّر إكمال الطلب."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid min-h-screen bg-background lg:grid-cols-[1fr_1.1fr]">
      <div className="flex flex-col justify-center px-6 py-10 md:px-12">
        <div className="mx-auto w-full max-w-sm">
          <div className="mb-8 flex items-center gap-2">
            <span className="grid size-9 place-items-center rounded bg-navy text-primary-foreground">
              <Building2 className="size-5" />
            </span>
            <div>
              <p className="font-brand text-lg font-bold text-navy">MAROS</p>
              <p className="text-[11px] text-muted-foreground">بوابة الصيدلي — وضع تجريبي</p>
            </div>
          </div>
          <h1 className="text-xl font-bold text-navy">{isForgot ? "استعادة كلمة المرور" : "دخول الصيدلي"}</h1>
          <p className="mt-1 text-xs leading-6 text-muted-foreground">
            {isForgot
              ? httpMode
                ? "أدخل بريدك الإلكتروني وسنرسل رابطًا لإعادة تعيين كلمة المرور."
                : "هذه شاشة عرض فقط؛ لا يتم إرسال أي بريد في النسخة التجريبية."
              : httpMode
                ? "سجّل الدخول بحسابك الحقيقي — يُحدد الدور من الخادم ويُوجَّه تلقائيًا."
                : "ادخل بحساب العرض التجريبي لمحاكاة مسار التوريد من الصيدلية إلى المخزن."}
          </p>

          {sent ? (
            <div className="mt-6 space-y-4">
              <PhNotice tone="blue">
                {httpMode
                  ? "تم استلام الطلب. إذا كان البريد مسجلاً لدينا فستصلك رسالة تحتوي على رابط إعادة تعيين كلمة المرور."
                  : "لا يوجد إرسال بريد فعلي. نسخة التجربة تسمح بمتابعة شاشة إعادة التعيين دون خدمة بريد."}
              </PhNotice>
              {devLink && (
                <a href={devLink} className="block rounded border border-brand-blue/40 bg-brand-blue/10 px-3 py-2 text-xs font-bold text-brand-blue">
                  فتح رابط إعادة التعيين (وضع التطوير)
                </a>
              )}
              <PhButton as="link" href="/pharmacist/login" className="w-full">
                العودة إلى الدخول
              </PhButton>
            </div>
          ) : (
            <form onSubmit={submit} className="mt-6 space-y-4">
              <PhField label="البريد الإلكتروني">
                <PhInput
                  type="email"
                  name="email"
                  dir="ltr"
                  autoComplete="username"
                  placeholder={demoEnabled ? "demo@pharmacy.example" : "name@example.com"}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </PhField>
              {!isForgot && (
                <PhField label="كلمة المرور">
                  <PhInput
                    type="password"
                    name="password"
                    dir="ltr"
                    autoComplete="current-password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                </PhField>
              )}
              {error && (
                <p role="alert" className="rounded border border-destructive/30 bg-soft-error px-3 py-2 text-xs font-semibold text-destructive">
                  {error}
                </p>
              )}
              {!isForgot && (
                <DemoButtons
                  inline
                  accounts={[
                    httpMode
                      ? DEMO_PHARMACIST
                      : { email: "demo@pharmacy.example", password: "demo1234" },
                  ]}
                  onFill={(account) => {
                    setEmail(account.email);
                    setPassword(account.password);
                    setError(null);
                  }}
                  buttonLabel="تعبئة بيانات العرض التجريبي"
                />
              )}
              <PhButton type="submit" disabled={busy} className="h-11 w-full">
                {busy ? <LoaderCircle className="size-4 animate-spin" /> : isForgot ? "متابعة" : "تسجيل الدخول"}
              </PhButton>

              {isHttpMode() && !isForgot && (
                <div className="mt-6 space-y-3">
                  <div className="relative">
                    <div className="absolute inset-0 flex items-center">
                      <span className="w-full border-t border-border" />
                    </div>
                    <div className="relative flex justify-center text-xs uppercase tracking-wider text-muted-foreground">
                      <span className="bg-card px-2">أو استمر مع</span>
                    </div>
                  </div>
                  <GoogleLoginButton portal="pharmacist" redirect={getGoogleOAuthLandingUrl()} size="md" />
                </div>
              )}
              <div className="flex items-center justify-between text-xs">
                {isForgot ? (
                  <Link href="/pharmacist/login" className="flex items-center gap-1 font-semibold text-brand-blue">
                    <ArrowLeft className="size-3" /> تسجيل الدخول
                  </Link>
                ) : (
                  <Link href="/pharmacist/forgot-password" className="font-semibold text-brand-blue">
                    نسيت كلمة المرور؟
                  </Link>
                )}
                {!isForgot && (
                  <Link href="/pharmacist/register" className="font-semibold text-brand-blue">
                    إنشاء حساب صيدلي
                  </Link>
                )}
                <Link href="/" className="text-muted-foreground hover:text-navy">
                  واجهة المريض
                </Link>
              </div>
            </form>
          )}

          <div className="mt-8 space-y-2 border-t pt-5 text-[11px] text-muted-foreground">
            <p className="flex items-start gap-2">
              <ShieldAlert className="mt-0.5 size-3.5 shrink-0 text-warning" />
              {httpMode
                ? "الدخول يتم عبر الباك إند الحقيقي، والصلاحيات تُمنح حسب دور الحساب المسجل في قاعدة البيانات."
                : "بيانات الدخول أدناه تجريبية بالكامل ولا تمنح أي صلاحية حقيقية."}
            </p>
            {demoEnabled && (
              <p dir="ltr" className="rounded bg-muted px-2 py-1.5 text-start font-brand">
                {(httpMode ? DEMO_PHARMACIST.email : "demo@pharmacy.example")} / demo1234
              </p>
            )}
          </div>
        </div>
      </div>

      <div className="hidden flex-col justify-between bg-navy p-12 text-white lg:flex">
        <div>
          <p className="font-brand text-sm tracking-wide text-white/60">M.A.R.O.S</p>
          <h2 className="mt-6 max-w-md text-3xl font-bold leading-relaxed">
            من الصيدلية إلى المخزن — في مسار واحد منظم.
          </h2>
          <p className="mt-4 max-w-md text-sm leading-7 text-white/70">
            ابحث في كتالوج المخازن، قارن العروض والخصومات، ثم أنشئ طلب توريد وتابع حالته. كل البيانات هنا تعليمية وهمية.
          </p>
        </div>
        <div className="grid grid-cols-3 gap-3 border-t border-white/10 pt-6 text-xs text-white/70">
          <p>٤٠ دواءً تجريبيًا</p>
          <p>٨ مخازن وهمية</p>
          <p>١٢٠ عرضًا للمراجعة</p>
        </div>
      </div>
    </div>
  );
}
