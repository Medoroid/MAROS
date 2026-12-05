import { MedicineDetailsScreen } from "@/components/pharmacist/medicine-details-screen";

export const instant = false; // demo data loads client-side; navigation intentionally blocks

export const metadata = {
  title: "عروض المخزن — بوابة الصيدلي — MAROS",
  description: "قارن عروض المخازن لدواء واحد من حيث السعر والخصم والكمية المتاحة.",
};

export default function MedicineDetailsPage() {
  return <MedicineDetailsScreen />;
}
