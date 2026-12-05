import { Suspense } from "react";
import { connection } from "next/server";
import { MedicinesScreen } from "@/components/pharmacist/medicines-screen";

export const metadata = {
  title: "بحث الأدوية في المخازن — بوابة الصيدلي — MAROS",
  description: "ابحث بالاسم أو المادة الفعالة وصفِ حسب المخزن والسعر والتوفر.",
};

export const instant = false;

export default async function MedicinesPage() {
  await connection();
  return (
    <Suspense fallback={null}>
      <MedicinesScreen />
    </Suspense>
  );
}
