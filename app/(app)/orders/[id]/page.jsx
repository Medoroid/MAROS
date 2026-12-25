import { redirect } from "next/navigation";

/** Order detail page — redirects to patient order detail. */
export default async function OrderDetailPage({ params }) {
  const { id } = await params;
  redirect(`/patient/orders/${id}`);
}