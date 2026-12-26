"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  Bell,
  Building2,
  ChevronLeft,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  RotateCcw,
  Scale,
  Search,
  ShoppingCart,
  Store,
  Tag,
  Truck,
  Users,
  Warehouse,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Logo } from "@/components/maros";
import { usePharmacist } from "./pharmacist-provider";
import { usePatientOrders } from "./patient-orders-provider";
import { cn } from "@/lib/utils";
import { n } from "@/lib/data";
import { isDemoEnabled } from "@/lib/auth/demo-mode";

const dashboardLink = { to: "/pharmacist/dashboard", label: "لوحة التحكم", icon: LayoutDashboard };

/** Workflow A — patient → pharmacy. Always visually separated from supply. */
const patientNav = [{ to: "/pharmacist/patient-orders", label: "طلبات المرضى", icon: Users }];

/** Workflow B — pharmacy → warehouse. */
const supplyNav = [
  { to: "/pharmacist/medicines", label: "بحث الأدوية", icon: Search },
  { to: "/pharmacist/compare", label: "مقارنة الأسعار", icon: Scale },
  { to: "/pharmacist/purchase-cart", label: "سلة التوريد", icon: ShoppingCart },
  { to: "/pharmacist/orders", label: "طلبات توريد المخازن", icon: ClipboardList },
  { to: "/pharmacist/warehouses", label: "المخازن", icon: Warehouse },
  { to: "/pharmacist/notifications", label: "الإشعارات", icon: Bell },
  { to: "/pharmacist/profile", label: "الملف والصيدلية", icon: Building2 },
];

/** Operational management pages. */
const operationsNav = [
  { to: "/pharmacist/inventory", label: "المخزون", icon: Package },
  { to: "/pharmacist/suppliers", label: "الموردون", icon: Store },
  { to: "/pharmacist/offers", label: "العروض", icon: Tag },
  { to: "/pharmacist/shipments", label: "الشحنات", icon: Truck },
  { to: "/pharmacist/returns", label: "المرتجعات", icon: RotateCcw },
  { to: "/pharmacist/reports", label: "التقارير", icon: BarChart3 },
];

const nav = [dashboardLink, ...patientNav, ...supplyNav, ...operationsNav];
const mobilePrimary = [dashboardLink, patientNav[0], supplyNav[2], supplyNav[3]];

function isActive(path, to) {
  return to === "/pharmacist/dashboard" ? path === to : path.startsWith(to);
}

function NavLink({ item, path, onNavigate }) {
  return (
    <Link
      href={item.to}
      onClick={onNavigate}
      className={cn(
        "flex h-10 items-center gap-3 rounded px-3 text-sm font-semibold transition-colors",
        isActive(path, item.to) ? "bg-card/10 text-white" : "text-white/70 hover:bg-card/10 hover:text-white",
      )}
    >
      <item.icon className="size-4 shrink-0" />
      <span className="flex-1">{item.label}</span>
      {item.to === "/pharmacist/notifications" && <UnreadDot />}
      {item.to === "/pharmacist/patient-orders" && <PatientUnreadDot />}
      {item.to === "/pharmacist/purchase-cart" && <CartDot />}
    </Link>
  );
}

function NavLinks({ path, onNavigate }) {
  return (
    <>
      <NavLink item={dashboardLink} path={path} onNavigate={onNavigate} />
      <p className="px-3 pb-1 pt-3 text-[10px] font-bold uppercase tracking-wide text-white/45">طلبات المرضى</p>
      {patientNav.map((item) => <NavLink key={item.to} item={item} path={path} onNavigate={onNavigate} />)}
      <p className="px-3 pb-1 pt-3 text-[10px] font-bold uppercase tracking-wide text-white/45">توريد المخازن</p>
      {supplyNav.map((item) => <NavLink key={item.to} item={item} path={path} onNavigate={onNavigate} />)}
      <p className="px-3 pb-1 pt-3 text-[10px] font-bold uppercase tracking-wide text-white/45">التشغيل</p>
      {operationsNav.map((item) => <NavLink key={item.to} item={item} path={path} onNavigate={onNavigate} />)}
    </>
  );
}

