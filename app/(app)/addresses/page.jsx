import { redirect } from "next/navigation";

/** Addresses page — redirects to patient addresses. */
export default function AddressesPage() {
  redirect("/patient/addresses");
}