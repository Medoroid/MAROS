import { PatientGuard } from "@/components/patient/PatientGuard";
import { FavoritesScreen } from "@/components/favorites-screen";

export const metadata = {
  title: "المفضلة — MAROS",
  description: "الأدوية اللي حفظتها عشان توصلها بسرعة.",
};

export default function FavoritesPage() {
  return (
    <PatientGuard>
      <FavoritesScreen />
    </PatientGuard>
  );
}
