"use client";

import { LandingHero } from "@/components/landing/LandingHero";
import { RoleSelection } from "@/components/landing/RoleSelection";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { Features } from "@/components/landing/Features";
import { FAQ } from "@/components/landing/FAQ";
import { Footer } from "@/components/landing/Footer";
import { DemoBadge } from "@/components/maros";

export default function LandingPage() {
  return (
    <>
      <DemoBadge />
      <main className="min-h-screen">
        <LandingHero />
        <RoleSelection />
        <HowItWorks />
        <Features />
        <FAQ />
      </main>
      <Footer />
    </>
  );
}