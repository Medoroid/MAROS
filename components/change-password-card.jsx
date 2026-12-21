"use client";

import { useState } from "react";
import { KeyRound, LoaderCircle, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Button, Card, CardContent, CardHeader, CardTitle, Input } from "@/components/ui";
import { changePassword, friendlyAuthError, isHttpMode, passwordPolicyOk, passwordStrength } from "@/lib/auth/http-session";

const STRENGTH_LABELS = ["ضعيفة جدًا", "ضعيفة", "متوسطة", "جيدة", "قوية"];

/**
 * Change-password card wired to POST /auth/change-password (http mode).
 * Changing the password revokes every other session on the backend.
 */
export function ChangePasswordCard() {
  const httpMode = isHttpMode();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  async function submit(event) {
    event.preventDefault();
    setError(null);
    if (!current) return setError("اكتب كلمة المرور الحالية.");
    if (!passwordPolicyOk(next)) return setError("كلمة المرور: 8 أحرف على الأقل وتشمل حرفًا ورقمًا.");
    if (next !== confirm) return setError("كلمتا المرور الجديدتان غير متطابقتين.");
    if (next === current) return setError("كلمة المرور الجديدة مختلفة عن الحالية.");

    setBusy(true);
    try {
      await changePassword(current, next);
      toast.success("تم تغيير كلمة المرور بنجاح. جُددت الجلسة الحالية.");
      setCurrent("");
      setNext("");
      setConfirm("");
    } catch (err) {
      setError(friendlyAuthError(err));
    } finally {
      setBusy(false);
    }
  }

  const strength = passwordStrength(next);
  const strengthColor = ["bg-destructive", "bg-destructive", "bg-warning", "bg-brand-blue", "bg-teal"][strength];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <KeyRound className="size-5" />
          تغيير كلمة المرور
        </CardTitle>
      </CardHeader>
      <CardContent className="max-w-md space-y-4">
        {!httpMode ? (
          <p className="rounded border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
            تغيير كلمة المرور الحقيقي يحتاج تشغيل الباك إند (NEXT_PUBLIC_DATA_MODE=http). في النسخة التجريبية لا يوجد حساب فعلي.
          </p>
        ) : (
          <form onSubmit={submit} className="space-y-4" noValidate>
            <Input
              label="كلمة المرور الحالية"
              type="password"
              dir="ltr"
              autoComplete="current-password"
              value={current}
              onChange={(e) => setCurrent(e.target.value)}
              disabled={busy}
              required
            />
            <Input
              label="كلمة المرور الجديدة"
              type="password"
              dir="ltr"
              autoComplete="new-password"
              placeholder="8 أحرف على الأقل مع حرف ورقم"
              value={next}
              onChange={(e) => setNext(e.target.value)}
              disabled={busy}
              required
            />
            {next && (
              <div className="space-y-1" aria-live="polite">
                <div className="flex gap-1" role="presentation">
                  {[1, 2, 3, 4].map((step) => (
                    <span key={step} className={`h-1.5 flex-1 rounded-full bg-muted ${strength >= step ? strengthColor : ""}`} />
                  ))}
                </div>
                <p className="text-xs text-muted-foreground">
                  قوة كلمة المرور: <span className="font-semibold">{STRENGTH_LABELS[strength]}</span>
                </p>
              </div>
            )}
            <Input
              label="تأكيد كلمة المرور الجديدة"
              type="password"
              dir="ltr"
              autoComplete="new-password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              disabled={busy}
              required
            />
            {error && (
              <p role="alert" className="rounded-md bg-soft-error px-3 py-2 text-xs text-destructive">
                {error}
              </p>
            )}
            <Button type="submit" disabled={busy} className="w-full">
              {busy ? <LoaderCircle className="size-4 animate-spin" /> : "حفظ كلمة المرور الجديدة"}
            </Button>
            <p className="flex items-start gap-1.5 text-[11px] leading-5 text-muted-foreground">
              <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-teal" />
              تغيير كلمة المرور يُبطل كل الجلسات الأخرى تلقائيًا لأسباب أمنية.
            </p>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
