import { PrescriptionScreen } from "@/components/prescription-screen";

export const instant = false; // cacheComponents: this route reads dynamic params.

export const metadata = {
  title: "رفع الروشتة — MAROS",
  description: "اختار صورة الروشتة عشان مراجعة الصيدلي في النسخة الكاملة.",
  robots: { index: false },
};

export default async function PrescriptionPage({ params }) {
  const { id } = await params;
  return <PrescriptionScreen id={id} />;
}
