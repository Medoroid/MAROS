import { AdminCatalogScreen } from "@/components/admin/catalog-screen";


export const metadata = {
  title: "كتالوج الأدوية — إدارة MAROS",
  description: "مراجعة الأدوية والعروض وكشف التكرار في بيانات تجريبية.",
};

export default function AdminMedicinesPage() {
  return <AdminCatalogScreen />;
}
