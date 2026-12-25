"use client";

import { useState } from "react";
import { Search, Mail, MessageSquare, LifeBuoy, BookOpen, ChevronDown, ChevronUp } from "lucide-react";
import { Button } from "@/components/ui";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui";
import { cn } from "@/lib/utils";
import { isDemoEnabled } from "@/lib/auth/demo-mode";
import { getDataMode } from "@/lib/auth/data-mode";

const faqs = [
  {
    category: "general",
    q: "ما هي منصة MARO؟",
    a: "MARO هي منصة رقمية متكاملة تربط المرضى بالصيدليات ومخازن الأدوية في مصر. تتيح للمريض البحث عن الأدوية ومقارنة الأسعار، وللصيدلي إدارة المخزون والتوريد من المخازن، وللمخزن إدارة الكتالوج والمبيعات والطلبات.",
  },
  {
    category: "general",
    q: "كيف أبحث عن دواء وأقارن الأسعار؟",
    a: "من صفحة «بحث الأدوية» ابحث بالاسم التجاري أو المادة الفعالة أو الشركة المصنعة، ثم افتح تفاصيل الدواء لمقارنة الأسعار والتوفر في الصيدليات المسجلة.",
  },
  {
    category: "account",
    q: "كيف أدخل للمنصة؟",
    a: "سجّل الدخول بحساب المريض من صفحة تسجيل الدخول، أو أنشئ حساباً جديداً ببريدك الإلكتروني. يمكنك أيضاً استخدام تسجيل الدخول عبر Google عند تفعيله.",
  },
  {
    category: "account",
    q: "ماذا أفعل إذا نسيت كلمة المرور؟",
    a: "استخدم رابط «نسيت كلمة المرور» في صفحة الدخول، وسنرسل إليك رابط إعادة التعيين على بريدك الإلكتروني المسجل.",
  },
  {
    category: "usage",
    q: "كيف أطلب دواءً وأتابع طلبي؟",
    a: "أضف الدواء من صيدلية متوفرة إلى السلة، ثم أكمل الطلب باختيار عنوان التوصيل وطريقة الدفع. يمكنك متابعة حالة الطلب وتحميل الروشتة من صفحة «طلباتي».",
  },
  {
    category: "usage",
    q: "متى أحتاج إلى رفع روشتة طبية؟",
    a: "بعض الأدوية مصنّفة بوصفة طبية (Rx). عند إضافة هذه الأدوية ستُطلب منك صورة روشتة بصيغة JPG أو PNG أو WebP بحد أقصى ٥ ميجابايت، وتراجعها الصيدلية قبل التجهيز.",
  },
  {
    category: "technical",
    q: "هل تدعم المنصة اللغة العربية؟",
    a: "نعم، تدعم المنصة العربية RTL بشكل كامل في جميع صفحات بوابة المريض.",
  },
  {
    category: "technical",
    q: "أين تُحفظ بياناتي؟",
    a: "تُحفظ بيانات الحساب والسلة والطلبات وسجل البحث في قاعدة بيانات الخادم المرتبط بالمنصة، وليس في متصفحك.",
  },
];

const categories = [
  { id: "all", label: "الكل", icon: BookOpen },
  { id: "general", label: "عام", icon: LifeBuoy },
  { id: "account", label: "الحساب", icon: Mail },
  { id: "usage", label: "الاستخدام", icon: MessageSquare },
  { id: "technical", label: "تقني", icon: LifeBuoy },
];

