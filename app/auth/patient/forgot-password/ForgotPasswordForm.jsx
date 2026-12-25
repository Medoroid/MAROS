"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Mail, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui";
import { Input } from "@/components/ui";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui";
import { Logo } from "@/components/maros";
import { getAuthService } from "@/lib/auth";
import { forgotPassword, friendlyAuthError, isHttpMode } from "@/lib/auth/http-session";
import { isDemoEnabled } from "@/lib/auth/demo-mode";

export default function ForgotPasswordForm() {
  const httpMode = isHttpMode();
  const demoEnabled = isDemoEnabled();
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [devLink, setDevLink] = useState(null);

  const submit = async (event) => {
    event.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("أدخل بريداً إلكترونياً صحيحاً");
      return;
    }
    setError("");
    setLoading(true);
    try {
      if (httpMode) {
        const result = await forgotPassword(email.trim().toLowerCase());
        setDevLink(result?.devResetUrl || null);
        setSent(true);
        toast.success("تم استلام طلب إعادة التعيين");
      } else {
        await getAuthService().resetPassword(email.trim());
        setSent(true);
        toast.success("تم تسجيل طلب إعادة التعيين التجريبي");
      }
    } catch (subject) {
      const message = httpMode ? friendlyAuthError(subject) : subject.message || "تعذر إرسال الطلب";
      toast.error(message);
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="text-center"><Logo /></div>
      <Card>
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 grid size-14 place-items-center rounded-xl bg-navy text-white"><Mail className="size-7" /></div>
          <CardTitle className="text-2xl">استعادة كلمة المرور</CardTitle>
          <CardDescription>
            {httpMode
              ? "أدخل بريدك المسجل وسنرسل رابطًا لإعادة تعيين كلمة المرور."
              : "في النسخة التجريبية لا يتم إرسال بريد حقيقي، وسيظهر تأكيد فقط."}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {sent ? (
            <div className="space-y-4 text-center">
              <CheckCircle2 className="mx-auto size-12 text-teal" />
              <p className="text-sm text-muted-foreground">
                {httpMode
                  ? "تم استلام الطلب. إذا كان البريد مسجلاً لدينا فستصلك رسالة تحتوي على رابط إعادة تعيين كلمة المرور."
                  : "تم تسجيل الطلب. استخدم الحساب التجريبي "}
                {!httpMode && demoEnabled && (
                  <>
                    <span dir="ltr" className="font-semibold text-navy">patient@demo.maro</span> وكلمة المرور{" "}
                    <span dir="ltr" className="font-semibold text-navy">demo1234</span>.
                  </>
                )}
              </p>
              {devLink && (
                <a
                  href={devLink}
                  className="inline-flex h-11 w-full items-center justify-center rounded-md border border-brand-blue/40 bg-brand-blue/10 px-4 text-sm font-bold text-brand-blue"
                >
                  فتح رابط إعادة التعيين (وضع التطوير)
                </a>
              )}
              <Button className="w-full" asChild><Link href="/auth/patient/login">العودة لتسجيل الدخول</Link></Button>
            </div>
          ) : (
            <form onSubmit={submit} className="space-y-4" noValidate>
              <Input label="البريد الإلكتروني" type="email" value={email} onChange={(event) => { setEmail(event.target.value); setError(""); }} error={error} placeholder={httpMode || !demoEnabled ? "name@example.com" : "patient@demo.maro"} leftIcon={<Mail className="size-4" />} autoComplete="email" required />
              <Button type="submit" className="w-full" disabled={loading}>{loading ? "جارٍ الإرسال…" : "إرسال رابط إعادة التعيين"}</Button>
              <Button variant="ghost" className="w-full gap-2" asChild><Link href="/auth/patient/login"><ArrowLeft className="size-4" /> رجوع لتسجيل الدخول</Link></Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
