import { Suspense } from "react";
import { connection } from "next/server";
import { SearchScreen } from "@/components/search-screen";

export const metadata = {
  title: "البحث عن دواء — MAROS",
  description: "ابحث باسم الدواء أو المادة الفعالة وقارن السعر والتوفر ومعاد التوصيل.",
};

/**
 * cacheComponents is enabled in this repo, so `export const dynamic` is not
 * available. Instead: connection() stops prerendering here (useSearchParams()
 * then returns the real query string during the server render), and
 * `instant = false` opts this route out of static-shell validation so it is
 * allowed to block — the first HTML already contains the matching results
 * instead of an empty Suspense fallback.
 */
export const instant = false;

export default async function SearchPage() {
  await connection();
  return (
    <Suspense fallback={null}>
      <SearchScreen />
    </Suspense>
  );
}