function UnreadDot() {
  const { unread } = usePharmacist();
  if (!unread) return null;
  return <span className="tabular rounded bg-teal px-1.5 text-[10px] text-primary-foreground">{n(unread)}</span>;
}

function PatientUnreadDot() {
  const { unread } = usePatientOrders();
  if (!unread) return null;
  return <span className="tabular rounded bg-brand-blue px-1.5 text-[10px] text-white">{n(unread)}</span>;
}

function CartDot() {
  const { cartCount } = usePharmacist();
  if (!cartCount) return null;
  return <span className="tabular rounded bg-teal px-1.5 text-[10px] text-primary-foreground">{n(cartCount)}</span>;
}

function DemoTag({ className }) {
  if (!isDemoEnabled()) return null;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded border border-teal/40 bg-teal/10 px-2 py-1 text-[10px] font-bold text-teal",
        className,
      )}
    >
      <span className="size-1.5 rounded-full bg-teal" aria-hidden="true" />
      وضع تجريبي — بيانات وهمية
    </span>
  );
}

export function PharmacistShell({ children }) {
  const path = usePathname();
  const router = useRouter();
  const { session, unread, logout } = usePharmacist();
  const { unread: patientUnread } = usePatientOrders();
  const [mobileMenu, setMobileMenu] = useState(false);
  const [profileMenu, setProfileMenu] = useState(false);

  async function onLogout() {
    await logout();
    setProfileMenu(false);
    setMobileMenu(false);
    toast.success("تم تسجيل الخروج من الحساب التجريبي.");
    router.push("/pharmacist/login");
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Desktop sidebar — RTL: fixed to the inline-end (right) */}
      <aside className="fixed inset-y-0 end-0 z-40 hidden w-60 flex-col bg-navy text-white md:flex">
        <div className="flex h-16 items-center border-b border-white/10 px-4">
          <Link href="/pharmacist/dashboard" aria-label="MAROS — لوحة الصيدلي">
            <span className="font-brand text-base font-bold tracking-wide text-white">MAROS</span>
            <span className="block text-[10px] text-white/60">بوابة الصيدلي — تجريبي</span>
          </Link>
        </div>
        <nav aria-label="التنقل الرئيسي" className="flex-1 space-y-1 overflow-y-auto p-3">
          <NavLinks path={path} />
        </nav>
        <div className="space-y-2 border-t border-white/10 p-3">
          <DemoTag className="border-white/20 bg-white/5 text-white/80" />
          <Link href="/" className="block px-3 py-1 text-[11px] text-white/60 hover:text-white">
            العودة لواجهة المريض
          </Link>
        </div>
      </aside>

      {/* Desktop header */}
      <header className="sticky top-0 z-30 hidden h-16 items-center gap-3 border-b bg-card px-6 md:flex md:me-60">
        <span className="text-sm font-semibold text-navy">نظام توريد الصيدليات</span>
        <span className="text-xs text-muted-foreground">/ مساحة العمل</span>
        <div className="ms-auto flex items-center gap-2">
          <DemoTag />
          <Link
            href="/pharmacist/patient-orders"
            aria-label={patientUnread ? `طلبات المرضى — ${n(patientUnread)} جديد` : "طلبات المرضى"}
            className="flex h-9 items-center gap-1.5 rounded border px-2 text-xs font-semibold text-brand-blue hover:bg-soft-blue"
          >
            <Users className="size-4" /> طلبات المرضى
            {patientUnread > 0 && <span className="tabular rounded bg-brand-blue px-1.5 text-[10px] text-white">{n(patientUnread)}</span>}
          </Link>
          <Link
            href="/pharmacist/notifications"
            aria-label={unread ? `الإشعارات — ${n(unread)} غير مقروء` : "الإشعارات"}
            className="relative grid size-9 place-items-center rounded border text-muted-foreground hover:bg-muted"
          >
            <Bell className="size-4" />
            {unread > 0 && (
              <span className="tabular absolute -start-1 -top-1 grid min-w-4 place-items-center rounded-full bg-teal px-1 text-[10px] text-primary-foreground">
                {n(unread)}
              </span>
            )}
          </Link>
          <div className="relative">
            <button
              type="button"
              onClick={() => setProfileMenu((v) => !v)}
              aria-expanded={profileMenu}
              className="flex h-9 items-center gap-2 rounded border px-2 text-xs font-semibold text-navy hover:bg-muted"
            >
              <Building2 className="size-4" />
              <span className="max-w-32 truncate">{session?.name ?? "حساب تجريبي"}</span>
              <ChevronLeft className="size-3" />
            </button>
            {profileMenu && (
              <div className="absolute top-11 start-0 z-40 w-48 border bg-card p-1 text-sm">
                <Link href="/pharmacist/profile" onClick={() => setProfileMenu(false)} className="block rounded px-3 py-2 hover:bg-muted">
                  الملف والصيدلية
                </Link>
                <button
                  type="button"
                  onClick={onLogout}
                  className="flex w-full items-center gap-2 rounded px-3 py-2 text-start text-destructive hover:bg-soft-error"
                >
                  <LogOut className="size-4" /> تسجيل الخروج
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Mobile top bar */}
      <div className="sticky top-0 z-30 flex h-14 items-center border-b bg-card px-4 md:hidden">
        <Logo />
        <span className="ms-2 rounded border border-teal/40 bg-teal/10 px-1.5 py-0.5 text-[9px] font-bold text-teal">
          وضع تجريبي — بيانات وهمية
        </span>
        <div className="ms-auto flex items-center gap-1">
          <Link href="/pharmacist/notifications" aria-label="الإشعارات" className="relative grid size-9 place-items-center rounded border">
            <Bell className="size-4" />
            {unread > 0 && <span className="absolute -start-1 -top-1 size-2 rounded-full bg-teal" />}
          </Link>
          <button
            type="button"
            aria-label={mobileMenu ? "إغلاق القائمة" : "فتح القائمة"}
            aria-expanded={mobileMenu}
            onClick={() => setMobileMenu((v) => !v)}
            className="grid size-9 place-items-center rounded border"
          >
            {mobileMenu ? <X className="size-4" /> : <Menu className="size-4" />}
          </button>
        </div>
      </div>

      {/* Mobile drawer */}
      {mobileMenu && (
        <div className="fixed inset-x-0 top-14 z-30 border-b bg-card p-3 md:hidden">
          <nav aria-label="تنقل الجوال" className="grid grid-cols-2 gap-1">
            {nav.map((item) => (
              <Link
                key={item.to}
                href={item.to}
                onClick={() => setMobileMenu(false)}
                className={cn(
                  "flex items-center gap-2 rounded px-3 py-2 text-xs font-semibold",
                  isActive(path, item.to) ? "bg-soft-blue text-navy" : "text-muted-foreground",
                )}
              >
                <item.icon className="size-4" /> {item.label}
              </Link>
            ))}
          </nav>
          <div className="mt-3 flex items-center justify-between border-t pt-3">
            <DemoTag />
            <button type="button" onClick={onLogout} className="flex items-center gap-1 text-xs font-semibold text-destructive">
              <LogOut className="size-4" /> خروج
            </button>
          </div>
        </div>
      )}

      <main className="px-4 pb-24 pt-5 md:me-60 md:px-6 md:pb-10 md:pt-7">{children}</main>

      {/* Mobile bottom navigation */}
      <nav aria-label="التنقل السريع" className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t bg-card md:hidden">
        {mobilePrimary.map((item) => (
          <Link
            key={item.to}
            href={item.to}
            className={cn(
              "flex h-16 flex-col items-center justify-center gap-1 text-[10px] font-semibold",
              isActive(path, item.to) ? "text-navy" : "text-muted-foreground",
            )}
          >
            <item.icon className="size-5" />
            {item.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
