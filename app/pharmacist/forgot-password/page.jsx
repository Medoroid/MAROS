import { PharmacistAuthScreen } from "@/components/pharmacist/auth-screen";


export const metadata = { title: "استعادة كلمة المرور — بوابة الصيدلي — MAROS" };

export default function PharmacistForgotPage() {
  return <PharmacistAuthScreen mode="forgot" />;
}
