"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Mail, Lock, User, Phone, AlertCircle, CheckCircle, Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui";
import { Input } from "@/components/ui";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui";
import { Logo } from "@/components/maros";
import { cn } from "@/lib/utils";
import { getAuthService } from "@/lib/auth";
import { patientService } from "@/lib/services/patient";
import { friendlyAuthError, isHttpMode, passwordPolicyOk, passwordStrength } from "@/lib/auth/http-session";
import { isDemoEnabled } from "@/lib/auth/demo-mode";

const STRENGTH_LABELS = ["ضعيفة جدًا", "ضعيفة", "متوسطة", "جيدة", "قوية"];

export default function RegisterForm() {
  const router = useRouter();
  const httpMode = isHttpMode();

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const validate = () => {
    const newErrors = {};
    if (!formData.name.trim()) newErrors.name = "الاسم مطلوب";
    else if (formData.name.trim().length < 2) newErrors.name = "الاسم قصير جداً";
    if (!formData.email.trim()) newErrors.email = "البريد الإلكتروني مطلوب";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) newErrors.email = "بريد إلكتروني غير صحيح";
    if (formData.phone && !/^01[0-9]{9}$/.test(formData.phone)) newErrors.phone = "رقم هاتف مصري غير صحيح";
    if (!formData.password) newErrors.password = "كلمة المرور مطلوبة";
    else if (httpMode ? !passwordPolicyOk(formData.password) : formData.password.length < 6)
      newErrors.password = httpMode
        ? "كلمة المرور: 8 أحرف على الأقل وتشمل حرفًا ورقمًا"
        : "كلمة المرور يجب أن تكون 6 أحرف على الأقل";
    if (formData.password !== formData.confirmPassword) newErrors.confirmPassword = "كلمتا المرور غير متطابقتين";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);
    try {
      const session = await getAuthService().register("patient", formData);
      await patientService.ensureProfileForSession(session);
      toast.success("تم إنشاء الحساب بنجاح! مرحباً بك.");
      router.push("/patient/dashboard");
      router.refresh();
    } catch (error) {
      const message = httpMode ? friendlyAuthError(error) : error.message;
      toast.error(message);
      setErrors({ form: message });
    } finally {
      setLoading(false);
    }
  };

  const strength = passwordStrength(formData.password);
  const strengthColor = ["bg-destructive", "bg-destructive", "bg-warning", "bg-brand-blue", "bg-teal"][strength];

  return (
    <div className="space-y-6">
      <div className="text-center mb-8">
        <Logo />
      </div>

      <Card>
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 size-14 rounded-xl bg-navy flex items-center justify-center">
            <User className="size-7 text-white" />
          </div>
          <CardTitle className="text-2xl">إنشاء حساب مريض</CardTitle>
          <CardDescription>
            انضم إلى MARO للبحث عن الأدوية ومقارنة الأسعار وطلب التوصيل
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <Input
              label="الاسم الكامل"
              value={formData.name}
              onChange={(e) => handleChange("name", e.target.value)}
              error={errors.name}
              placeholder="أحمد محمد"
              leftIcon={<User className="size-4" />}
              autoComplete="name"
              required
              disabled={loading}
            />

            <Input
              label="البريد الإلكتروني"
              type="email"
              value={formData.email}
              onChange={(e) => handleChange("email", e.target.value)}
              error={errors.email}
              placeholder={isDemoEnabled() ? "patient@demo.maro" : "name@example.com"}
              leftIcon={<Mail className="size-4" />}
              autoComplete="email"
              required
              disabled={loading}
            />

            <Input
              label="رقم الهاتف (اختياري)"
              type="tel"
              value={formData.phone}
              onChange={(e) => handleChange("phone", e.target.value)}
              error={errors.phone}
              placeholder="01012345678"
              leftIcon={<Phone className="size-4" />}
              autoComplete="tel"
              disabled={loading}
            />

            <div className="relative">
              <Input
                label="كلمة المرور"
                type={showPassword ? "text" : "password"}
                value={formData.password}
                onChange={(e) => handleChange("password", e.target.value)}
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
                autoComplete="new-password"
                required
                disabled={loading}
              />
            </div>

            {formData.password && (
              <div className="space-y-1" aria-live="polite">
                <div className="flex gap-1" role="presentation">
                  {[1, 2, 3, 4].map((step) => (
                    <span
                      key={step}
                      className={cn("h-1.5 flex-1 rounded-full bg-muted", strength >= step && strengthColor)}
                    />
                  ))}
                </div>
                <p className="text-xs text-muted-foreground">
                  قوة كلمة المرور: <span className="font-semibold">{STRENGTH_LABELS[strength]}</span>
                  {httpMode && strength < 4 && " — 8 أحرف على الأقل مع حرف ورقم"}
                </p>
              </div>
            )}

            <Input
              label="تأكيد كلمة المرور"
              type={showPassword ? "text" : "password"}
              value={formData.confirmPassword}
              onChange={(e) => handleChange("confirmPassword", e.target.value)}
              error={errors.confirmPassword}
              placeholder="••••••••"
              leftIcon={<Lock className="size-4" />}
              autoComplete="new-password"
              required
              disabled={loading}
            />

            {errors.form && (
              <div className="flex items-center gap-2 text-sm text-destructive bg-destructive/10 rounded-lg p-3" role="alert">
                <span className="size-4">⚠</span>
                <span>{errors.form}</span>
              </div>
            )}

            <Button type="submit" className="w-full" size="lg" loading={loading}>
              إنشاء الحساب
            </Button>
          </form>

          <div className="text-center pt-4 border-t border-border">
            <p className="text-sm text-muted-foreground">
              لديك حساب بالفعل؟{" "}
              <Link href="/auth/patient/login" className="text-brand-blue hover:underline font-medium">
                تسجيل الدخول
              </Link>
            </p>
            <Link
              href="/auth/pharmacist/login"
              className="text-sm text-muted-foreground hover:text-navy transition-colors block mt-2"
            >
              ← دخول كصيدلي أو مخزن
            </Link>
          </div>
        </CardContent>
      </Card>

      <p className="text-center text-xs text-muted-foreground/70">
        نسخة تجريبية — سيتم إنشاء حساب محلي في متصفحك فقط
      </p>
    </div>
  );
}