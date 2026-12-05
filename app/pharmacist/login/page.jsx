import { PharmacistAuthScreen } from "@/components/pharmacist/auth-screen";

export const instant = false; // demo data loads client-side; navigation intentionally blocks

export const metadata = { title: "دخول الصيدلي — MAROS" };

export default function PharmacistLoginPage() {
  return <PharmacistAuthScreen mode="login" />;
}
