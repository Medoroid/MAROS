"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Check,
  Eye,
  EyeOff,
  LoaderCircle,
  LockKeyhole,
  Mail,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { Btn, Logo } from "@/components/maros";
import {
  friendlyAuthError,
  forgotPassword,
  isHttpMode,
  login as httpLogin,
  passwordPolicyOk,
  register as httpRegister,
  resetPassword,
  routeForRole,
} from "@/lib/auth/http-session";
import { GoogleLoginButton } from "@/components/google-login-button";
import { getGoogleOAuthLandingUrl } from "@/lib/auth/url";

/* ------------------------------------------------------------------ */
/* Splash (welcome screen + first-arrival overlay)                     */
/* ------------------------------------------------------------------ */

export function LoadingIntro() {
  return (
    <div
      className="intro-screen fixed inset-0 z-50 flex flex-col items-center justify-center bg-navy text-primary-foreground"
      role="status"
      aria-label="جاري تحميل MAROS"
    >
      <div className="intro-mark relative grid size-24 place-items-center rounded-lg border border-teal/40 bg-card">
        {/* Official mark on a white chip: its navy ink would vanish on the navy splash */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/logo c.png" alt="" aria-hidden="true" className="h-10 w-auto" />
      </div>
      <h1 className="mt-6" dir="ltr">
        {/* Official wordmark, inverted to white to match the original splash text */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/logo n.png" alt="MAROS" className="mx-auto block h-8 w-auto brightness-0 invert" />
      </h1>
      <p className="mt-3 text-sm text-primary-foreground/75">رعاية أقرب ليك</p>
      <div className="intro-track mt-10 h-1 w-28 overflow-hidden rounded-full bg-primary-foreground/15">
        <span className="intro-progress block h-full bg-teal" />
      </div>
      <p className="absolute bottom-10 font-brand text-xs text-primary-foreground/60" dir="ltr">
        Better Access · Better Care
      </p>
    </div>
  );
}

/** Shows the splash once per browser session, on first arrival. */
export function IntroOnArrival({ children }) {
  const [loading, setLoading] = useState(false);
  useEffect(() => {
    if (sessionStorage.getItem("maros-intro-seen")) return;
    sessionStorage.setItem("maros-intro-seen", "1");
    // deferred so the effect only talks to an external system (sessionStorage)
    // and schedules work — no synchronous state update during render sync.
    const show = window.requestAnimationFrame(() => setLoading(true));
    const hide = window.setTimeout(() => setLoading(false), 1700);
    return () => {
      window.cancelAnimationFrame(show);
      window.clearTimeout(hide);
    };
  }, []);
  return (
    <>
      {children}
      {loading && <LoadingIntro />}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Layout                                                              */
/* ------------------------------------------------------------------ */

function AuthLayout({ title, subtitle, children }) {
  const httpMode = isHttpMode();
  return (
    <IntroOnArrival>
      <div className="min-h-screen bg-card">
        <header className="auth-banner relative overflow-hidden border-b bg-soft-blue">
          {/* Plain <img>, as in the reference design: absolute fill + object-cover.
              next/image would change nothing visually here but adds a wrapper risk. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/auth-care.jpg"
            alt="كيس توصيل الأدوية من MAROS"
            width={1024}
            height={1024}
            className="absolute inset-0 size-full object-cover object-[center_58%]"
          />
          <div className="relative mx-auto flex h-full max-w-5xl flex-col justify-between px-6 py-5 md:px-10 md:py-7">
            <div className="flex items-center justify-between">
              <Logo />
              <Link href="/" className="flex items-center gap-1 text-xs font-semibold text-navy">
                تصفح كضيف <ArrowLeft className="size-4" />
              </Link>
            </div>
            <div>
              <p className="text-lg font-bold text-navy md:text-2xl">رعايتك، أقرب ليك.</p>
              <p className="mt-1 text-xs text-navy md:text-sm">دواءك لحد باب البيت</p>
            </div>
          </div>
        </header>

        <main className="auth-form-enter mx-auto w-full max-w-[440px] px-6 pb-8 pt-7 md:pt-9">
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-navy">{title}</h1>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">{subtitle}</p>
          </div>
          {children}
          <p className="mt-7 flex items-center justify-center gap-1.5 text-[11px] text-muted-foreground">
            <ShieldCheck className="size-3.5" />
            {httpMode
              ? "اتصال آمن بالباك إند · الدور يُحدَّد من الخادم بعد تسجيل الدخول"
              : "تجربة تجريبية · بدون حساب فعلي أو إرسال بريد"}
          </p>
        </main>
      </div>
    </IntroOnArrival>
  );
}

/* ------------------------------------------------------------------ */
/* Field                                                               */
/* ------------------------------------------------------------------ */

function Field({ label, name, type = "text", placeholder, autoComplete }) {
  const [visible, setVisible] = useState(false);
  const Icon = type === "password" ? LockKeyhole : type === "email" ? Mail : UserRound;
  return (
    <label className="block">
      <span className="mb-2 block text-xs font-bold text-navy">{label}</span>
      <div className="flex h-12 items-center gap-3 rounded-md border bg-background px-3 focus-within:border-brand-blue focus-within:ring-2 focus-within:ring-brand-blue/10">
        <Icon className="size-4 shrink-0 text-muted-foreground" />
        <input
          name={name}
          type={type === "password" && visible ? "text" : type}
          required
          minLength={type === "password" ? 8 : undefined}
          autoComplete={autoComplete}
          placeholder={placeholder}
          dir={type === "email" ? "ltr" : undefined}
          className="w-full min-w-0 bg-transparent text-sm outline-none placeholder:text-muted-foreground/70"
        />
        {type === "password" && (
          <Btn
            type="button"
            variant="ghost"
            className="size-8 shrink-0 p-0"
            aria-label={visible ? "إخفاء كلمة السر" : "إظهار كلمة السر"}
            title={visible ? "إخفاء كلمة السر" : "إظهار كلمة السر"}
            onClick={() => setVisible(!visible)}
          >
            {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </Btn>
        )}
      </div>
    </label>
  );
}

/* ------------------------------------------------------------------ */
/* Form                                                                */
/* ------------------------------------------------------------------ */

const COPY = {
  login: ["أهلًا بيك من جديد", "ادخل لحسابك وكمل طلباتك بكل سهولة.", "تسجيل الدخول"],
  signup: ["حساب جديد، رعاية أقرب", "سجّل بياناتك وخلّي دواءك دايمًا قريب.", "إنشاء حساب"],
  forgot: ["نسيت كلمة السر؟", "اكتب بريدك الإلكتروني لاستعادة كلمة السر.", "متابعة"],
  reset: ["كلمة سر جديدة", "اختار كلمة سر جديدة لحسابك.", "حفظ كلمة السر"],
};

/** Design-only success panel — replaces the template's post-submit navigation. */
const SUCCESS = {
  login: {
    title: "اكتملت التجربة",
    body: "ده تأكيد تجريبي فقط؛ مفيش حساب اتعمل فعليًا ومفيش بيانات اتبعتت.",
    href: "/",
    cta: "الرجوع للرئيسية",
  },
  signup: {
    title: "اكتملت التجربة",
    body: "ده تأكيد تجريبي فقط؛ مفيش حساب اتعمل فعليًا ومفيش بيانات اتبعتت.",
    href: "/",
    cta: "الرجوع للرئيسية",
  },
  forgot: {
    title: "جاهز لتغيير كلمة السر",
    body: "لم يتم إرسال بريد. تقدر تجرّب تعيين كلمة سر جديدة دلوقتي.",
    href: "/reset-password",
    cta: "تعيين كلمة سر جديدة",
  },
  reset: {
    title: "اكتملت التجربة",
    body: "ده تأكيد تجريبي فقط؛ لم يتم تغيير كلمة سر لحساب فعلي.",
    href: "/login",
    cta: "الرجوع لتسجيل الدخول",
  },
};

/** Real-backend success copy (http mode). */
const HTTP_SUCCESS = {
  forgot: {
    title: "تم استلام الطلب",
    body: "إذا كان البريد مسجلاً لدينا فستصلك رسالة تحتوي على رابط إعادة تعيين كلمة المرور.",
    href: "/login",
    cta: "الرجوع لتسجيل الدخول",
  },
  reset: {
    title: "تم تغيير كلمة المرور",
    body: "تم تغيير كلمة المرور بنجاح. سجّل الدخول بكلمة المرور الجديدة.",
    href: "/login",
    cta: "تسجيل الدخول",
  },
};

function validateCredentials(email, password) {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return "اكتب بريد إلكتروني صحيح.";
  if (password.length < 8) return "كلمة السر لازم تكون ٨ حروف أو أكتر.";
  return null;
}

/**
 * Resolve a safe internal post-login redirect (`?next=`) for the user's role.
 * Only same-portal paths are accepted so a patient can never be bounced into
 * another role's route (and staff cannot loop on the patient proxy guard).
 */
function resolveNextPath(nextParam, role) {
  if (!nextParam || typeof nextParam !== "string") return null;
  if (!nextParam.startsWith("/") || nextParam.startsWith("//") || nextParam.startsWith("/\\")) {
    return null;
  }
  const roleHome = routeForRole(role);
  if (role === "patient" && (nextParam === "/patient" || nextParam.startsWith("/patient/"))) {
    return nextParam;
  }
  if (nextParam === roleHome || nextParam.startsWith(`${roleHome}/`)) return nextParam;
  return null;
}

/**
 * Auth screen — DESIGN ONLY.
 * Client-side validation and every visual state (idle / busy / error / success)
 * are preserved from the reference design; no backend call, no session.
 */
export function AuthForm({ mode }) {
  const router = useRouter();
  const httpMode = isHttpMode();
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [success, setSuccess] = useState(false);
  const [devLink, setDevLink] = useState(null);
  const info = COPY[mode] ?? COPY.login;
  const done = (httpMode && HTTP_SUCCESS[mode]) || SUCCESS[mode] || SUCCESS.login;

  async function onSubmit(event) {
    event.preventDefault();
    setError(null);
    const data = new FormData(event.currentTarget);
    const email = String(data.get("email") ?? "").trim().toLowerCase();
    const password = String(data.get("password") ?? "");
    const name = String(data.get("name") ?? "").trim();

    if (mode !== "forgot" && mode !== "reset") {
      const issue = validateCredentials(email, password);
      if (issue) return setError(issue);
    }
    if (mode === "signup" && name.length < 2) return setError("اكتب اسمك من حرفين على الأقل.");
    if ((mode === "signup" || mode === "reset") && password !== data.get("confirm"))
      return setError("كلمتا السر مش متطابقتين.");
    if (httpMode && (mode === "signup" || mode === "reset") && !passwordPolicyOk(password))
      return setError("كلمة السر: ٨ أحرف على الأقل وتشمل حرفًا ورقمًا.");

    setBusy(true);
    try {
      if (httpMode) {
        // Real backend calls — the role always comes from the server.
        if (mode === "login") {
          const user = await httpLogin(email, password);
          const nextParam = new URLSearchParams(window.location.search).get("next");
          router.push(resolveNextPath(nextParam, user.role) || routeForRole(user.role));
          router.refresh();
          return;
        }
        if (mode === "signup") {
          await httpRegister({ fullName: name, email, password, portal: "patient" });
          router.push("/patient/dashboard");
          router.refresh();
          return;
        }
        if (mode === "forgot") {
          const result = await forgotPassword(email);
          setDevLink(result?.devResetUrl || null);
          setSuccess(true);
          return;
        }
        if (mode === "reset") {
          const token = new URLSearchParams(window.location.search).get("token") || "";
          if (!token) return setError("رابط إعادة التعيين غير صالح. اطلب رابطًا جديدًا.");
          await resetPassword(token, password);
          setSuccess(true);
          return;
        }
      } else {
        await new Promise((resolve) => setTimeout(resolve, 850));
        setSuccess(true);
      }
    } catch (err) {
      setError(httpMode ? friendlyAuthError(err) : (err?.message ?? "تعذّر إكمال الطلب."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout title={info[0]} subtitle={info[1]}>
      {success ? (
        <div className="py-3 text-center">
          <span className="mx-auto grid size-14 place-items-center rounded-full bg-soft-teal text-accent-foreground">
            <Check className="size-7" />
          </span>
          <h2 className="mt-4 font-bold text-navy">{done.title}</h2>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">{done.body}</p>
          {devLink && (
            <a
              href={devLink}
              className="mt-4 inline-flex h-11 w-full items-center justify-center rounded-md border border-brand-blue/40 bg-brand-blue/10 px-4 text-sm font-bold text-brand-blue"
            >
              فتح رابط إعادة التعيين (وضع التطوير)
            </a>
          )}
          <Link
            href={done.href}
            className="mt-5 inline-flex h-12 w-full items-center justify-center gap-2 rounded-md bg-navy px-4 text-sm font-bold text-primary-foreground transition-colors hover:bg-navy/90"
          >
            {done.cta}
            <ArrowLeft className="size-4" />
          </Link>
        </div>
      ) : (
        <form className="space-y-4" onSubmit={onSubmit}>
          {mode === "signup" && (
            <Field label="الاسم بالكامل" name="name" placeholder="اسمك" autoComplete="name" />
          )}
          {mode !== "reset" && (
            <Field
              label="البريد الإلكتروني"
              name="email"
              type="email"
              placeholder="name@example.com"
              autoComplete="email"
            />
          )}
          {mode !== "forgot" && (
            <Field
              label={mode === "reset" ? "كلمة السر الجديدة" : "كلمة السر"}
              name="password"
              type="password"
              placeholder="٨ حروف على الأقل"
              autoComplete={mode === "login" ? "current-password" : "new-password"}
            />
          )}
          {(mode === "signup" || mode === "reset") && (
            <Field
              label="تأكيد كلمة السر"
              name="confirm"
              type="password"
              placeholder="اكتب كلمة السر تاني"
              autoComplete="new-password"
            />
          )}

          {mode === "login" && (
            <div className="text-end">
              <Link href="/forgot-password" className="text-xs font-semibold text-brand-blue">
                نسيت كلمة السر؟
              </Link>
            </div>
          )}

          {error && (
            <p role="alert" className="rounded-md bg-soft-error px-3 py-2 text-xs text-destructive">
              {error}
            </p>
          )}

          <Btn disabled={busy} className="h-12 w-full" type="submit">
            {busy ? (
              <>
                <LoaderCircle className="size-4 animate-spin motion-reduce:animate-none" /> لحظة
                واحدة…
              </>
            ) : (
              <>
                {info[2]}
                <ArrowLeft className="size-4" />
              </>
            )}
          </Btn>

          {httpMode && mode === "login" && (
            <div className="mt-6 space-y-3">
              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t border-border" />
                </div>
                <div className="relative flex justify-center text-xs uppercase tracking-wider text-muted-foreground">
                  <span className="bg-card px-2">أو استمر مع</span>
                </div>
              </div>
              <GoogleLoginButton portal="patient" redirect={getGoogleOAuthLandingUrl()} size="md" />
            </div>
          )}

          {(mode === "signup" || mode === "reset") && (
            <p className="text-[11px] leading-5 text-muted-foreground">
              {httpMode
                ? "كلمة المرور: ٨ أحرف على الأقل وتشمل حرفًا ورقمًا — لا تستخدم كلمة مرور حساباتك الحقيقية."
                : "استخدم بيانات وهمية فقط، مش كلمة سر بتستخدمها في حساباتك الحقيقية."}
            </p>
          )}

          {mode === "login" && (
            <p className="pt-2 text-center text-sm text-muted-foreground">
              لسه معندكش حساب؟{" "}
              <Link href="/signup" className="font-bold text-brand-blue">
                اعمل حساب جديد
              </Link>
              {httpMode && (
                <>
                  {" · "}
                  <Link href="/role" className="font-bold text-brand-blue">
                    اختر بوابتك
                  </Link>
                </>
              )}
            </p>
          )}

          {mode !== "login" && (
            <p className="pt-2 text-center text-sm text-muted-foreground">
              <Link href="/login" className="font-bold text-brand-blue">
                الرجوع لتسجيل الدخول
              </Link>
            </p>
          )}
        </form>
      )}
    </AuthLayout>
  );
}
