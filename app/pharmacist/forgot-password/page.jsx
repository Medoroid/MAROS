import { PharmacistAuthScreen } from "@/components/pharmacist/auth-screen";

export const instant = false; // demo data loads client-side; navigation intentionally blocks

export const metadata = { title: "استعادة كلمة المرور — بوابة الصيدلي — MAROS" };

export default function PharmacistForgotPage() {
  return <PharmacistAuthScreen mode="forgot" />;
}
