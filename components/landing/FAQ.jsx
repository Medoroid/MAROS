"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { cn } from "@/lib/utils";
import { isDemoEnabled } from "@/lib/auth/demo-mode";

const faqs = [
  {
    q: "ما هي منصة MARO؟",
    a: "MARO هي منصة رقمية متكاملة تربط المرضى بالصيدليات ومخازن الأدوية في مصر. تتيح للمريض البحث عن الأدوية ومقارنة الأسعار، وللصيدلي إدارة المخزون والتوريد من المخازن، وللمخزن إدارة الكتالوج والمبيعات والطلبات.",
  },
  {
    q: "هل هذه النسخة النهائية أم تجريبية؟",
    a: "هذا نسخة تجريبية (Demo) كاملة الوظائف لكن ببيانات وهمية. جميع العمليات تعمل محلياً في متصفحك باستخدام localStorage. لا توجد اتصالات بخادم خارجي أو قاعدة بيانات حقيقية.",
  },
  {
    q: "كيف أدخل للمنصة؟",
    a: "اختر دورك من البطاقات الثلاث في الصفحة الرئيسية (مريض، صيدلي، مخزن)، ثم اضغط زر الدخول. سيتم توجيهك لصفحة تسجيل الدخول الخاصة بهذا الدور مع بيانات دخول تجريبية معدة مسبقاً.",
  },
  {
    q: "ما هي بيانات الدخول التجريبية؟",
    a: "جميع الأدوار تستخدم نفس كلمة المرور: <strong>demo1234</strong>. الإيميلات هي: <br/>• مريض: <code>patient@demo.maro</code><br/>• صيدلي: <code>pharmacist@demo.maro</code><br/>• مخزن: <code>warehouse@demo.maro</code><br/>• مشرف: <code>admin@demo.maro</code>",
  },
  {
    q: "هل يمكنني تجربة جميع الأدوار؟",
    a: "نعم، يمكنك تسجيل الخروج من دور والدخول بدور آخر في أي وقت. كل دور له بيانات منفصلة ومحلية (localStorage) لا تتداخل مع الأدوار الأخرى.",
  },
  {
    q: "هل البيانات حقيقية؟ هل يمكنني طلب دواء حقيقي؟",
    a: "<strong>لا.</strong> جميع البيانات وهمية ولأغراض العرض والتجربة فقط. الأسعار، الصيدليات، المخازن، الأدوية، والطلبات كلها بيانات تجريبية محددة مسبقاً. لا توجد أي خدمة توصيل أو دفع حقيقي.",
  },
  {
    q: "كيف أعيد تعيين البيانات التجريبية؟",
    a: "في كل بوابة (المريض، الصيدلي، المخزن، المشرف) يوجد زر \"إعادة تعيين البيانات التجريبية\" في الإعدادات أو صفحة الحساب. هذا يمسح localStorage الخاص بهذا الدور ويعيد البيانات البذرية الأصلية.",
  },
  {
    q: "هل تدعم المنصة اللغة الإنجليزية؟",
    a: "النسخة الحالية تدعم العربية RTL بشكل كامل. الدعم للإنجليزية (LTR) مخطط له في الإصدارات القادمة مع تبديل لغة في الشريط العلوي.",
  },
  {
    q: "ماذا يحدث لبياناتي عند إغلاق المتصفح؟",
    a: "البيانات محفوظة في localStorage الخاص بمتصفحك، لذا ستبقى متاحة عند إعادة فتح المنصة. يمكنك مسحها يدوياً من إعدادات المتصفح أو عبر زر إعادة التعيين في المنصة.",
  },
  {
    q: "هل يمكنني استخدام MARO في إنتاج حقيقي؟",
    a: "النسخة الحالية Frontend فقط ومصممة للتجربة والعرض. للربط بالإنتاج، يحتاج فريق Backend لتنفيذ APIs وفق العقود الموثقة في <code>API-CONTRACT-DRAFT.md</code>، ثم تبديل وضع البيانات من <code>MOCK</code> إلى <code>API</code> عبر متغير البيئة <code>NEXT_PUBLIC_DATA_MODE</code>.",
  },
];

export const FAQ = () => {
  const [openIndex, setOpenIndex] = useState(0);
  // Demo credentials are never advertised in production builds.
  const visibleFaqs = isDemoEnabled()
    ? faqs
    : faqs.filter((item) => item.q !== "ما هي بيانات الدخول التجريبية؟");

  return (
    <section className="py-16 md:py-24 bg-muted/30" aria-labelledby="faq-heading">
      <div className="mx-auto max-w-3xl px-4 md:px-6">
        <div className="text-center mb-12">
          <h2 id="faq-heading" className="text-3xl md:text-4xl font-bold text-navy mb-4">
            الأسئلة الشائعة
          </h2>
          <p className="text-lg text-muted-foreground">
            إجابات سريعة لأكثر الاستفسارات شيوعاً حول منصة MARO التجريبية.
          </p>
        </div>

        <div className="space-y-4" role="list">
          {visibleFaqs.map((faq, index) => (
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
      </div>
    </section>
  );
};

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