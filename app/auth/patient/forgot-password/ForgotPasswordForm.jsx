"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Mail, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui";
import { Input } from "@/components/ui";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui";
import { Logo } from "@/components/maros";
import { mockAuthService } from "@/lib/auth/auth-service";

export default function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("أدخل بريداً إلكترونياً صحيحاً");
      return;
    }
    setError("");
    setLoading(true);
    try {
      await mockAuthService.resetPassword(email.trim());
      setSent(true);
      toast.success("تم تسجيل طلب إعادة التعيين التجريبي");
    } catch (subject) {
      toast.error(subject.message || "تعذر إرسال الطلب");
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
          <CardDescription>في النسخة التجريبية لا يتم إرسال بريد حقيقي، وسيظهر تأكيد فقط.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {sent ? (
            <div className="space-y-4 text-center">
              <CheckCircle2 className="mx-auto size-12 text-teal" />
              <p className="text-sm text-muted-foreground">تم تسجيل الطلب. استخدم الحساب التجريبي <span dir="ltr" className="font-semibold text-navy">patient@demo.maro</span> وكلمة المرور <span dir="ltr" className="font-semibold text-navy">demo1234</span>.</p>
              <Button className="w-full" asChild><Link href="/auth/patient/login">العودة لتسجيل الدخول</Link></Button>
            </div>
          ) : (
            <form onSubmit={submit} className="space-y-4" noValidate>
              <Input label="البريد الإلكتروني" type="email" value={email} onChange={(event) => { setEmail(event.target.value); setError(""); }} error={error} placeholder="patient@demo.maro" leftIcon={<Mail className="size-4" />} autoComplete="email" required />
              <Button type="submit" className="w-full" disabled={loading}>{loading ? "جارٍ الإرسال…" : "إرسال رابط إعادة التعيين"}</Button>
              <Button variant="ghost" className="w-full gap-2" asChild><Link href="/auth/patient/login"><ArrowLeft className="size-4" /> رجوع لتسجيل الدخول</Link></Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
