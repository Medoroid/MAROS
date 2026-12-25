import { redirect } from "next/navigation";

/** Search page — redirects to patient medicines search. */
export default async function SearchPage({ searchParams }) {
  const params = await searchParams;
  const q = params.q ? `?q=${encodeURIComponent(params.q)}` : "";
  redirect(`/patient/medicines${q}`);
}