import { AuthForm } from "@/components/auth";

export const metadata = {
  title: "استعادة كلمة السر — MAROS",
  description: "جرّب خطوات استعادة الوصول إلى حسابك في MAROS.",
};

export default function ForgotPasswordPage() {
  return <AuthForm mode="forgot" />;
}
