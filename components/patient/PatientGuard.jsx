"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Logo } from "@/components/maros";
import { mockAuthService } from "@/lib/auth/auth-service";
import { isHttpMode, routeForRole } from "@/lib/auth/http-session";

export function PatientGuard({ children }) {
  const router = useRouter();
  const pathname = usePathname();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    mockAuthService
      .getCurrentUser()
      .then((session) => {
        if (!active) return;
        if (!session || session.role !== "patient") {
          // A signed-in user of another role (e.g. admin) is routed to their
          // own dashboard instead of being stuck at the patient login.
          if (session?.role && isHttpMode()) {
            router.replace(routeForRole(session.role));
            return;
          }
          const next = encodeURIComponent(pathname || "/patient/dashboard");
          router.replace(`/auth/patient/login?next=${next}`);
          return;
        }
        setReady(true);
      })
      .catch(() => {
        if (active) router.replace("/auth/patient/login");
      });
    return () => {
      active = false;
    };
  }, [pathname, router]);

  if (!ready) {
    return (
      <div className="grid min-h-screen place-items-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <Logo />
          <p className="text-sm text-muted-foreground">جارٍ التحقق من جلسة المريض…</p>
        </div>
      </div>
    );
  }

  return children;
}
