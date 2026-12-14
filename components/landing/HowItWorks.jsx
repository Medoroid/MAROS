"use client";

import { forwardRef } from "react";
import { Search, Building2, Warehouse, Package, Truck, MapPin, CheckCircle, Clock } from "lucide-react";
import { cn } from "@/lib/utils";

const steps = [
  {
    number: "01",
    icon: Search,
    title: "ابحث عن دوائك",
    patientDesc: "ابحث بالاسم التجاري، المادة الفعالة، أو الشركة المصنعة. فلاتر متقدمة للسعر والتوفر والشكل الدوائي.",
    pharmacistDesc: "ابحث في كتالوج المخازن، قارن الأسعار والعروض والكميات المتاحة من موردين متعددين.",
    warehouseDesc: "أدر كتالوج الأدوية الرئيسي، أضف أصناف جديدة، وصنفها بالفعالة والشركة والتركيز.",
  },
  {
    number: "02",
    icon: Building2,
    title: "قارن واختر",
    patientDesc: "شاهد قائمة الصيدليات المتوفر لديها الدواء مع الأسعار، المسافات، وأوقات العمل. اختر الأنسب لك.",
    pharmacistDesc: "قارن عروض المخازن بجانب بعضها: السعر، الخصم، الكمية، وسرعة التوصيل. اختر أفضل عرض.",
    warehouseDesc: "راجع طلبات الصيدليات، تحقق من توفر المخزون، واقبل أو رفض مع توضيح السبب.",
  },
  {
    number: "03",
    icon: Warehouse,
    title: "أنشئ الطلب",
    patientDesc: "أضف للسلة، اختر العنوان وطريقة الدفع، وارفع الروشتة إن لزم. اطلب بثقة.",
    pharmacistDesc: "أضف للعربة من مخازن مختلفة (سلة واحدة لكل مخزن)، راجع الإجمالي، وأرسل طلب التوريد.",
    warehouseDesc: "جهز الطلبات المقبولة، حجز الكميات، وولّد شحنة ب رقم تتبع وموعد تسليم متوقع.",
  },
  {
    number: "04",
    icon: Truck,
    title: "تتبع واستلم",
    patientDesc: "تابع حالة طلبك: تم الاستلام → التجهيز → خرج للتوصيل → تم التسليم. إشعارات فورية.",
    pharmacistDesc: "تابع شحنتك: قيد التجهيز → جاهز → مشحون → تم التسليم. أكد الاستلام وأضف للمخزون تلقائياً.",
    warehouseDesc: "أدر الشحنات والمرتجعات. فحص المرتجعات وإعادتها للمخزون أو إتلافها حسب النتيجة.",
  },
];

export const HowItWorks = () => {
  return (
    <section className="py-16 md:py-24 bg-muted/30" aria-labelledby="how-it-works-heading">
      <div className="mx-auto max-w-6xl px-4 md:px-6">
        <div className="text-center mb-16">
          <h2 id="how-it-works-heading" className="text-3xl md:text-4xl font-bold text-navy mb-4">
            كيف تعمل MARO؟
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            أربع خطوات بسيطة تربط الجميع في منظومة واحدة سلسة. العملية تختلف قليلاً حسب دورك.
          </p>
        </div>

        {/* Role Tabs */}
        <div className="mb-12" role="tablist" aria-label="اختر الدور لعرض الخطوات">
          <div className="flex flex-wrap justify-center gap-2">
            {["patient", "pharmacist", "warehouse"].map((role) => (
              <button
                key={role}
                role="tab"
                aria-selected={role === "patient"}
                className="px-4 py-2 rounded-full text-sm font-semibold transition-all"
                style={{
                  background: role === "patient" ? "var(--navy)" : "var(--muted)",
                  color: role === "patient" ? "white" : "var(--navy)",
                }}
              >
                {role === "patient" && "👤 المريض"}
                {role === "pharmacist" && "🏥 الصيدلي"}
                {role === "warehouse" && "🏭 المخزن"}
              </button>
            ))}
          </div>
        </div>

        {/* Steps */}
        <div className="space-y-8">
          {steps.map((step, index) => (
            <StepCard key={index} step={step} index={index} />
          ))}
        </div>
      </div>
    </section>
  );
};

function StepCard({ step, index }) {
  const isEven = index % 2 === 0;
  return (
    <div className={cn("flex flex-col md:flex-row gap-8 items-center", isEven ? "" : "md:flex-row-reverse")}>
      {/* Step Number & Icon */}
      <div className={cn("flex-shrink-0 w-20 md:w-24", isEven ? "md:me-4" : "md:ms-4")}>
        <div className="relative">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-16 h-16 rounded-full bg-navy/5 border border-navy/10" />
          <div className="relative flex size-16 items-center justify-center rounded-full bg-navy text-white font-bold text-xl">
            {step.number}
          </div>
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 size-20 rounded-full bg-gradient-to-r from-navy to-teal opacity-10 blur-lg" />
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 max-w-2xl">
        <div className="flex items-center gap-3 mb-3">
          <div className="size-10 rounded-xl bg-navy/10 flex items-center justify-center">
            <step.icon className="size-5 text-navy" aria-hidden="true" />
          </div>
          <h3 className="text-xl font-bold text-navy">{step.title}</h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
          <div className="p-3 rounded-lg bg-blue-50 border border-blue-100">
            <p className="font-semibold text-blue-700 mb-1">👤 المريض</p>
            <p className="text-blue-600">{step.patientDesc}</p>
          </div>
          <div className="p-3 rounded-lg bg-green-50 border border-green-100">
            <p className="font-semibold text-green-700 mb-1">🏥 الصيدلي</p>
            <p className="text-green-600">{step.pharmacistDesc}</p>
          </div>
          <div className="p-3 rounded-lg bg-purple-50 border border-purple-100">
            <p className="font-semibold text-purple-700 mb-1">🏭 المخزن</p>
            <p className="text-purple-600">{step.warehouseDesc}</p>
          </div>
        </div>
      </div>
    </div>
  );
}