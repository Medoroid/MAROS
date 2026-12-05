import { ProfileScreen } from "@/components/pharmacist/profile-screen";

export const instant = false; // demo data loads client-side; navigation intentionally blocks

export const metadata = {
  title: "ملف الصيدلية — بوابة الصيدلي — MAROS",
  description: "بيانات تجريبية قابلة للتعديل محليًا لملف الصيدلية والحساب.",
};

export default function ProfilePage() {
  return <ProfileScreen />;
}
