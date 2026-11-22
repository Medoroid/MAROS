import { AddressEditScreen } from "@/components/address-edit-screen";

export const instant = false; // cacheComponents: this route reads the ?id= search param.

export const metadata = {
  title: "عنوان التوصيل — MAROS",
  description: "ضيف أو عدّل عنوان التوصيل وتفاصيل العمارة والدور والشقة.",
};

export default async function AddressEditPage({ searchParams }) {
  const sp = await searchParams;
  return <AddressEditScreen id={typeof sp?.id === "string" ? sp.id : null} />;
}