export default function HelpClient() {
  const [activeCategory, setActiveCategory] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [openIndex, setOpenIndex] = useState(0);

  const demoEnabled = isDemoEnabled() && getDataMode() === "mock";
  const filteredFaqs = faqs.filter(faq => {
    const matchesCategory = activeCategory === "all" || faq.category === activeCategory;
    const matchesSearch = !searchQuery ||
      faq.q.toLowerCase().includes(searchQuery.toLowerCase()) ||
      faq.a.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-navy">مركز المساعدة</h1>
        <p className="text-muted-foreground mt-2">
          ابحث عن إجابات لأسئلتك أو تواصل مع فريق الدعم
        </p>
      </div>

      {/* Search & Categories */}
      <Card>
        <CardContent className="p-6">
          <div className="space-y-4">
            <div className="relative max-w-xl">
              <Search className="absolute start-4 top-1/2 -translate-y-1/2 size-5 text-muted-foreground" />
              <input
                type="search"
                placeholder="ابحث في الأسئلة الشائعة..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="w-full h-12 rounded-lg border bg-background ps-12 pe-4 text-base outline-none focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/10 placeholder:text-muted-foreground"
              />
            </div>
            <div className="flex flex-wrap gap-2" role="tablist">
              {categories.map(cat => (
                <button
                  key={cat.id}
                  role="tab"
                  aria-selected={activeCategory === cat.id}
                  onClick={() => setActiveCategory(cat.id)}
                  className={cn(
                    "flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all",
                    activeCategory === cat.id
                      ? "bg-navy text-white"
                      : "bg-muted text-navy hover:bg-navy/10"
                  )}
                >
                  <cat.icon className="size-4" />
                  {cat.label}
                </button>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* FAQ List */}
      <section aria-labelledby="faq-heading">
        <h2 id="faq-heading" className="sr-only">الأسئلة الشائعة</h2>
        {filteredFaqs.length === 0 ? (
          <EmptyState
            illustration="search"
            title="لا توجد نتائج"
            description="جرب تغيير التصنيف أو كلمات البحث"
            action={{
              label: "مسح البحث",
              onClick: () => setSearchQuery(""),
              variant: "outline",
            }}
          />
        ) : (
          <div className="space-y-4" role="list">
            {filteredFaqs.map((faq, index) => (
              <FAQItem
                key={index}
                index={index}
                question={faq.q}
                answer={faq.a}
                isOpen={openIndex === index}
                onToggle={() => setOpenIndex(openIndex === index ? -1 : index)}
              />
            ))}
          </div>
        )}
      </section>

      {/* Contact Form */}
      <section>
        <h2 className="text-2xl font-bold text-navy mb-4">تواصل معنا</h2>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MessageSquare className="size-5" />
              أرسل لنا رسالة
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-muted-foreground">
              لأي استفسار أو شكوى تتعلق بطلبك أو حسابك، تواصل مع فريق الدعم عبر البريد الإلكتروني وسيتم الرد عليك في أقرب وقت.
            </p>
            <Button asChild className="gap-2">
              <a href="mailto:support@maro.demo?subject=MARO%20Support">
                <Mail className="size-4" />
                مراسلة فريق الدعم
              </a>
            </Button>
          </CardContent>
        </Card>
      </section>

      {/* Contact Info */}
      <section>
        <h2 className="text-2xl font-bold text-navy mb-4">معلومات التواصل</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <ContactCard icon={Mail} title="البريد الإلكتروني" value="support@maro.demo" href="mailto:support@maro.demo" />
          {demoEnabled && (
            <ContactCard icon={MessageSquare} title="الدعم الفني" value="support@demo.maro" href="mailto:support@demo.maro?subject=MAROS%20Support" />
          )}
        </div>
      </section>
    </div>
  );
}

function FAQItem({ index, question, answer, isOpen, onToggle }) {
  return (
    <article className="surface overflow-hidden" role="listitem">
      <button
        type="button"
        onClick={onToggle}
        className="w-full flex items-center justify-between p-5 text-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue focus-visible:ring-offset-2"
        aria-expanded={isOpen}
        aria-controls={`faq-answer-${index}`}
      >
        <span className="font-semibold text-navy pr-4">{question}</span>
        <span className="flex-shrink-0" aria-hidden="true">
          {isOpen ? (
            <ChevronUp className="size-5 text-navy transition-transform" />
          ) : (
            <ChevronDown className="size-5 text-muted-foreground transition-transform" />
          )}
        </span>
      </button>
      <div
        id={`faq-answer-${index}`}
        role="region"
        aria-labelledby={`faq-question-${index}`}
        className={cn("overflow-hidden transition-all duration-200", isOpen ? "max-h-96 opacity-100" : "max-h-0 opacity-0")}
      >
        <div className="px-5 pb-5 text-sm text-muted-foreground leading-relaxed" dangerouslySetInnerHTML={{ __html: answer }} />
      </div>
    </article>
  );
}

function EmptyState({ illustration, title, description, action }) {
  return (
    <div className="surface mx-auto max-w-md px-6 py-10 text-center">
      <div className="mx-auto mb-4">{illustrations[illustration] || illustrations.default}</div>
      <h3 className="text-base font-bold text-navy">{title}</h3>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{description}</p>
      {action && <Button variant={action.variant || "primary"} onClick={action.onClick} className="mt-5">{action.label}</Button>}
    </div>
  );
}

const illustrations = {
  default: (
    <svg className="size-16 text-muted-foreground/50" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
    </svg>
  ),
  search: (
    <svg className="size-16 text-muted-foreground/50" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
    </svg>
  ),
};

function ContactCard({ icon: Icon, title, value, href }) {
  return (
    <a href={href} className="surface p-6 text-center hover:shadow-lg transition-shadow">
      <div className="mx-auto mb-3 size-12 rounded-xl bg-navy/10 flex items-center justify-center">
        <Icon className="size-6 text-navy" />
      </div>
      <h4 className="font-semibold text-navy mb-1">{title}</h4>
      <p className="text-sm text-muted-foreground">{value}</p>
    </a>
  );
}