"use client";

import { forwardRef } from "react";
import {
  Pill,
  Building2,
  Warehouse,
  Users,
  Search,
  MapPin,
  Tag,
  BarChart,
  Shield,
  Bell,
  Globe,
  Zap,
  CreditCard,
  Package,
  Clock,
  Settings,
  Layers,
  Network,
  Award,
  Car,
} from "lucide-react";
import { cn } from "@/lib/utils";

const features = [
  // Patient Features
  { category: "patient", icon: Search, title: "بحث ذكي شامل", desc: "ابحث بالاسم التجاري، المادة الفعالة، التركيز، الشكل الدوائي، أو الشركة المصنعة. نتائج فورية.", color: "blue" },
  { category: "patient", icon: MapPin, title: "صيدليات قريبة", desc: "عرض الصيدليات المتوفر لديها الدواء مع الأسعار، المسافة، أوقات العمل، وموقع على الخريطة.", color: "blue" },
  { category: "patient", icon: Tag, title: "مقارنة الأسعار", desc: "جدول مقارنة واضح يوضح سعر كل صيدلية، التوفر، ورسوم التوصيل. اختر الأرخص أو الأسرع.", color: "blue" },
  { category: "patient", icon: Pill, title: "الأدوية المحفوظة", desc: "احفظ أدويتك المفضلة، أضف ملاحظات، وفعّل تنبيهات الأسعار عند انخفاض السعر.", color: "blue" },
  { category: "patient", icon: Package, title: "تتبع الطلبات", desc: "متابعة حالة الطلب خطوة بخطوة مع إشعارات فورية: استلام، تجهيز، شحن، تسليم.", color: "blue" },
  { category: "patient", icon: Clock, title: "سجل البحث", desc: "اعرض تاريخ بحثك السابق مع عدد النتائج، وأعد البحث بنقرة واحدة.", color: "blue" },

  // Pharmacist Features
  { category: "pharmacist", icon: Pill, title: "إدارة المخزون الكاملة", desc: "إضافة/تعديل/حذف الأدوية، تتبع التشغيلات، تواريخ الصلاحية، تنبيهات النقص والانتهاء.", color: "green" },
  { category: "pharmacist", icon: BarChart, title: "مقارنة المخازن", desc: "شاهد جميع الموردين المتاحين لدواء معين مع مقارنة الأسعار، الخصومات، والكميات.", color: "green" },
  { category: "pharmacist", icon: Package, title: "طلبات التوريد", desc: "سلة مشتريات ذكية (مخزن واحد لكل سلة)، مراجعة الطلب، وإرساله للمخزن بضغطة واحدة.", color: "green" },
  { category: "pharmacist", icon: Car, title: "متابعة الشحنات", desc: "تتبع الشحنات الواردة، تأكيد الاستلام، تحديث المخزون تلقائياً، وإدارة المرتجعات.", color: "green" },
  { category: "pharmacist", icon: CreditCard, title: "العروض والخصومات", desc: "تصفح عروض المخازن النشطة، مقارنة الخصومات، ومعرفة أفضل الصفقات المتاحة.", color: "green" },
  { category: "pharmacist", icon: Settings, title: "تقارير شاملة", desc: "تقارير المخزون، المشتريات، الأسعار، الموردين، والأصناف الأكثر طلباً مع رسوم بيانية.", color: "green" },

  // Warehouse Features
  { category: "warehouse", icon: Layers, title: "كتالوج الأدوية الرئيسي", desc: "إدارة شاملة للأدوية: الأسماء، المواد الفعالة، التركيزات، الأشكال، الشركات، والباركود.", color: "purple" },
  { category: "warehouse", icon: Warehouse, title: "مخزون بالتشغيلات", desc: "تتبع الكميات: الإجمالية، المتاحة، المحجوزة، الواردة، التالفة. حركات مخزون مدققة.", color: "purple" },
  { category: "warehouse", icon: CreditCard, title: "إدارة الأسعار المرنة", desc: "سعر التكلفة، سعر البيع، هامش الربح، تسعير بالجملة، وسجل تغيير الأسعار الكامل.", color: "purple" },
  { category: "warehouse", icon: Tag, title: "نظام العروض المتقدم", desc: "إنشاء عروض بنسب أو مبالغ ثابتة، تواريخ محددة، كميات دنيا/قصوى، وشرائح مستهدفة.", color: "purple" },
  { category: "warehouse", icon: Users, title: "إدارة عملاء الصيدليات", desc: "CRM متكامل: بيانات الصيدليات، سجل الطلبات، إجمالي المشتريات، التصنيف، وحدود الائتمان.", color: "purple" },
  { category: "warehouse", icon: Network, title: "إدارة الطلبات والشحن", desc: "سير عمل كامل: مراجعة → قبول/رفض → تجهيز → شحن → تسليم. مع حجز المخزون الآلي.", color: "purple" },

  // Platform Features
  { category: "platform", icon: Shield, title: "أمان وخصوصية", desc: "بيانات تجريبية محلية فقط، لا توجد اتصالات خارجية. كلمات مرور مشفرة محلياً.", color: "teal" },
  { category: "platform", icon: Globe, title: "دعم عربي كامل", desc: "واجهة RTL أصلية، خط Cairo العربي، أرقام عربية-هندية، وتواريخ عربية.", color: "teal" },
  { category: "platform", icon: Zap, title: "أداء فائق", desc: "Next.js 16، React 19، Tailwind CSS v4. تحميل فوري، انتقالات سلسة.", color: "teal" },
  { category: "platform", icon: Award, title: "جاهز للإنتاج", desc: "بنية خدمات قابلة للاستبدال بـ API حقيقي، عقود واجهات موثقة، وأنماط تصميم متسقة.", color: "teal" },
];

