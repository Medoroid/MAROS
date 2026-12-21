"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Building2, LoaderCircle, ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import { PhButton, PhField, PhInput, PhNotice } from "./ui";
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
 * Public pharmacist registration — creates a real backend account
 * (portal=pharmacist). The role is assigned by the server, never by the form.
 */
export function PharmacistRegisterScreen() {
  const router = useRouter();
  const httpMode = isHttpMode();
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
    pharmacyName: "",
    city: "",
    address: "",
  });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const set = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target.value }));

  async function submit(event) {
    event.preventDefault();
    setError(null);

    if (form.fullName.trim().length < 2) return setError("اكتب اسمك الثنائي على الأقل.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) return setError("اكتب بريدًا إلكترونيًا صحيحًا.");
    if (!passwordPolicyOk(form.password)) return setError("كلمة المرور: 8 أحرف على الأقل وتشمل حرفًا ورقمًا.");
    if (form.password !== form.confirmPassword) return setError("كلمتا المرور غير متطابقتين.");
    if (form.pharmacyName.trim().length < 2) return setError("اكتب اسم الصيدلية.");
    if (form.city.trim().length < 2) return setError("اكتب المدينة.");
    if (form.address.trim().length < 3) return setError("اكتب العنوان.");

    if (!httpMode) {
      setError("التسجيل الحقيقي متاح عند تشغيل وضع الاتصال بالباك إند (NEXT_PUBLIC_DATA_MODE=http).");
      return;
    }

    setBusy(true);
    try {
      const user = await httpRegister({
        fullName: form.fullName.trim(),
        email: form.email.trim().toLowerCase(),
        password: form.password,
        phone: form.phone.trim() || undefined,
        portal: "pharmacist",
        pharmacyName: form.pharmacyName.trim(),
        city: form.city.trim(),
        address: form.address.trim(),
      });
      toast.success("تم إنشاء حساب الصيدلي بنجاح!");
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
          <div className="mb-8 flex items-center gap-2">
            <span className="grid size-9 place-items-center rounded bg-navy text-primary-foreground">
              <Building2 className="size-5" />
            </span>
            <div>
              <p className="font-brand text-lg font-bold text-navy">MAROS</p>
              <p className="text-[11px] text-muted-foreground">بوابة الصيدلي — تسجيل حساب جديد</p>
            </div>
          </div>

          <h1 className="text-xl font-bold text-navy">إنشاء حساب صيدلي</h1>
          <p className="mt-1 text-xs leading-6 text-muted-foreground">
            سجّل صيدليتك وابدأ في إدارة المخزون وإنشاء طلبات التوريد. يُنشأ الحساب بدور «صيدلي» يحدده الخادم.
          </p>

          {!httpMode && (
            <div className="mt-6">
              <PhNotice tone="amber">
                التسجيل الحقيقي يحتاج تشغيل الباك إند. في النسخة التجريبية يمكنك الدخول بحساب العرض الموثق.
              </PhNotice>
              <PhButton as="link" href="/pharmacist/login" className="mt-4 w-full">
                الذهاب لتسجيل الدخول
              </PhButton>
            </div>
          )}

          {httpMode && (
            <form onSubmit={submit} className="mt-6 space-y-4">
              <PhField label="الاسم بالكامل">
                <PhInput
                  name="fullName"
                  autoComplete="name"
                  placeholder="مثال: أحمد محمود"
                  value={form.fullName}
                  onChange={set("fullName")}
                  required
                  disabled={busy}
                />
              </PhField>
              <PhField label="البريد الإلكتروني">
                <PhInput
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
              </PhField>
              <PhField label="رقم الهاتف (اختياري)">
                <PhInput
                  type="tel"
                  name="phone"
                  dir="ltr"
                  autoComplete="tel"
                  placeholder="01xxxxxxxxx"
                  value={form.phone}
                  onChange={set("phone")}
                  disabled={busy}
                />
              </PhField>

              <PhField label="اسم الصيدلية">
                <PhInput
                  name="pharmacyName"
                  placeholder="مثال: صيدلية الشفاء"
                  value={form.pharmacyName}
                  onChange={set("pharmacyName")}
                  required
                  disabled={busy}
                />
              </PhField>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <PhField label="المدينة">
                  <PhInput
                    name="city"
                    placeholder="مثال: القاهرة"
                    value={form.city}
                    onChange={set("city")}
                    required
                    disabled={busy}
                  />
                </PhField>
                <PhField label="العنوان">
                  <PhInput
                    name="address"
                    placeholder="الشارع والحي"
                    value={form.address}
                    onChange={set("address")}
                    required
                    disabled={busy}
                  />
                </PhField>
              </div>

              <PhField label="كلمة المرور">
                <PhInput
                  type="password"
                  name="password"
                  dir="ltr"
                  autoComplete="new-password"
                  placeholder="8 أحرف على الأقل مع حرف ورقم"
                  value={form.password}
                  onChange={set("password")}
                  required
                  disabled={busy}
                />
              </PhField>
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
                    قوة كلمة المرور: <span className="font-semibold">{STRENGTH_LABELS[strength]}</span>
                    {strength < 4 && " — 8 أحرف على الأقل مع حرف ورقم"}
                  </p>
                </div>
              )}
              <PhField label="تأكيد كلمة المرور">
                <PhInput
                  type="password"
                  name="confirmPassword"
                  dir="ltr"
                  autoComplete="new-password"
                  placeholder="أعد كتابة كلمة المرور"
                  value={form.confirmPassword}
                  onChange={set("confirmPassword")}
                  required
                  disabled={busy}
                />
              </PhField>

              {error && (
                <p role="alert" className="rounded border border-destructive/30 bg-soft-error px-3 py-2 text-xs font-semibold text-destructive">
                  {error}
                </p>
              )}

              <PhButton type="submit" disabled={busy} className="h-11 w-full">
                {busy ? <LoaderCircle className="size-4 animate-spin" /> : "إنشاء الحساب"}
              </PhButton>

              <div className="flex items-center justify-between text-xs">
                <Link href="/pharmacist/login" className="flex items-center gap-1 font-semibold text-brand-blue">
                  <ArrowLeft className="size-3" /> تسجيل الدخول
                </Link>
                <Link href="/role" className="text-muted-foreground hover:text-navy">
                  اختيار الدور
                </Link>
              </div>
            </form>
          )}

          <div className="mt-8 space-y-2 border-t pt-5 text-[11px] text-muted-foreground">
            <p className="flex items-start gap-2">
              <ShieldAlert className="mt-0.5 size-3.5 shrink-0 text-warning" />
              الدور يُحدَّد من الخادم حسب نوع التسجيل — لا يمكن إرسال دور آخر من الواجهة.
            </p>
          </div>
        </div>
      </div>

      <div className="hidden flex-col justify-between bg-navy p-12 text-white lg:flex">
        <div>
          <p className="font-brand text-sm tracking-wide text-white/60">M.A.R.O.S</p>
          <h2 className="mt-6 max-w-md text-3xl font-bold leading-relaxed">
            صيدليتك تبدأ من هنا — مخزون وتوريد في مكان واحد.
          </h2>
          <p className="mt-4 max-w-md text-sm leading-7 text-white/70">
            أضف صيدليتك إلى المنصة، استقبل عروض المخازن، وتابع طلبات التوريد والشحنات لحظة بلحظة.
          </p>
        </div>
        <div className="grid grid-cols-3 gap-3 border-t border-white/10 pt-6 text-xs text-white/70">
          <p>حساب حقيقي ومؤمّن</p>
          <p>صلاحيات حسب الدور</p>
          <p>جلسة قصيرة العمر</p>
        </div>
      </div>
    </div>
  );
}
