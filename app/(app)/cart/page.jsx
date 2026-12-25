import { redirect } from "next/navigation";

/** Cart page — redirects to patient cart. */
export default function CartPage() {
  redirect("/patient/cart");
}