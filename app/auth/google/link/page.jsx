"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  Link2,
  LoaderCircle,
  Lock,
  Mail,
  ShieldAlert,
} from "lucide-react";
import { toast } from "sonner";
import { Button, Input } from "@/components/ui";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui";
import { Logo } from "@/components/maros";
import {
  completeGooglePendingLink,
  friendlyAuthError,
  getPendingGoogleLink,
  isHttpMode,
  routeForRole,
  startGoogleLogin,
} from "@/lib/auth/http-session";
import { getAuthErrorMessage, AuthErrorCode } from "@/lib/auth/errors";

const PORTAL_LABELS = {
  patient: "بوابة المريض",
  pharmacist: "بوابة الصيدلي",
  warehouse: "بوابة المخزن",
  admin: "لوحة الإدارة",
};

export default function GoogleLinkPage() {
  const router = useRouter();
  const [status, setStatus] = useState("checking");
  const [email, setEmail] = useState("");
  const [portal, setPortal] = useState(undefined);
  const [password, setPassword] = useState("");
  const [error, setError] = useState(null);
  const [session, setSession] = useState(null);
  const loading = status === "linking";

  useEffect(() => {
    let active = true;
    (async () => {
      if (!isHttpMode()) {
        if (active) setStatus("unsupported");
        return;
      }
      try {
        const pending = await getPendingGoogleLink();
        if (!active) return;
        if (!pending) {
          setStatus("missing");
          return;
        }
        setEmail(pending.email || "");
        setPortal(pending.portal || undefined);
        setStatus("ready");
      } catch (err) {
        if (!active) return;
        setError(friendlyAuthError(err));
        setStatus("error");
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  // After a successful link, give the user clear feedback then route by role.
  useEffect(() => {
    if (status !== "success") return undefined;
    const target = routeForRole(session?.role || "patient");
    const timer = setTimeout(() => {
      router.replace(target);
      router.refresh();
    }, 1500);
    return () => clearTimeout(timer);
  }, [status, session, router]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!password) {
      setError("أدخل كلمة مرور الحساب الحالي.");
      return;
    }
    setError(null);
    setStatus("linking");
    try {
      const linked = await completeGooglePendingLink({ email, password });
      setSession(linked);
      setPassword("");
      setStatus("success");
      toast.success("تم ربط حساب Google بنجاح!");
    } catch (err) {
      const message = friendlyAuthError(err);
      setError(message);
      setStatus("ready");
      toast.error(message);
    }
  };

  const continueToDashboard = () => {
    router.replace(routeForRole(session?.role || "patient"));
    router.refresh();
  };

  return (
    <div dir="rtl" className="min-h-screen bg-background">
      <div className="mx-auto max-w-[440px] px-6 py-12 md:py-16">
        <Card>
          <CardHeader className="text-center">
            <Logo className="mx-auto mb-4" />
            <CardTitle className="text-2xl font-bold text-navy">ربط حساب Google</CardTitle>
            {status === "ready" || status === "linking" ? (
              <CardDescription>
                البريد الإلكتروني <strong dir="ltr">{email}</strong> يتطابق مع حساب موجود
                {portal ? ` في ${PORTAL_LABELS[portal] || portal}` : ""}. للتحقق من الملكية،
                أدخل كلمة مرور حسابك ثم أكمل الربط.
              </CardDescription>
            ) : null}
          </CardHeader>

          <CardContent className="space-y-4">
            {(status === "checking" || status === "linking") && !error && (
              <div className="flex flex-col items-center gap-3 py-6 text-center" role="status">
                <LoaderCircle className="size-8 animate-spin text-brand-blue" />
                <p className="text-sm text-muted-foreground">
                  {status === "checking"
                    ? "جارٍ التحقق من طلب ربط الحساب…"
                    : "جارٍ التحقق من كلمة المرور وربط الحساب…"}
                </p>
              </div>
            )}

            {status === "unsupported" && (
              <div className="py-4 text-center">
                <ShieldAlert className="mx-auto mb-3 size-10 text-muted-foreground" />
                <h2 className="text-lg font-bold text-navy">وضع غير مدعوم</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  وضع الاتصال بالباك إند غير مفعّل.
                </p>
              </div>
            )}

            {status === "missing" && (
              <div className="space-y-4 py-2 text-center">
                <ShieldAlert className="mx-auto size-10 text-warning" />
                <div className="space-y-1">
                  <h2 className="text-lg font-bold text-navy">لا يوجد طلب ربط معلّق</h2>
                  <p className="text-sm text-muted-foreground">
                    انتهت صلاحية طلب الربط (10 دقائق) أو لم يبدأ بعد. ابدأ تسجيل الدخول عبر
                    Google من جديد.
                  </p>
                </div>
                <Button
                  type="button"
                  className="w-full"
                  size="lg"
                  onClick={() => startGoogleLogin({ portal: "patient" })}
                >
                  <Link2 className="size-4" /> الربط عبر Google
                </Button>
                <Button asChild variant="outline" className="w-full">
                  <Link href="/auth/patient/login">
                    <ArrowLeft className="size-4" /> العودة لتسجيل الدخول
                  </Link>
                </Button>
              </div>
            )}

            {status === "error" && (
              <div className="space-y-4 py-2 text-center">
                <ShieldAlert className="mx-auto size-10 text-destructive" />
                <div role="alert" className="space-y-1">
                  <h2 className="text-lg font-bold text-navy">تعذّر قراءة طلب الربط</h2>
                  <p className="text-sm text-muted-foreground">
                    {error || getAuthErrorMessage(AuthErrorCode.OAUTH_ERROR)}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  className="w-full"
                  onClick={() => {
                    setError(null);
                    setStatus("checking");
                    window.location.reload();
                  }}
                >
                  إعادة المحاولة
                </Button>
                <Button asChild variant="outline" className="w-full">
                  <Link href="/auth/patient/login">
                    <ArrowLeft className="size-4" /> العودة لتسجيل الدخول
                  </Link>
                </Button>
              </div>
            )}

            {status === "success" && (
              <div className="space-y-4 py-2 text-center" role="status">
                <div className="mx-auto flex size-16 items-center justify-center rounded-full bg-teal/10">
                  <CheckCircle2 className="size-8 text-teal" />
                </div>
                <div className="space-y-1">
                  <h2 className="text-lg font-bold text-navy">تم ربط الحساب بنجاح</h2>
                  <p className="text-sm text-muted-foreground">
                    تم ربط <strong dir="ltr">{email}</strong> بحساب Google وتسجيل دخولك.
                    جارٍ التوجيه إلى {PORTAL_LABELS[portal] || "لوحة التحكم"}…
                  </p>
                </div>
                <Button type="button" className="w-full" size="lg" onClick={continueToDashboard}>
                  متابعة إلى لوحة التحكم
                </Button>
              </div>
            )}

            {(status === "ready" || (status === "linking" && error)) && (
              <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                <Input
                  label="البريد الإلكتروني"
                  type="email"
                  value={email}
                  readOnly
                  placeholder="name@example.com"
                  leftIcon={<Mail className="size-4" />}
                  required
                  disabled
                />
                <div className="relative">
                  <Input
                    label="كلمة مرور الحساب الحالي"
                    type="password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (error) setError(null);
                    }}
                    placeholder="••••••••"
                    leftIcon={<Lock className="size-4" />}
                    autoComplete="current-password"
                    required
                    disabled={loading}
                    error={error || undefined}
                  />
                </div>
                {error && (
                  <div
                    className="flex items-center gap-2 rounded-lg bg-destructive/10 p-3 text-sm text-destructive"
                    role="alert"
                  >
                    <ShieldAlert className="size-4 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}
                <Button type="submit" className="w-full" size="lg" loading={loading} disabled={loading}>
                  {loading ? "جارٍ التحقق والربط…" : "تأكيد الربط عبر Google"}
                </Button>
              </form>
            )}

            {status === "ready" && (
              <div className="mt-2 space-y-3">
                <div className="relative">
                  <div className="absolute inset-0 flex items-center">
                    <span className="w-full border-t border-border" />
                  </div>
                  <div className="relative flex justify-center text-xs uppercase tracking-wider text-muted-foreground">
                    <span className="bg-card px-2">أو إلغاء والعودة</span>
                  </div>
                </div>
                <Button asChild variant="outline" className="w-full" disabled={loading}>
                  <Link href="/auth/patient/login">
                    <ArrowLeft className="size-4" /> إلغاء الربط وتسجيل الدخول التقليدي
                  </Link>
                </Button>
              </div>
            )}
          </CardContent>

          <CardContent className="p-4 pt-0">
            <p className="text-center text-[11px] text-muted-foreground">
              الربط لا يغير دور حسابك في النظام. لا يمكن إنشاء حسابات مسؤولي النظام (Admin) عبر
              Google.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
