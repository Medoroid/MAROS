"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, LoaderCircle, ShieldAlert, Store, Warehouse } from "lucide-react";
import { toast } from "sonner";
import { DashboardLocaleProvider, LocaleToggle, useDashboardLocale } from "./locale";
import { DashButton, DashField, DashInput, DashNotice } from "./ui";
import { getDemoAccountsForMode, getRoleSession, loginRole, safeRedirect } from "@/lib/auth/role-session";
import { friendlyAuthError, forgotPassword, isHttpMode, routeForRole } from "@/lib/auth/http-session";
import { GoogleLoginButton } from "@/components/google-login-button";

function RoleAuthScreenInner({
  scope,
  mode = "login",
  loginPath,
  forgotPath,
  basePath,
  roleLabel,
  titleAr,
  titleEn,
  subtitleAr,
  subtitleEn,
  highlights = [],
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { tr } = useDashboardLocale();
  const httpMode = isHttpMode();
  const accounts = getDemoAccountsForMode(scope);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [devLink, setDevLink] = useState(null);
  const isForgot = mode === "forgot";
  const RoleIcon = scope === "warehouse" ? Warehouse : ShieldAlert;

  useEffect(() => {
    if (getRoleSession(scope)) router.replace(`${basePath}/dashboard`);
  }, [scope, router, basePath]);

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
      const session = await loginRole(scope, email, password);
      if (httpMode) {
        // The backend decides the real role; route accordingly (admin cross-portal login).
        toast.success(tr("تم تسجيل الدخول بنجاح.", "Signed in successfully."));
        router.replace(routeForRole(session.backendRole || session.role));
        return session;
      }
      toast.success(tr("تم الدخول إلى الحساب التجريبي.", "Signed in to the demo account."));
      router.replace(safeRedirect(searchParams.get("redirect"), basePath));
      return session;
    } catch (err) {
      setError(httpMode ? friendlyAuthError(err) : (err?.message ?? tr("تعذّر إكمال الطلب.", "The request could not be completed.")));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid min-h-screen bg-background lg:grid-cols-[1fr_1.1fr]">
      <div className="flex flex-col justify-center px-6 py-10 md:px-12">
        <div className="mx-auto w-full max-w-sm">
          <div className="mb-8 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="grid size-9 place-items-center rounded bg-navy text-primary-foreground">
                <RoleIcon className="size-5" />
              </span>
              <div>
                <p className="font-brand text-lg font-bold text-navy">MAROS</p>
                <p className="text-[11px] text-muted-foreground">{roleLabel}</p>
              </div>
            </div>
            <LocaleToggle />
          </div>
          <h1 className="text-xl font-bold text-navy">
            {isForgot ? tr("استعادة كلمة المرور", "Password recovery") : tr(titleAr, titleEn)}
          </h1>
          <p className="mt-1 text-xs leading-6 text-muted-foreground">
            {isForgot
              ? httpMode
                ? tr(
                    "أدخل بريدك الإلكتروني وسنرسل رابطًا لإعادة تعيين كلمة المرور.",
                    "Enter your email and we will send a password reset link.",
                  )
                : tr("هذه شاشة عرض فقط؛ لا يوجد إرسال بريد في النسخة التجريبية.", "Display-only screen; no email is sent in the demo.")
              : httpMode
                ? tr("سجّل الدخول بحسابك الحقيقي — يُحدد الدور من الخادم ويُوجَّه تلقائيًا.", "Sign in with your real account — the role is decided by the server.")
                : tr(subtitleAr, subtitleEn)}
          </p>

          {sent ? (
            <div className="mt-6 space-y-4">
              <DashNotice tone="blue">
                {httpMode
                  ? tr(
                      "تم استلام الطلب. إذا كان البريد مسجلاً لدينا فستصلك رسالة تحتوي على رابط إعادة تعيين كلمة المرور.",
                      "Request received. If the email is registered you will receive a password reset link.",
                    )
                  : tr(
                      "لا يوجد إرسال بريد فعلي. هذه المحاكاة تؤكد وصول الطلب فقط، وكلمة المرور التجريبية الموثقة تبقى كما هي.",
                      "No email is actually sent. This simulation only acknowledges the request; the documented demo password remains unchanged.",
                    )}
              </DashNotice>
              {devLink && (
                <a href={devLink} className="block rounded border border-brand-blue/40 bg-brand-blue/10 px-3 py-2 text-xs font-bold text-brand-blue">
                  {tr("فتح رابط إعادة التعيين (وضع التطوير)", "Open reset link (dev mode)")}
                </a>
              )}
              <DashButton as="link" href={loginPath} className="w-full">
                {tr("العودة إلى الدخول", "Back to sign in")}
              </DashButton>
            </div>
          ) : (
            <form onSubmit={submit} className="mt-6 space-y-4">
              <DashField label={tr("البريد الإلكتروني", "Email")}>
                <DashInput
                  type="email"
                  name="email"
                  dir="ltr"
                  autoComplete="username"
                  placeholder={accounts[0]?.email ?? "demo@demo.maro"}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </DashField>
              {!isForgot && (
                <DashField label={tr("كلمة المرور", "Password")}>
                  <DashInput
                    type="password"
                    name="password"
                    dir="ltr"
                    autoComplete="current-password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                </DashField>
              )}
              {error && (
                <p role="alert" className="rounded border border-destructive/30 bg-soft-error px-3 py-2 text-xs font-semibold text-destructive">
                  {error}
                </p>
              )}
              {!isForgot && (
                <div className="space-y-1.5 rounded border bg-muted/30 p-2" aria-label={tr("حسابات العرض التجريبي", "Demo accounts")}>
                  <p className="text-[10px] font-bold text-muted-foreground">{tr("حسابات العرض التجريبي", "Demo accounts")}</p>
                  {accounts.map((account) => (
                    <button
                      key={account.email}
                      type="button"
                      onClick={() => {
                        setEmail(account.email);
                        setPassword(account.password);
                        setError(null);
                      }}
                      className="flex w-full items-center justify-between gap-2 rounded px-2 py-1.5 text-start text-[11px] hover:bg-card"
                    >
                      <span>
                        <span className="block font-bold text-navy">{tr(account.title, account.titleEn ?? account.title)}</span>
                        <span className="block text-muted-foreground" dir="ltr">{account.email}</span>
                      </span>
                      <span className="rounded border px-1.5 py-0.5 text-[10px] text-muted-foreground">{tr("تعبئة", "Fill")}</span>
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      const first = accounts[0];
                      if (!first) return;
                      setEmail(first.email);
                      setPassword(first.password);
                      setError(null);
                    }}
                    className="mt-1 text-[11px] font-bold text-brand-blue hover:underline"
                  >
                    {tr("تعبئة بيانات العرض التجريبي", "Fill demo credentials")}
                  </button>
                </div>
              )}
              <DashButton type="submit" disabled={busy} className="h-11 w-full">
                {busy ? (
                  <LoaderCircle className="size-4 animate-spin" />
                ) : isForgot ? (
                  httpMode ? tr("متابعة", "Continue") : tr("متابعة (تجريبي)", "Continue (demo)")
                ) : (
                  tr("تسجيل الدخول", "Sign in")
                )}
              </DashButton>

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
                  <GoogleLoginButton portal={scope === "admin" ? "admin" : scope} redirect={`${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/auth/google/callback`} size="md" />
                </div>
              )}
              <div className="flex items-center justify-between gap-2 text-xs">
                {isForgot ? (
                  <Link href={loginPath} className="flex items-center gap-1 font-semibold text-brand-blue">
                    <ArrowLeft className="size-3" /> {tr("تسجيل الدخول", "Sign in")}
                  </Link>
                ) : (
                  <Link href={forgotPath} className="font-semibold text-brand-blue">
                    {tr("نسيت كلمة المرور؟", "Forgot password?")}
                  </Link>
                )}
                {!isForgot && httpMode && scope === "warehouse" && (
                  <Link href={`${basePath}/register`} className="font-semibold text-brand-blue">
                    {tr("إنشاء حساب مخزن", "Create warehouse account")}
                  </Link>
                )}
                <Link href="/" className="text-muted-foreground hover:text-navy">
                  {tr("واجهة المريض", "Patient app")}
                </Link>
              </div>
            </form>
          )}

          <div className="mt-8 space-y-2 border-t pt-5 text-[11px] text-muted-foreground">
            <p className="flex items-start gap-2">
              <ShieldAlert className="mt-0.5 size-3.5 shrink-0 text-warning" />
              {httpMode
                ? tr(
                    "الدخول يتم عبر الباك إند الحقيقي، والصلاحيات تُمنح حسب دور الحساب المسجل في قاعدة البيانات.",
                    "Sign-in goes through the real backend; permissions follow the account role stored in the database.",
                  )
                : tr(
                    "بيانات الدخول تجريبية بالكامل ولا تمنح أي صلاحية إنتاجية. الجلسة معزولة داخل هذا النطاق فقط.",
                    "These credentials are demo-only and grant no production access. The session is isolated to this portal scope.",
                  )}
            </p>
            {accounts.length > 0 && (
              <p dir="ltr" className="rounded bg-muted px-2 py-1.5 text-start font-brand">
                {accounts.map((a) => a.email).join(" / ")} · demo1234
              </p>
            )}
          </div>
        </div>
      </div>

      <div className="hidden flex-col justify-between bg-navy p-12 text-white lg:flex">
        <div>
          <p className="font-brand text-sm tracking-wide text-white/60">M.A.R.O.S</p>
          <h2 className="mt-6 max-w-md text-3xl font-bold leading-relaxed">{tr(titleAr, titleEn)}</h2>
          <p className="mt-4 max-w-md text-sm leading-7 text-white/70">{tr(subtitleAr, subtitleEn)}</p>
        </div>
        <div className="grid grid-cols-3 gap-3 border-t border-white/10 pt-6 text-xs text-white/70">
          {highlights.map((item) => (
            <p key={item.ar}>{tr(item.ar, item.en)}</p>
          ))}
        </div>
      </div>
    </div>
  );
}

export function RoleAuthScreen(props) {
  return (
    <DashboardLocaleProvider className="min-h-screen bg-background">
      <RoleAuthScreenInner {...props} />
    </DashboardLocaleProvider>
  );
}
