import { AuthForm } from "@/components/auth";

export const metadata = {
  title: "إنشاء حساب — MAROS",
  description: "أنشئ حساب MAROS تجريبيًا لتجربة رعاية وتوصيل الأدوية.",
};

export default function SignupPage() {
  return <AuthForm mode="signup" />;
}
