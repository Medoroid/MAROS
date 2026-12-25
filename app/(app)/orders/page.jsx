import { redirect } from "next/navigation";

/** Orders page — redirects to patient orders. */
export default function OrdersPage() {
  redirect("/patient/orders");
}