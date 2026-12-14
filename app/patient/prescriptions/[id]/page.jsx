import { redirect } from "next/navigation";

export default async function PrescriptionDetailsPage({ params }) {
  const { id } = await params;
  redirect(`/patient/orders/${encodeURIComponent(id)}`);
}
