"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff, Mail, Lock, AlertCircle, CheckCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui";
import { Input } from "@/components/ui";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui";
import { Logo } from "@/components/maros";
import { cn } from "@/lib/utils";
import { mockAuthService } from "@/lib/auth/auth-service";
import { mockPatientService } from "@/services/mock/patient.service";
import { friendlyAuthError, isHttpMode, routeForRole } from "@/lib/auth/http-session";
import { GoogleLoginButton } from "@/components/google-login-button";

const DEMO_CREDS = {
  email: "patient@demo.maro",
  password: "demo1234",
};

export default function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectParam = searchParams.get("next") || searchParams.get("redirect");
  const redirect = redirectParam?.startsWith("/patient/") ? redirectParam : "/patient/dashboard";
  const httpMode = isHttpMode();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [filled, setFilled] = useState(false);

  const validate = () => {
    const newErrors = {};
    if (!email.trim()) newErrors.email = "البريد الإلكتروني مطلوب";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) newErrors.email = "بريد إلكتروني غير صحيح";
    if (!password) newErrors.password = "كلمة المرور مطلوبة";
    else if (password.length < 4) newErrors.password = "كلمة المرور قصيرة جداً";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const fillDemo = () => {
    setEmail(DEMO_CREDS.email);
    setPassword(DEMO_CREDS.password);
    setFilled(true);
    setErrors({});
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);
    try {
      const session = await mockAuthService.login("patient", email, password);
      if (session.role === "patient") {
        // Seed/refresh the local patient profile for this account (patient
        // business APIs do not exist yet — documented mock fallback).
        await mockPatientService.ensureProfileForSession(session);
      }
      if (httpMode) {
        // The backend decides the real role — an admin signing in here is
        // routed to the Admin dashboard, not the patient portal.
        toast.success("تم تسجيل الدخول بنجاح!");
        router.push(session.role === "patient" ? redirect : routeForRole(session.role));
        router.refresh();
        return;
      }
      toast.success("مرحباً بك في بوابة المريض!");
      router.push(redirect);
      router.refresh();
    } catch (error) {
      const message = httpMode ? friendlyAuthError(error) : error.message;
      toast.error(message);
      setErrors({ form: message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="text-center mb-8">
        <Logo />
      </div>

      <Card>
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 size-14 rounded-xl bg-navy flex items-center justify-center">
            <span className="text-2xl">👤</span>
          </div>
          <CardTitle className="text-2xl">تسجيل دخول المريض</CardTitle>
          <CardDescription>
            أدخل بياناتك للوصول إلى بوابة البحث عن الأدوية والطلبات
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="rounded-lg bg-teal/10 border border-teal/20 p-4">
            <div className="flex items-center gap-2 text-teal mb-2">
              <span className="size-5">✓</span>
              <span className="font-semibold">حساب تجريبي جاهز</span>
            </div>
            <p className="text-sm text-teal/80 mb-3">
              اضغط الزر أدناه لملء بيانات الدخول التجريبية تلقائياً
            </p>
            <Button variant="outline" className="w-full" onClick={fillDemo} disabled={loading}>
              ملء البيانات التجريبية
            </Button>
          </div>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-border" />
            </div>
            <div className="relative flex justify-center text-xs uppercase tracking-wider text-muted-foreground">
              <span className="bg-card px-2">أو أدخل يدوياً</span>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <Input
              label="البريد الإلكتروني"
              type="email"
              value={email}
              onChange={(e) => { setEmail(e.target.value); setErrors((prev) => ({ ...prev, email: undefined })); }}
              error={errors.email}
              placeholder="patient@demo.maro"
              leftIcon={<Mail className="size-4" />}
              autoComplete="email"
              required
              disabled={loading}
            />

            <div className="relative">
              <Input
                label="كلمة المرور"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => { setPassword(e.target.value); setErrors((prev) => ({ ...prev, password: undefined })); }}
                error={errors.password}
                placeholder="••••••••"
                leftIcon={<Lock className="size-4" />}
                rightIcon={
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="text-muted-foreground hover:text-navy"
                    aria-label={showPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
                  >
                    {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                }
                autoComplete="current-password"
                required
                disabled={loading}
              />
            </div>

            {errors.form && (
              <div className="flex items-center gap-2 text-sm text-destructive bg-destructive/10 rounded-lg p-3" role="alert">
                <span className="size-4">⚠</span>
                <span>{errors.form}</span>
              </div>
            )}

            <Button type="submit" className="w-full" size="lg" loading={loading}>
              دخول البوابة
            </Button>

            {isHttpMode() && (
              <div className="mt-6 space-y-3">
                <div className="relative">
                  <div className="absolute inset-0 flex items-center">
                    <span className="w-full border-t border-border" />
                  </div>
                  <div className="relative flex justify-center text-xs uppercase tracking-wider text-muted-foreground">
                    <span className="bg-card px-2">أو استمر مع</span>
                  </div>
                </div>
                <GoogleLoginButton portal="patient" redirect={`${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/auth/google/callback`} size="lg" />
              </div>
            )}
          </form>

          <div className="space-y-3 text-center pt-4 border-t border-border">
            <Link href="/auth/patient/forgot-password" className="text-sm text-brand-blue hover:underline block">
              نسيت كلمة المرور؟
            </Link>
            <p className="text-sm text-muted-foreground">
              ليس لديك حساب؟{" "}
              <Link href="/auth/patient/register" className="text-brand-blue hover:underline font-medium">
                إنشاء حساب جديد
              </Link>
            </p>
            <Link
              href="/auth/pharmacist/login"
              className="text-sm text-muted-foreground hover:text-navy transition-colors"
            >
              ← دخول كصيدلي أو مخزن
            </Link>
          </div>
        </CardContent>
      </Card>

      {filled && (
        <div className="rounded-lg bg-muted/50 border border-border p-4 text-sm">
          <p className="font-semibold text-navy mb-2">بيانات الدخول التجريبية:</p>
          <div className="grid gap-2 text-muted-foreground font-mono text-xs">
            <div className="flex items-center gap-2">
              <Mail className="size-4" />
              <span>البريد: <strong>{DEMO_CREDS.email}</strong></span>
            </div>
            <div className="flex items-center gap-2">
              <Lock className="size-4" />
              <span>كلمة المرور: <strong>{DEMO_CREDS.password}</strong></span>
            </div>
          </div>
        </div>
      )}

      <p className="text-center text-xs text-muted-foreground/70">
        نسخة تجريبية — جميع البيانات وهمية ولأغراض العرض فقط
      </p>
    </div>
  );
}