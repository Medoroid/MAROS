import { redirect } from "next/navigation";

// The pharmacist portal has its own session store and login screen.
export default function PharmacistLoginPage() {
  redirect("/pharmacist/login");
}
