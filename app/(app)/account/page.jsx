import { PatientGuard } from "@/components/patient/PatientGuard";
import { AccountScreen } from "@/components/account-screen";

export const metadata = {
  title: "حسابي — MAROS",
  description: "عناوينك، طلباتك، المفضلة، والإشعارات في مكان واحد.",
};

export default function AccountPage() {
  return (
    <PatientGuard>
      <AccountScreen />
    </PatientGuard>
  );
}
