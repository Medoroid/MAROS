import { redirect } from "next/navigation";

/** Prescription upload page — redirects to patient prescription. */
export default async function PrescriptionPage({ params }) {
  const { id } = await params;
  redirect(`/patient/prescriptions/${id}`);
}