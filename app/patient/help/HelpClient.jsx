"use client";

import { useState } from "react";
import { Search, Mail, Phone, MessageSquare, LifeBuoy, BookOpen, ChevronDown, ChevronUp, Send, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui";
import { Input } from "@/components/ui";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui";
import { Badge } from "@/components/ui";
import { cn } from "@/lib/utils";

const faqs = [
  {
    category: "general",
    q: "ما هي منصة MARO؟",
    a: "MARO هي منصة رقمية متكاملة تربط المرضى بالصيدليات ومخازن الأدوية في مصر. تتيح للمريض البحث عن الأدوية ومقارنة الأسعار، وللصيدلي إدارة المخزون والتوريد من المخازن، وللمخزن إدارة الكتالوج والمبيعات والطلبات.",
  },
  {
    category: "general",
    q: "هل هذه النسخة النهائية أم تجريبية؟",
    a: "هذا نسخة تجريبية (Demo) كاملة الوظائف لكن ببيانات وهمية. جميع العمليات تعمل محلياً في متصفحك باستخدام localStorage. لا توجد اتصالات بخادم خارجي أو قاعدة بيانات حقيقية.",
  },
  {
    category: "account",
    q: "كيف أدخل للمنصة؟",
    a: "اختر دورك من البطاقات الثلاث في الصفحة الرئيسية (مريض، صيدلي، مخزن)، ثم اضغط زر الدخول. سيتم توجيهك لصفحة تسجيل الدخول الخاصة بهذا الدور مع بيانات دخول تجريبية معدة مسبقاً.",
  },
  {
    category: "account",
    q: "ما هي بيانات الدخول التجريبية؟",
    a: "جميع الأدوار تستخدم نفس كلمة المرور: <strong>demo1234</strong>. الإيميلات هي: <br/>• مريض: <code>patient@demo.maro</code><br/>• صيدلي: <code>pharmacist@demo.maro</code><br/>• مخزن: <code>warehouse@demo.maro</code><br/>• مشرف: <code>admin@demo.maro</code>",
  },
  {
    category: "account",
    q: "هل يمكنني تجربة جميع الأدوار؟",
    a: "نعم، يمكنك تسجيل الخروج من دور والدخول بدور آخر في أي وقت. كل دور له بيانات منفصلة ومحلية (localStorage) لا تتداخل مع الأدوار الأخرى.",
  },
  {
    category: "usage",
    q: "هل البيانات حقيقية؟ هل يمكنني طلب دواء حقيقي؟",
    a: "<strong>لا.</strong> جميع البيانات وهمية ولأغراض العرض والتجربة فقط. الأسعار، الصيدليات، المخازن، الأدوية، والطلبات كلها بيانات تجريبية محددة مسبقاً. لا توجد أي خدمة توصيل أو دفع حقيقي.",
  },
  {
    category: "usage",
    q: "كيف أعيد تعيين البيانات التجريبية؟",
    a: "في كل بوابة (المريض، الصيدلي، المخزن، المشرف) يوجد زر \"إعادة تعيين البيانات التجريبية\" في الإعدادات أو صفحة الحساب. هذا يمسح localStorage الخاص بهذا الدور ويعيد البيانات البذرية الأصلية.",
  },
  {
    category: "technical",
    q: "هل تدعم المنصة اللغة الإنجليزية؟",
    a: "النسخة الحالية تدعم العربية RTL بشكل كامل. الدعم للإنجليزية (LTR) مخطط له في الإصدارات القادمة مع تبديل لغة في الشريط العلوي.",
  },
  {
    category: "technical",
    q: "ماذا يحدث لبياناتي عند إغلاق المتصفح؟",
    a: "البيانات محفوظة في localStorage الخاص بمتصفحك، لذا ستبقى متاحة عند إعادة فتح المنصة. يمكنك مسحها يدوياً من إعدادات المتصفح أو عبر زر إعادة التعيين في المنصة.",
  },
  {
    category: "technical",
    q: "هل يمكنني استخدام MARO في إنتاج حقيقي؟",
    a: "النسخة الحالية Frontend فقط ومصممة للتجربة والعرض. للربط بالإنتاج، يحتاج فريق Backend لتنفيذ APIs وفق العقود الموثقة في <code>API-CONTRACT-DRAFT.md</code>، ثم تبديل وضع البيانات من <code>MOCK</code> إلى <code>API</code> عبر متغير البيئة <code>NEXT_PUBLIC_DATA_MODE</code>.",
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
  const [contactForm, setContactForm] = useState({
    name: "",
    email: "",
    subject: "",
    message: "",
  });
  const [submitting, setSubmitting] = useState(false);

  const filteredFaqs = faqs.filter(faq => {
    const matchesCategory = activeCategory === "all" || faq.category === activeCategory;
    const matchesSearch = !searchQuery || 
      faq.q.toLowerCase().includes(searchQuery.toLowerCase()) ||
      faq.a.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    await new Promise(resolve => setTimeout(resolve, 1000));
    toast.success("تم إرسال رسالتك بنجاح! سنتواصل معك قريباً.");
    setContactForm({ name: "", email: "", subject: "", message: "" });
    setSubmitting(false);
  };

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
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4 max-w-2xl">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input
                  label="الاسم الكامل"
                  value={contactForm.name}
                  onChange={e => setContactForm(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="أحمد محمد"
                  required
                />
                <Input
                  label="البريد الإلكتروني"
                  type="email"
                  value={contactForm.email}
                  onChange={e => setContactForm(prev => ({ ...prev, email: e.target.value }))}
                  placeholder="ahmed@example.com"
                  required
                />
              </div>
              <Input
                label="الموضوع"
                value={contactForm.subject}
                onChange={e => setContactForm(prev => ({ ...prev, subject: e.target.value }))}
                placeholder="استفسار / شكوى / اقتراح"
                required
              />
              <div>
                <label className="block text-sm font-semibold text-navy mb-2">الرسالة</label>
                <textarea
                  value={contactForm.message}
                  onChange={e => setContactForm(prev => ({ ...prev, message: e.target.value }))}
                  rows={5}
                  className="w-full rounded-lg border bg-background p-3 text-sm outline-none focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/10 resize-y min-h-[120px]"
                  placeholder="اكتب رسالتك هنا..."
                  required
                />
              </div>
              <Button type="submit" loading={submitting} className="gap-2">
                <Send className="size-4" />
                {submitting ? "جاري الإرسال..." : "إرسال الرسالة"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </section>

      {/* Contact Info */}
      <section>
        <h2 className="text-2xl font-bold text-navy mb-4">معلومات التواصل</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <ContactCard icon={Mail} title="البريد الإلكتروني" value="support@maro.demo" href="mailto:support@maro.demo" />
          <ContactCard icon={Phone} title="الهاتف" value="+20 2 1234 5678" href="tel:+20212345678" />
          <ContactCard icon={MessageSquare} title="الدعم التجريبي" value="support@demo.maro" href="mailto:support@demo.maro?subject=MAROS%20Demo%20Support" />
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