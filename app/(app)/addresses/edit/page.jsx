import { redirect } from "next/navigation";

/** Address edit page — redirects to patient address edit. */
export default async function AddressEditPage({ params, searchParams }) {
  const { id } = await params;
  const paramsObj = await searchParams;
  const qs = id ? `?id=${id}` : "";
  redirect(`/patient/addresses/edit${qs}`);
}