import { AuthForm } from "@/components/auth";

export const metadata = {
  title: "تعيين كلمة سر جديدة — MAROS",
  description: "جرّب تعيين كلمة سر جديدة لحساب MAROS التجريبي.",
};

export default function ResetPasswordPage() {
  return <AuthForm mode="reset" />;
}
