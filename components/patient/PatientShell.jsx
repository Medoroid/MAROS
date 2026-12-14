"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  Building2,
  ChevronLeft,
  FileImage,
  Heart,
  Home,
  LifeBuoy,
  LogOut,
  MapPin,
  Menu,
  Package,
  Search,
  ShoppingBag,
  User,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Logo } from "@/components/maros";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { n } from "@/lib/data";
import { mockAuthService } from "@/lib/auth/auth-service";
import { mockPatientService } from "@/services/mock/patient.service";
import { Button } from "@/components/ui";
import { Avatar } from "@/components/ui";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuLabel } from "@/components/ui";

const nav = [
  { to: "/patient/dashboard", label: "الرئيسية", icon: Home },
  { to: "/patient/medicines", label: "بحث الأدوية", icon: Search },
  { to: "/patient/cart", label: "السلة", icon: ShoppingBag },
  { to: "/patient/orders", label: "طلباتي", icon: Package },
  { to: "/patient/prescriptions", label: "وصفاتي", icon: FileImage },
  { to: "/patient/saved-medicines", label: "محفوظاتي", icon: Heart },
  { to: "/patient/pharmacies", label: "الصيدليات", icon: Building2 },
  { to: "/patient/search-history", label: "سجل البحث", icon: Search },
  { to: "/patient/notifications", label: "الإشعارات", icon: Bell },
  { to: "/patient/profile", label: "الملف الشخصي", icon: User },
  { to: "/patient/settings", label: "الإعدادات", icon: User },
  { to: "/patient/help", label: "المساعدة", icon: LifeBuoy },
];

function isActive(path, to) {
  return to === "/patient/dashboard" ? path === to : path.startsWith(to);
}

function NavLink({ item, path, onNavigate, counts }) {
  const badge =
    item.to === "/patient/notifications"
      ? counts.notifications
      : item.to === "/patient/saved-medicines"
        ? counts.favorites
        : item.to === "/patient/cart"
          ? counts.cart
          : 0;
  return (
    <Link
      href={item.to}
      onClick={onNavigate}
      className={cn(
        "flex h-10 items-center gap-3 rounded px-3 text-sm font-semibold transition-colors",
        isActive(path, item.to) ? "bg-navy/10 text-navy" : "text-white/70 hover:bg-navy/10 hover:text-white",
      )}
    >
      <item.icon className="size-4 shrink-0" />
      <span className="flex-1">{item.label}</span>
      {badge > 0 && <span className="tabular rounded bg-teal px-1.5 text-[10px] text-primary-foreground">{n(badge)}</span>}
    </Link>
  );
}

function FavoritesDot({ count }) {
  if (!count) return null;
  return <span className="tabular rounded bg-teal px-1.5 text-[10px] text-primary-foreground">{n(count)}</span>;
}

