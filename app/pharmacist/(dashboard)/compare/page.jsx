import { CompareScreen } from "@/components/pharmacist/compare-screen";

export const instant = false; // demo data loads client-side; navigation intentionally blocks

export const metadata = {
  title: "مقارنة أسعار المخازن — بوابة الصيدلي — MAROS",
  description: "قارن عروض عدة مخازن لدواء واحد من حيث السعر والخصم والكمية.",
};

export default function ComparePage() {
  return <CompareScreen />;
}
