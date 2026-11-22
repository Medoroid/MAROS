import { AuthForm } from "@/components/auth";

export const metadata = {
  title: "تسجيل الدخول — MAROS",
  description: "ادخل إلى حساب MAROS التجريبي وتابع طلبات الأدوية.",
};

export default function LoginPage() {
  return <AuthForm mode="login" />;
}
