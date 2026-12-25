import { redirect } from "next/navigation";

/** Root page — redirects to patient dashboard. */
export default function HomePage() {
  redirect("/patient/dashboard");
}