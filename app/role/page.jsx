import Link from "next/link";
import {
  ArrowLeft,
  BarChart,
  Building2,
  CreditCard,
  Package,
  Pill,
  Search,
  Shield,
  Truck,
  Users,
  Warehouse,
} from "lucide-react";
import { Button } from "@/components/ui";
import { Card, CardContent } from "@/components/ui";
import { Logo } from "@/components/maros";
import { cn } from "@/lib/utils";

export const metadata = {
  title: "اختر دورك — MAROS",
  description: "اختر دورك للبدء: المريض، الصيدلي، أو المخزن. كل دور له بوابة مخصصة بصلاحيات محددة من الخادم.",
};

/**
 * Public role selection — the three registration/login portals.
 *
 * Super Admin is intentionally NOT listed here: it is not a public role.
 * Administrators start at /admin/login and the backend routes them by their
 * real account role.
 */
const ROLES = [
  {
    key: "patient",
    icon: Users,
    iconBg: "bg-blue-100 text-blue-600",
    title: "المريض",
    subtitle: "ابحث واشترِ أدويتك بسهولة",
    description:
      "ابحث عن الدواء بالاسم أو المادة الفعالة، قارن الأسعار بين الصيدليات القريبة، احفظ أدويتك المفضلة، وتابع طلباتك حتى باب المنزل.",
    features: [
      { icon: Search, label: "بحث ذكي بالاسم والمادة الفعالة" },
      { icon: Package, label: "تتبع الطلب حتى التسليم" },
    ],
    cta: "دخول بوابة المريض",
    registerCta: "إنشاء حساب مريض",
    href: "/auth/patient/login",
    registerHref: "/auth/patient/register",
    color: "blue",
    gradient: "from-blue-500 to-blue-600",
  },
  {
    key: "pharmacist",
    icon: Building2,
    iconBg: "bg-green-100 text-green-600",
    title: "الصيدلي",
    subtitle: "إدارة المخزون والتوريد بذكاء",
    description:
      "أدر مخزون صيدليتك، ابحث عن الأدوية في المخازن، قارن الأسعار والعروض، أنشئ طلبات توريد، وتابع الشحنات والمرتجعات.",
    features: [
      { icon: Package, label: "إدارة مخزون كاملة" },
      { icon: Truck, label: "طلب توريد ومتابعة شحنات" },
    ],
    cta: "دخول بوابة الصيدلي",
    registerCta: "إنشاء حساب صيدلي",
    href: "/pharmacist/login",
    registerHref: "/pharmacist/register",
    color: "green",
    gradient: "from-green-500 to-green-600",
  },
  {
    key: "warehouse",
    icon: Warehouse,
    iconBg: "bg-purple-100 text-purple-600",
    title: "المخزن",
    subtitle: "إدارة الكتالوج والمبيعات بفعالية",
    description:
      "أدر كتالوج الأدوية، المخزون بالتشغيلات، الأسعار والعروض، استقبل طلبات الصيدليات، جهز الشحنات، وأدر المرتجعات.",
    features: [
      { icon: Pill, label: "كتالوج أدوية شامل" },
      { icon: CreditCard, label: "إدارة أسعار وعروض مرنة" },
    ],
    cta: "دخول بوابة المخزن",
    registerCta: "إنشاء حساب مخزن",
    href: "/warehouse/login",
    registerHref: "/warehouse/register",
    color: "purple",
    gradient: "from-purple-500 to-purple-600",
  },
];

export default function RoleSelectionPage() {
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-background/80 backdrop-blur sticky top-0 z-10">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 md:px-6">
          <Link href="/" aria-label="MAROS — الصفحة الرئيسية">
            <Logo className="h-9" />
          </Link>
          <Button asChild variant="ghost" size="sm">
            <Link href="/">
              <ArrowLeft className="size-4" aria-hidden="true" />
              الرئيسية
            </Link>
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-12 md:px-6 md:py-16">
        <div className="mb-10 text-center md:mb-14">
          <h1 className="text-3xl font-bold text-navy md:text-4xl">اختر دورك للبدء</h1>
          <p className="mx-auto mt-4 max-w-2xl text-base text-muted-foreground md:text-lg">
            كل دور له بوابة مخصصة بصلاحيات وواجهة مصممة لاحتياجاته. الدور يُحدَّد من الخادم بعد تسجيل الدخول، ولا يمكن تغييره من
            الواجهة.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {ROLES.map((role) => (
            <RoleCard key={role.key} role={role} />
          ))}
        </div>

        <p className="mx-auto mt-10 max-w-2xl text-center text-xs leading-6 text-muted-foreground/80">
          جميع الحسابات محمية بكلمة مرور قوية، وتُدار الجلسات برموز وصول قصيرة العمر مع إمكانية تسجيل الخروج من كل الأجهزة. إدارة
          المنصة لا تظهر ضمن خيارات التسجيل العام.
        </p>
      </main>

      <footer className="border-t py-6">
        <div className="mx-auto max-w-6xl px-4 text-center text-xs text-muted-foreground md:px-6">
          MARO © {new Date().getFullYear()} — منصة الأدوية المتكاملة
        </div>
      </footer>
    </div>
  );
}

function RoleCard({ role }) {
  const Icon = role.icon;
  return (
    <Card className="relative h-full overflow-hidden transition-all hover:-translate-y-1 hover:shadow-xl">
      <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r" style={{ background: role.gradient }} />
      <CardContent className="flex h-full flex-col p-6 pt-8">
        <div className={cn("mb-4 inline-flex size-14 items-center justify-center rounded-2xl", role.iconBg)}>
          <Icon className="size-7" aria-hidden="true" />
        </div>

        <div className="mb-4">
          <h2 className="mb-1 text-2xl font-bold text-navy">{role.title}</h2>
          <p className="text-sm text-muted-foreground">{role.subtitle}</p>
        </div>

        <p className="mb-6 flex-1 text-sm leading-relaxed text-muted-foreground">{role.description}</p>

        <ul className="mb-6 space-y-3" role="list">
          {role.features.map((feature, i) => (
            <li key={i} className="flex items-start gap-3 text-sm text-navy/80">
              <span
                className={cn(
                  "flex size-5 flex-shrink-0 items-center justify-center rounded-lg",
                  `bg-${role.color}-50 text-${role.color}-600`,
                )}
              >
                <feature.icon className="size-3" aria-hidden="true" />
              </span>
              <span>{feature.label}</span>
            </li>
          ))}
        </ul>

        <div className="mt-auto space-y-2">
          <Button asChild className="w-full" variant={role.color === "blue" ? "primary" : "teal"}>
            <Link href={role.href} data-testid={`role-card-${role.key}`}>
              {role.cta}
              <ArrowLeft className="size-4" aria-hidden="true" />
            </Link>
          </Button>
          <Button asChild variant="outline" className="w-full">
            <Link href={role.registerHref}>{role.registerCta}</Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
