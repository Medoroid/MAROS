"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, LoaderCircle, ShieldAlert, Warehouse } from "lucide-react";
import { toast } from "sonner";
import { DashboardLocaleProvider, LocaleToggle, useDashboardLocale } from "./locale";
import { DashButton, DashField, DashInput, DashNotice } from "./ui";
import {
  friendlyAuthError,
  isHttpMode,
  passwordPolicyOk,
  passwordStrength,
  register as httpRegister,
  routeForRole,
} from "@/lib/auth/http-session";

const STRENGTH_LABELS = ["ضعيفة جدًا", "ضعيفة", "متوسطة", "جيدة", "قوية"];

/**
 * Public warehouse registration — creates a real backend account
 * (portal=warehouse → role warehouse_manager assigned by the server).
 */
function WarehouseRegisterInner() {
  const router = useRouter();
  const { tr } = useDashboardLocale();
  const httpMode = isHttpMode();
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
    warehouseName: "",
    city: "",
    address: "",
  });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const set = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target.value }));

  async function submit(event) {
    event.preventDefault();
    setError(null);

    if (form.fullName.trim().length < 2) return setError(tr("اكتب اسمك الثنائي على الأقل.", "Enter your full name."));
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()))
      return setError(tr("اكتب بريدًا إلكترونيًا صحيحًا.", "Enter a valid email address."));
    if (!passwordPolicyOk(form.password))
      return setError(tr("كلمة المرور: 8 أحرف على الأقل وتشمل حرفًا ورقمًا.", "Password: at least 8 characters with a letter and a digit."));
    if (form.password !== form.confirmPassword)
      return setError(tr("كلمتا المرور غير متطابقتين.", "Passwords do not match."));
    if (form.warehouseName.trim().length < 2) return setError(tr("اكتب اسم المخزن.", "Enter the warehouse name."));
    if (form.city.trim().length < 2) return setError(tr("اكتب المدينة.", "Enter the city."));
    if (form.address.trim().length < 3) return setError(tr("اكتب العنوان.", "Enter the address."));

    if (!httpMode) {
      setError(
        tr(
          "التسجيل الحقيقي متاح عند تشغيل وضع الاتصال بالباك إند (NEXT_PUBLIC_DATA_MODE=http).",
          "Real registration requires the backend mode (NEXT_PUBLIC_DATA_MODE=http).",
        ),
      );
      return;
    }

    setBusy(true);
    try {
      const user = await httpRegister({
        fullName: form.fullName.trim(),
        email: form.email.trim().toLowerCase(),
        password: form.password,
        phone: form.phone.trim() || undefined,
        portal: "warehouse",
        warehouseName: form.warehouseName.trim(),
        city: form.city.trim(),
        address: form.address.trim(),
      });
      toast.success(tr("تم إنشاء حساب المخزن بنجاح!", "Warehouse account created!"));
      router.push(routeForRole(user.role));
      router.refresh();
    } catch (err) {
      setError(friendlyAuthError(err));
    } finally {
      setBusy(false);
    }
  }

  const strength = passwordStrength(form.password);
  const strengthColor = ["bg-destructive", "bg-destructive", "bg-warning", "bg-brand-blue", "bg-teal"][strength];

  return (
    <div className="grid min-h-screen bg-background lg:grid-cols-[1fr_1.1fr]">
      <div className="flex flex-col justify-center px-6 py-10 md:px-12">
        <div className="mx-auto w-full max-w-sm">
          <div className="mb-8 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="grid size-9 place-items-center rounded bg-navy text-primary-foreground">
                <Warehouse className="size-5" />
              </span>
              <div>
                <p className="font-brand text-lg font-bold text-navy">MAROS</p>
                <p className="text-[11px] text-muted-foreground">{tr("بوابة المخزن — تسجيل حساب جديد", "Warehouse portal — new account")}</p>
              </div>
            </div>
            <LocaleToggle />
          </div>

          <h1 className="text-xl font-bold text-navy">{tr("إنشاء حساب مخزن", "Create warehouse account")}</h1>
          <p className="mt-1 text-xs leading-6 text-muted-foreground">
            {tr(
              "سجّل مخزنك وابدأ في استقبال طلبات الصيدليات وإدارة الكتالوج. يُنشأ الحساب بدور «مدير مخزن» يحدده الخادم.",
              "Register your warehouse and start receiving pharmacy orders. The server assigns the warehouse_manager role.",
            )}
          </p>

          {!httpMode && (
            <div className="mt-6">
              <DashNotice tone="amber">
                {tr(
                  "التسجيل الحقيقي يحتاج تشغيل الباك إند. في النسخة التجريبية يمكنك الدخول بحساب العرض الموثق.",
                  "Real registration requires the backend. In the demo you can sign in with the documented demo account.",
                )}
              </DashNotice>
              <DashButton as="link" href="/warehouse/login" className="mt-4 w-full">
                {tr("الذهاب لتسجيل الدخول", "Go to sign in")}
              </DashButton>
            </div>
          )}

          {httpMode && (
            <form onSubmit={submit} className="mt-6 space-y-4">
              <DashField label={tr("الاسم بالكامل", "Full name")}>
                <DashInput
                  name="fullName"
                  autoComplete="name"
                  placeholder={tr("مثال: أحمد محمود", "e.g. Ahmed Mahmoud")}
                  value={form.fullName}
                  onChange={set("fullName")}
                  required
                  disabled={busy}
                />
              </DashField>
              <DashField label={tr("البريد الإلكتروني", "Email")}>
                <DashInput
                  type="email"
                  name="email"
                  dir="ltr"
                  autoComplete="username"
                  placeholder="name@example.com"
                  value={form.email}
                  onChange={set("email")}
                  required
                  disabled={busy}
                />
              </DashField>
              <DashField label={tr("رقم الهاتف (اختياري)", "Phone (optional)")}>
                <DashInput
                  type="tel"
                  name="phone"
                  dir="ltr"
                  autoComplete="tel"
                  placeholder="01xxxxxxxxx"
                  value={form.phone}
                  onChange={set("phone")}
                  disabled={busy}
                />
              </DashField>

              <DashField label={tr("اسم المخزن", "Warehouse name")}>
                <DashInput
                  name="warehouseName"
                  placeholder={tr("مثال: مخزن النور", "e.g: El-Nour Warehouse")}
                  value={form.warehouseName}
                  onChange={set("warehouseName")}
                  required
                  disabled={busy}
                />
              </DashField>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <DashField label={tr("المدينة", "City")}>
                  <DashInput
                    name="city"
                    placeholder={tr("مثال: القاهرة", "e.g: Cairo")}
                    value={form.city}
                    onChange={set("city")}
                    required
                    disabled={busy}
                  />
                </DashField>
                <DashField label={tr("العنوان", "Address")}>
                  <DashInput
                    name="address"
                    placeholder={tr("الشارع والحي", "Street and district")}
                    value={form.address}
                    onChange={set("address")}
                    required
                    disabled={busy}
                  />
                </DashField>
              </div>

              <DashField label={tr("كلمة المرور", "Password")}>
                <DashInput
                  type="password"
                  name="password"
                  dir="ltr"
                  autoComplete="new-password"
                  placeholder={tr("8 أحرف على الأقل مع حرف ورقم", "8+ characters with a letter and a digit")}
                  value={form.password}
                  onChange={set("password")}
                  required
                  disabled={busy}
                />
              </DashField>
              {form.password && (
                <div className="space-y-1" aria-live="polite">
                  <div className="flex gap-1" role="presentation">
                    {[1, 2, 3, 4].map((step) => (
                      <span
                        key={step}
                        className={`h-1.5 flex-1 rounded-full bg-muted ${strength >= step ? strengthColor : ""}`}
                      />
                    ))}
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    {tr("قوة كلمة المرور", "Password strength")}: <span className="font-semibold">{STRENGTH_LABELS[strength]}</span>
                    {strength < 4 && " — 8 أحرف على الأقل مع حرف ورقم"}
                  </p>
                </div>
              )}
              <DashField label={tr("تأكيد كلمة المرور", "Confirm password")}>
                <DashInput
                  type="password"
                  name="confirmPassword"
                  dir="ltr"
                  autoComplete="new-password"
                  placeholder={tr("أعد كتابة كلمة المرور", "Re-enter the password")}
                  value={form.confirmPassword}
                  onChange={set("confirmPassword")}
                  required
                  disabled={busy}
                />
              </DashField>

              {error && (
                <p role="alert" className="rounded border border-destructive/30 bg-soft-error px-3 py-2 text-xs font-semibold text-destructive">
                  {error}
                </p>
              )}

              <DashButton type="submit" disabled={busy} className="h-11 w-full">
                {busy ? <LoaderCircle className="size-4 animate-spin" /> : tr("إنشاء الحساب", "Create account")}
              </DashButton>

              <div className="flex items-center justify-between gap-2 text-xs">
                <Link href="/warehouse/login" className="flex items-center gap-1 font-semibold text-brand-blue">
                  <ArrowLeft className="size-3" /> {tr("تسجيل الدخول", "Sign in")}
                </Link>
                <Link href="/role" className="text-muted-foreground hover:text-navy">
                  {tr("اختيار الدور", "Choose role")}
                </Link>
              </div>
            </form>
          )}

          <div className="mt-8 space-y-2 border-t pt-5 text-[11px] text-muted-foreground">
            <p className="flex items-start gap-2">
              <ShieldAlert className="mt-0.5 size-3.5 shrink-0 text-warning" />
              {tr(
                "الدور يُحدَّد من الخادم حسب نوع التسجيل — لا يمكن إرسال دور آخر من الواجهة.",
                "The role is decided by the server from the registration type — it can never be sent by the client.",
              )}
            </p>
          </div>
        </div>
      </div>

      <div className="hidden flex-col justify-between bg-navy p-12 text-white lg:flex">
        <div>
          <p className="font-brand text-sm tracking-wide text-white/60">M.A.R.O.S</p>
          <h2 className="mt-6 max-w-md text-3xl font-bold leading-relaxed">
            {tr("مخزنك يبدأ من هنا — كتالوج وطلبات في مكان واحد.", "Your warehouse starts here — catalogue and orders in one place.")}
          </h2>
          <p className="mt-4 max-w-md text-sm leading-7 text-white/70">
            {tr(
              "أضف مخزنك إلى المنصة، استقبل طلبات الصيدليات، وأدر المخزون والعروض والشحنات بسهولة.",
              "Add your warehouse to the platform, receive pharmacy orders, and manage stock, offers and shipments.",
            )}
          </p>
        </div>
        <div className="grid grid-cols-3 gap-3 border-t border-white/10 pt-6 text-xs text-white/70">
          <p>{tr("حساب حقيقي ومؤمّن", "Real secured account")}</p>
          <p>{tr("صلاحيات حسب الدور", "Role-based permissions")}</p>
          <p>{tr("جلسة قصيرة العمر", "Short-lived session")}</p>
        </div>
      </div>
    </div>
  );
}

export function WarehouseRegisterScreen() {
  return (
    <DashboardLocaleProvider className="min-h-screen bg-background">
      <WarehouseRegisterInner />
    </DashboardLocaleProvider>
  );
}
