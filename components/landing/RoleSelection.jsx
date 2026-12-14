"use client";

import { forwardRef } from "react";
import Link from "next/link";
import { Pill, Building2, Warehouse, Users, Truck, Search, Package, CreditCard, MapPin, Clock, Shield, BarChart, Bell, Settings, ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui";
import { Card, CardContent } from "@/components/ui";

const roles = [
  {
    key: "patient",
    icon: Users,
    iconBg: "bg-blue-100 text-blue-600",
    title: "المريض",
    subtitle: "ابحث واشترِ أدويتك بسهولة",
    description: "ابحث عن الدواء بالاسم أو المادة الفعالة، قارن الأسعار بين الصيدليات القريبة، احفظ أدويتك المفضلة، وتابع طلباتك حتى باب المنزل.",
    features: [
      { icon: Search, label: "بحث ذكي بالاسم والمادة الفعالة" },
      { icon: MapPin, label: "صيدليات قريبة مع الأسعار" },
      { icon: Pill, label: "حفظ الأدوية المفضلة" },
      { icon: Package, label: "تتبع الطلب حتى التسليم" },
    ],
    cta: "دخول بوابة المريض",
    href: "/auth/patient/login",
    color: "blue",
    gradient: "from-blue-500 to-blue-600",
  },
  {
    key: "pharmacist",
    icon: Building2,
    iconBg: "bg-green-100 text-green-600",
    title: "الصيدلي",
    subtitle: "إدارة المخزون والتوريد بذكاء",
    description: "أدر مخزون صيدليتك، ابحث عن الأدوية في المخازن، قارن الأسعار والعروض، أنشئ طلبات توريد، وتابع الشحنات والمرتجعات.",
    features: [
      { icon: Package, label: "إدارة مخزون كاملة (CRUD)" },
      { icon: BarChart, label: "مقارنة أسعار المخازن" },
      { icon: Truck, label: "طلب توريد ومتابعة شحنات" },
      { icon: Settings, label: "تقارير المخزون والمشتريات" },
    ],
    cta: "دخول بوابة الصيدلي",
    href: "/auth/pharmacist/login",
    color: "green",
    gradient: "from-green-500 to-green-600",
  },
  {
    key: "warehouse",
    icon: Warehouse,
    iconBg: "bg-purple-100 text-purple-600",
    title: "المخزن",
    subtitle: "إدارة الكتالوج والمبيعات بفعالية",
    description: "أدر كتالوج الأدوية، المخزون بالتشغيلات، الأسعار والعروض، استقبل طلبات الصيدليات، جهز الشحنات، وأدر المرتجعات والعملاء.",
    features: [
      { icon: Pill, label: "كتالوج أدوية شامل" },
      { icon: Shield, label: "مخزون بالتشغيلات والتواريخ" },
      { icon: CreditCard, label: "إدارة أسعار وعروض مرنة" },
      { icon: Users, label: "إدارة عملاء الصيدليات" },
    ],
    cta: "دخول بوابة المخزن",
    href: "/auth/warehouse/login",
    color: "purple",
    gradient: "from-purple-500 to-purple-600",
  },
];

export const RoleSelection = () => {
  return (
    <section className="py-16 md:py-24 bg-background" aria-labelledby="role-selection-heading">
      <div className="mx-auto max-w-6xl px-4 md:px-6">
        <div className="text-center mb-16">
          <h2 id="role-selection-heading" className="text-3xl md:text-4xl font-bold text-navy mb-4">
            اختر دورك للبدء
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            كل دور له بوابة مخصصة بصلاحيات وواجهة مصممة لاحتياجاته. اختر دورك لتجربة النسخة التجريبية.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {roles.map((role) => (
            <RoleCard key={role.key} role={role} />
          ))}
        </div>

        {/* Admin Access Link */}
        <div className="mt-12 text-center">
          <p className="text-sm text-muted-foreground mb-3">
            هل أنت مدير نظام؟ <Link href="/admin/login" className="text-brand-blue hover:underline font-medium">دخول المشرفين</Link>
          </p>
          <p className="text-xs text-muted-foreground/70">
            وصول محدود لإدارة المنصة والمستخدمين والاعتمادات
          </p>
        </div>
      </div>
    </section>
  );
};

function RoleCard({ role }) {
  const Icon = role.icon;
  return (
    <Card className="relative overflow-hidden h-full transition-all hover:shadow-xl hover:-translate-y-1">
      {/* Colored top border */}
      <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r" style={{ background: role.gradient }} />

      <CardContent className="p-6 pt-8 flex flex-col h-full">
        {/* Icon */}
        <div className="mb-4">
          <div className={cn("inline-flex size-14 rounded-2xl items-center justify-center mb-4", role.iconBg)}>
            <Icon className="size-7" aria-hidden="true" />
          </div>
        </div>

        {/* Title & Subtitle */}
        <div className="mb-4">
          <h3 className="text-2xl font-bold text-navy mb-1">{role.title}</h3>
          <p className="text-muted-foreground text-sm">{role.subtitle}</p>
        </div>

        {/* Description */}
        <p className="text-sm text-muted-foreground leading-relaxed mb-6 flex-1">
          {role.description}
        </p>

        {/* Features */}
        <ul className="space-y-3 mb-6" role="list">
          {role.features.map((feature, i) => (
            <li key={i} className="flex items-start gap-3 text-sm text-navy/80">
              <span className={cn("size-5 rounded-lg flex-shrink-0 flex items-center justify-center", `bg-${role.color}-50 text-${role.color}-600`)}>
                <feature.icon className="size-3" aria-hidden="true" />
              </span>
              <span>{feature.label}</span>
            </li>
          ))}
        </ul>

        {/* CTA Button */}
        <Button
          asChild
          className="w-full mt-auto"
          variant={role.color === "blue" ? "primary" : role.color === "green" ? "teal" : "teal"}
        >
          <Link href={role.href}>
            {role.cta}
            <ArrowLeft className="size-4" aria-hidden="true" />
          </Link>
        </Button>
      </CardContent>
    </Card>
  );
}