const categoryLabels = {
  patient: { label: "المريض", icon: Users, color: "blue" },
  pharmacist: { label: "الصيدلي", icon: Building2, color: "green" },
  warehouse: { label: "المخزن", icon: Warehouse, color: "purple" },
  platform: { label: "المنصة", icon: Shield, color: "teal" },
};

export const Features = () => {
  return (
    <section className="py-16 md:py-24 bg-background" aria-labelledby="features-heading">
      <div className="mx-auto max-w-6xl px-4 md:px-6">
        <div className="text-center mb-16">
          <h2 id="features-heading" className="text-3xl md:text-4xl font-bold text-navy mb-4">
            مزايا المنصة
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            كل دور يحصل على أدوات مصممة خصيصاً لاحتياجاته، مع تجربة موحدة وسلسة عبر المنصة.
          </p>
        </div>

        {/* Category Filter */}
        <div className="flex flex-wrap justify-center gap-2 mb-12" role="tablist" aria-label="تصفية المزايا حسب الدور">
          {Object.entries(categoryLabels).map(([key, cat]) => (
            <button
              key={key}
              role="tab"
              aria-selected={key === "patient"}
              className={cn(
                "px-4 py-2 rounded-full text-sm font-semibold transition-all",
                key === "patient"
                  ? "bg-navy text-white"
                  : "bg-muted text-navy hover:bg-navy/10"
              )}
            >
              <cat.icon className="size-4 inline-block me-1" aria-hidden="true" />
              {cat.label}
            </button>
          ))}
        </div>

        {/* Features Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" role="list">
          {features.map((feature, index) => (
            <FeatureCard key={index} feature={feature} index={index} />
          ))}
        </div>
      </div>
    </section>
  );
};

function FeatureCard({ feature, index }) {
  const Icon = feature.icon;
  const colorClasses = {
    blue: "bg-blue-50 text-blue-600 border-blue-100",
    green: "bg-green-50 text-green-600 border-green-100",
    purple: "bg-purple-50 text-purple-600 border-purple-100",
    teal: "bg-teal-50 text-teal-600 border-teal-100",
  };

  return (
    <article className={cn("surface p-6 h-full transition-all hover:shadow-lg hover:-translate-y-1", colorClasses[feature.color])} role="listitem">
      <div className="flex items-start gap-4">
        <div className={cn("flex-shrink-0 size-12 rounded-xl flex items-center justify-center", colorClasses[feature.color].replace("bg-", "bg-").replace("text-", "bg-").replace("border-", "bg-"))}>
          <Icon className="size-6" style={{ color: `var(--${feature.color}-600)` }} aria-hidden="true" />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="font-bold text-navy mb-2">{feature.title}</h3>
          <p className="text-sm text-muted-foreground leading-relaxed">{feature.desc}</p>
        </div>
      </div>
    </article>
  );
}