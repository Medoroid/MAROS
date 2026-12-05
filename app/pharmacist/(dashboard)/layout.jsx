"use client";

import { usePharmacist } from "@/components/pharmacist/pharmacist-provider";
import { PharmacistShell } from "@/components/pharmacist/pharmacist-shell";
import { UnauthorizedScreen } from "@/components/pharmacist/unauthorized-screen";
import { PhSkeleton } from "@/components/pharmacist/ui";

/** Client-side demo guard. Real authorization replaces this with a server session. */
export default function PharmacistDashboardLayout({ children }) {
  const { session, ready } = usePharmacist();

  if (!ready) {
    return (
      <div className="space-y-3 p-6" role="status" aria-label="جاري تحميل مساحة الصيدلي">
        <PhSkeleton className="h-8 w-56" />
        <PhSkeleton className="h-24 w-full" />
        <PhSkeleton className="h-40 w-full" />
      </div>
    );
  }

  if (!session) {
    return (
      <PharmacistShell>
        <UnauthorizedScreen />
      </PharmacistShell>
    );
  }

  return <PharmacistShell>{children}</PharmacistShell>;
}
