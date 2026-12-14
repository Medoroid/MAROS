import { AdminSettingsScreen } from "@/components/admin/settings-screen";


export const metadata = {
  title: "إعدادات المنصة — إدارة MAROS",
  description: "إعدادات تجريبية للمنصة مع صلاحية قراءة لكل الأدوار وحفظ للأعلى فقط.",
};

export default function AdminSettingsPage() {
  return <AdminSettingsScreen />;
}
