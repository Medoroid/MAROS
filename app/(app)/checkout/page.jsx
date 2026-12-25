import { redirect } from "next/navigation";

/** Checkout page — redirects to patient checkout. */
export default function CheckoutPage() {
  redirect("/patient/checkout");
}