"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Mail, Lock, ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import { Button, Input } from "@/components/ui";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui";
import { Logo } from "@/components/maros";
import { login as httpLogin, isHttpMode, startGoogleLogin, friendlyAuthError } from "@/lib/auth/http-session";
import { GoogleLoginButton } from "@/components/google-login-button";

export default function GoogleLinkPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const portal = (() => {
    try {
      const params = new URLSearchParams(window.location.search);
      return params.get("portal") || undefined;
    } catch {
      return undefined;
    }
  })();

  const httpModeError = !isHttpMode() ? "وضع الاتصال بالباك إند غير مفعّل." : null;

  // Read pending link data from cookie (set by backend OAuth callback).
  useEffect(() => {
    const timer = setTimeout(() => {
      const match = document.cookie.match(/(?:^|; )oauth_pending_link=([^;]+)/);
      if (match) {
        try {
          const pending = JSON.parse(decodeURIComponent(match[1]));
          setEmail(pending.email || "");
        } catch { /* ignore */ }
      }
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError(null);
    setLoading(true);

    try {
      // Step 1: Verify account ownership via traditional login.
      // This proves the user knows the password for the existing account.
      await httpLogin(email, password);

      // Step 2: Start Google OAuth flow. The backend callback will detect
      // the oauth_pending_link cookie and link the Google account to this
      // existing account, issuing fresh tokens.
      const redirectUri = `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/auth/google/callback`;
      startGoogleLogin({ portal, redirect: redirectUri });
    } catch (err) {
      setError(friendlyAuthError(err));
      setLoading(false);
    }
  };

  if (httpModeError) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <ShieldAlert className="size-12 mx-auto text-muted-foreground mb-4" />
          <h2 className="text-xl font-bold text-navy">وضع غير مدعوم</h2>
          <p className="text-sm text-muted-foreground">{httpModeError}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-[440px] px-6 py-12 md:py-16">
        <Card>
          <CardHeader className="text-center">
            <Logo className="mx-auto mb-4" />
            <CardTitle className="text-2xl font-bold text-navy">ربط حساب Google</CardTitle>
            <CardDescription>
              البريد الإلكتروني {"<strong>" + email + "</strong>"} يتطابق مع حساب موجود.
              للتحقق من الملكية، أدخل كلمة مرور حسابك ثم أكمل الربط عبر Google.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <Input
                label="البريد الإلكتروني"
                type="email"
                value={email}
                readOnly
                placeholder="name@example.com"
                leftIcon={<Mail className="size-4" />}
                required
                disabled={loading}
              />
              <div className="relative">
                <Input
                  label="كلمة مرور الحساب الحالي"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  leftIcon={<Lock className="size-4" />}
                  autoComplete="current-password"
                  required
                  disabled={loading}
                />
              </div>
              {error && (
                <div className="flex items-center gap-2 text-sm text-destructive bg-destructive/10 rounded-lg p-3" role="alert">
                  <ShieldAlert className="size-4" />
                  <span>{error}</span>
                </div>
              )}
              <Button type="submit" className="w-full" size="lg" loading={loading}>
                {loading ? "جاري التحقق…" : "التحقق وربط الحساب عبر Google"}
              </Button>
            </form>

            <div className="mt-6 space-y-3">
              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t border-border" />
                </div>
                <div className="relative flex justify-center text-xs uppercase tracking-wider text-muted-foreground">
                  <span className="bg-card px-2">أو إلغاء والعودة</span>
                </div>
              </div>
              <Button
                asChild
                variant="outline"
                className="w-full"
                onClick={() => router.push("/auth/patient/login")}
              >
                <ArrowLeft className="size-4 mr-2" /> إلغاء الربط وتسجيل الدخول التقليدي
              </Button>
            </div>
          </CardContent>
          <CardContent className="p-4 pt-0">
            <p className="text-[11px] text-muted-foreground text-center">
              الربط لا يغير دور حسابك في النظام. لا يمكن إنشاء حسابات مسؤولي النظام (Admin) عبر Google.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
