import { PharmacistAuthScreen } from "@/components/pharmacist/auth-screen";


export const metadata = { title: "دخول الصيدلي — MAROS" };

export default function PharmacistLoginPage() {
  return <PharmacistAuthScreen mode="login" />;
}
