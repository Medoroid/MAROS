import { redirect } from "next/navigation";

/** Account page — redirects to patient profile. */
export default function AccountPage() {
  redirect("/patient/profile");
}