function DemoTag({ className }) {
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

export function PatientShell({ children }) {
  const path = usePathname();
  const router = useRouter();
  const { logout: storeLogout } = useStore();
  const [mobileMenu, setMobileMenu] = useState(false);
  const [profileMenu, setProfileMenu] = useState(false);
  const [session, setSession] = useState(null);
  const [counts, setCounts] = useState({ cart: 0, favorites: 0, notifications: 0 });
  const count = counts.cart;
  const unread = counts.notifications;

  useEffect(() => {
    let mounted = true;
    mockAuthService.getCurrentUser().then((user) => {
      if (mounted && user) setSession(user);
    });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    let mounted = true;
    Promise.all([
      mockPatientService.getCart(),
      mockPatientService.getFavoritesCount(),
      mockPatientService.getUnreadNotificationCount(),
    ])
      .then(([cart, favorites, notifications]) => {
        if (mounted) setCounts({ cart: cart.count, favorites, notifications });
      })
      .catch(() => {
        /* keep the last known counts */
      });
    return () => {
      mounted = false;
    };
  }, [path]);

  async function onLogout() {
    await mockAuthService.logout();
    await storeLogout();
    setSession(null);
    setProfileMenu(false);
    setMobileMenu(false);
    toast.success("تم تسجيل الخروج من الحساب التجريبي.");
    router.push("/auth/patient/login");
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Desktop sidebar — RTL: fixed to the inline-end (right) */}
      <aside className="fixed inset-y-0 end-0 z-40 hidden w-60 flex-col bg-navy text-white md:flex">
        <div className="flex h-16 items-center border-b border-white/10 px-4">
          <Link href="/patient/dashboard" aria-label="MARO — بوابة المريض">
            <Logo />
            <span className="block text-[10px] text-white/60 ms-2">بوابة المريض</span>
          </Link>
        </div>
        <nav aria-label="التنقل الرئيسي" className="flex-1 space-y-1 overflow-y-auto p-3">
          {nav.map((item) => (
            <NavLink key={item.to} item={item} path={path} onNavigate={() => setMobileMenu(false)} counts={counts} />
          ))}
        </nav>
        <div className="space-y-2 border-t border-white/10 p-3">
          <DemoTag className="border-white/20 bg-white/5 text-white/80" />
          <Link href="/" className="block px-3 py-1 text-[11px] text-white/60 hover:text-white">
            العودة للصفحة الرئيسية
          </Link>
        </div>
      </aside>

      {/* Desktop header */}
      <header className="sticky top-0 z-30 hidden h-16 items-center gap-3 border-b bg-card px-4 md:flex md:me-60">
        <span className="text-sm font-semibold text-navy">بوابة المريض</span>
        <span className="text-xs text-muted-foreground">/ MARO</span>
        <div className="ms-auto flex items-center gap-2">
          <DemoTag />
          <Link
            href="/patient/notifications"
            aria-label={unread > 0 ? `الإشعارات — ${n(unread)} تحديث جديد` : "الإشعارات"}
            className="relative grid size-9 place-items-center rounded border text-muted-foreground hover:bg-muted"
          >
            <Bell className="size-4" />
            {unread > 0 && (
              <span className="tabular absolute -start-1 -top-1 grid min-w-4 place-items-center rounded-full bg-teal px-1 text-[10px] text-primary-foreground">
                {n(unread)}
              </span>
            )}
          </Link>
          <Link
            href="/patient/cart"
            className="relative flex h-9 items-center gap-2 rounded border px-2 text-xs font-semibold text-navy hover:bg-muted"
          >
            <ShoppingBag className="size-4" />
            <span className="hidden lg:inline">السلة</span>
            {count > 0 && <span className="tabular rounded bg-teal px-1.5 text-[10px] text-primary-foreground">{n(count)}</span>}
          </Link>
          <div className="relative">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  className="h-9 gap-2 px-2"
                  aria-label="قائمة المستخدم"
                >
                  <Avatar
                    src={session?.avatar}
                    fallback={session?.name || "مستخدم"}
                    size="sm"
                  />
                  <span className="hidden sm:inline max-w-24 truncate font-semibold text-navy">
                    {session?.name || "حساب تجريبي"}
                  </span>
                  <ChevronLeft className="size-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuLabel className="flex items-center gap-2">
                  <User className="size-4 text-teal" />
                  <span>ملف المريض</span>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => { router.push("/patient/profile"); setProfileMenu(false); }}>
                  <User className="size-4" /> الملف الشخصي
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => { router.push("/patient/settings"); setProfileMenu(false); }}>
                  <User className="size-4" /> الإعدادات
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={onLogout} destructive>
                  <LogOut className="size-4" /> تسجيل الخروج
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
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
          <Link href="/patient/notifications" aria-label="الإشعارات" className="relative grid size-9 place-items-center rounded border">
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
                  isActive(path, item.to) ? "bg-navy/10 text-navy" : "text-muted-foreground",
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
      <nav aria-label="التنقل السريع" className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t bg-card md:hidden">
        {nav.slice(0, 5).map((item) => (
          <Link
            key={item.to}
            href={item.to}
            className={cn(
              "flex h-16 flex-col items-center justify-center gap-1 text-[10px] font-semibold",
              isActive(path, item.to) ? "text-navy" : "text-muted-foreground",
            )}
          >
            {item.to === "/patient/saved-medicines" && (
              <>
                <item.icon className="size-5" />
                <span className="flex items-center gap-1">
                  {item.label}
                  <FavoritesDot count={counts.favorites} />
                </span>
              </>
            )}
            {item.to !== "/patient/saved-medicines" && (
              <>
                <item.icon className="size-5" />
                {item.label}
              </>
            )}
          </Link>
        ))}
      </nav>
    </div>
  );
}