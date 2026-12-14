"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff, Mail, Lock, AlertCircle, CheckCircle, Warehouse } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui";
import { Input } from "@/components/ui";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui";
import { Logo } from "@/components/maros";
import { cn } from "@/lib/utils";
import { mockAuthService } from "@/lib/auth/auth-service";

const DEMO_CREDS = {
  email: "warehouse@demo.maro",
  password: "demo1234",
};

export default function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirect = searchParams.get("redirect") || "/warehouse/dashboard";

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
      await mockAuthService.login("warehouse", email, password);
      toast.success("مرحباً بك في بوابة المخزن!");
      router.push(redirect);
      router.refresh();
    } catch (error) {
      toast.error(error.message);
      setErrors({ form: error.message });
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
          <div className="mx-auto mb-4 size-14 rounded-xl bg-purple-600 flex items-center justify-center">
            <Warehouse className="size-7 text-white" />
          </div>
          <CardTitle className="text-2xl">تسجيل دخول المخزن</CardTitle>
          <CardDescription>
            ادخل لإدارة الكتالوج، المخزون، الطلبات، والشحنات
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="rounded-lg bg-purple-50 border border-purple-200 p-4">
            <div className="flex items-center gap-2 text-purple-700 mb-2">
              <span className="size-5">✓</span>
              <span className="font-semibold">حساب تجريبي جاهز</span>
            </div>
            <p className="text-sm text-purple-600 mb-3">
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
              placeholder="warehouse@demo.maro"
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

            <Button type="submit" className="w-full" size="lg" variant="teal" loading={loading}>
              دخول البوابة
            </Button>
          </form>

          <div className="space-y-3 text-center pt-4 border-t border-border">
            <Link href="/auth/warehouse/forgot-password" className="text-sm text-purple-600 hover:underline block">
              نسيت كلمة المرور؟
            </Link>
            <p className="text-sm text-muted-foreground">
              ليس لديك حساب؟{" "}
              <Link href="/auth/warehouse/register" className="text-purple-600 hover:underline font-medium">
                تسجيل مخزن جديد
              </Link>
            </p>
            <Link
              href="/auth/patient/login"
              className="text-sm text-muted-foreground hover:text-navy transition-colors"
            >
              ← دخول كمريض أو صيدلي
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