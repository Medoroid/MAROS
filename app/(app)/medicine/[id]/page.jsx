import { notFound } from "next/navigation";
import { getMedicine } from "@/lib/data";
import { MedicineScreen } from "@/components/medicine-screen";

export const instant = false; // cacheComponents: this route reads dynamic params.

export async function generateMetadata({ params }) {
  const { id } = await params;
  const m = getMedicine(id);
  return {
    title: m ? `${m.nameAr} ${m.strength} — MAROS` : "دواء غير موجود — MAROS",
    description: m
      ? `قارن عروض ${m.nameAr} في الصيدليات القريبة: السعر والتوفر ومعاد التوصيل.`
      : "الدواء ده مش موجود.",
  };
}

export default async function MedicinePage({ params }) {
  // Known ids render the real page; unknown ids hit notFound() which streams
  // the designed 404. Under cacheComponents PPR the shell is already committed
  // as 200 at this point — Next.js then injects a `noindex` meta mid-stream
  // (documented framework behavior, see node_modules/next/dist/docs
  // 01-app/02-guides/streaming.md → "The HTTP contract / Status codes").
  const { id } = await params;
  if (!getMedicine(id)) notFound();
  return <MedicineScreen id={id} />;
}
