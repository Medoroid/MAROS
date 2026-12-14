"use client";

import { forwardRef } from "react";
import { ArrowLeft, Pill, Building2, Warehouse, Users, CheckCircle, ArrowRight, Shield, Zap, Globe } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui";

export const LandingHero = () => {
  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-navy/5 via-background to-background pt-20 pb-16 md:pt-32 md:pb-24">
      {/* Background decorative elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
        <div className="absolute -top-40 -right-40 w-80 h-80 rounded-full bg-navy/10 blur-3xl" />
        <div className="absolute -bottom-40 -left-40 w-80 h-80 rounded-full bg-teal/10 blur-3xl" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full bg-brand-blue/5 blur-3xl" />
      </div>

      <div className="relative mx-auto max-w-6xl px-4 md:px-6">
        {/* Logo & Badge */}
        <div className="flex items-center justify-center gap-3 mb-8">
          <div className="flex items-center gap-2">
            <div className="relative size-12 rounded-xl bg-navy flex items-center justify-center">
              <Pill className="size-6 text-white" />
            </div>
            <span className="font-brand text-2xl font-bold tracking-wide text-navy">MARO</span>
          </div>
          <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-teal/40 bg-teal/10 px-3 py-1 text-[11px] font-bold text-teal">
            <span className="size-1.5 rounded-full bg-teal animate-pulse" aria-hidden="true" />
            منصة تجريبية — بيانات وهمية
          </span>
        </div>

        {/* Main Headline */}
        <div className="text-center max-w-4xl mx-auto mb-10">
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-navy leading-tight mb-6">
            منصة الأدوية المتكاملة
            <br />
            <span className="text-teal">تربط المريض بالصيدلية والمخزن</span>
          </h1>
          <p className="text-lg md:text-xl text-muted-foreground leading-relaxed max-w-3xl mx-auto">
            ابحث عن أدويتك، قارن الأسعار بين الصيدليات، واطلب التوريد من المخازن مباشرة.
            منظومة رقمية واحدة تخدم المرضى والصيادلة والمخازن في مصر.
          </p>
        </div>

        {/* Role Selection CTAs */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-16">
          <Button size="lg" className="w-full sm:w-auto gap-2" asChild>
            <Link href="/auth/patient/login">
              <Users className="size-5" />
              دخول المريض
            </Link>
          </Button>
          <Button size="lg" variant="teal" className="w-full sm:w-auto gap-2" asChild>
            <Link href="/auth/pharmacist/login">
              <Building2 className="size-5" />
              دخول الصيدلي
            </Link>
          </Button>
          <Button size="lg" variant="outline" className="w-full sm:w-auto gap-2" asChild>
            <Link href="/auth/warehouse/login">
              <Warehouse className="size-5" />
              دخول المخزن
            </Link>
          </Button>
        </div>

        {/* Trust Indicators */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 max-w-4xl mx-auto">
          {[
            { icon: Shield, label: "بيانات آمنة", desc: "تخزين محلي مشفر" },
            { icon: Zap, label: "سرعة فائقة", desc: "بحث ومقارنة فورية" },
            { icon: Globe, label: "عربي 100%", desc: "واجهة RTL كاملة" },
            { icon: CheckCircle, label: "مجاني للتجربة", desc: "بدون بطاقة ائتمان" },
          ].map((item, i) => (
            <div key={i} className="text-center p-4 rounded-xl bg-card border border-border hover:border-teal/30 transition-colors">
              <div className="mx-auto mb-3 size-12 rounded-xl bg-teal/10 flex items-center justify-center">
                <item.icon className="size-6 text-teal" />
              </div>
              <p className="font-semibold text-navy">{item.label}</p>
              <p className="text-xs text-muted-foreground mt-1">{item.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};