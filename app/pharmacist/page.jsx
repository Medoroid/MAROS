import { redirect } from "next/navigation";

export const instant = false; // redirect-only segment; never expected to render instantly

export default function PharmacistIndex() {
  redirect("/pharmacist/dashboard");
}
