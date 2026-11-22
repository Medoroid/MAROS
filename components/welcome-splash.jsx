"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { LoadingIntro } from "@/components/auth";

/** Splash screen — holds the intro for 2s, then continues to /login. */
export function WelcomeSplash() {
  const router = useRouter();
  useEffect(() => {
    sessionStorage.setItem("maros-intro-seen", "1");
    const timer = window.setTimeout(() => router.replace("/login"), 2000);
    return () => window.clearTimeout(timer);
  }, [router]);
  return <LoadingIntro />;
}
