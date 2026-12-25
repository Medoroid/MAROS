import { redirect } from "next/navigation";

/** Medicine detail page — redirects to patient medicine detail. */
export default async function MedicineDetailPage({ params }) {
  const { id } = await params;
  redirect(`/patient/medicines/${id}`);
}