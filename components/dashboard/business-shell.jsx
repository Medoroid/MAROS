"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Bell, ChevronLeft, LogOut, Menu, X } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { n } from "@/lib/data";
import { LocaleToggle, useDashboardLocale } from "./locale";

/**
 * One responsive business shell shared by the warehouse and admin portals.
 * Navigation is data-driven so routes are never duplicated per page.
 */
export function BusinessShell({
  portalLabel,
  portalLabelEn,
  sessionName,
  sessionRoleLabel,
  navSections,
  notificationsHref,
  profileHref,
  loginPath,
  unread = 0,
  logout,
  children,
}) {
  const path = usePathname();
  const router = useRouter();
  const { tr } = useDashboardLocale();
  const [mobileMenu, setMobileMenu] = useState(false);
  const [profileMenu, setProfileMenu] = useState(false);

  const allLinks = navSections.flatMap((section) => section.links);
  const mobilePrimary = allLinks.slice(0, 4);

  function isActive(to) {
    if (to.endsWith("/dashboard")) return path === to;
    return path === to || path.startsWith(`${to}/`);
  }

  async function onLogout() {
    await logout();
    setProfileMenu(false);
    setMobileMenu(false);
    toast.success(tr("تم تسجيل الخروج من الحساب التجريبي.", "Signed out of the demo account."));
    router.push(loginPath);
  }

  return (
    <div className="min-h-screen bg-background">
      <aside className="fixed inset-y-0 end-0 z-40 hidden w-60 flex-col bg-navy text-white md:flex">
        <div className="flex h-16 items-center border-b border-white/10 px-4">
          <Link href={allLinks[0]?.to ?? "/"} aria-label={`MAROS — ${portalLabel}`}>
            <span className="font-brand text-base font-bold tracking-wide text-white">MAROS</span>
            <span className="block text-[10px] text-white/60">{portalLabel}</span>
          </Link>
        </div>
        <nav aria-label={tr("التنقل الرئيسي", "Main navigation")} className="flex-1 space-y-1 overflow-y-auto p-3">
          {navSections.map((section) => (
            <div key={section.label} className="pb-2">
              {section.label && (
                <p className="px-3 pb-1 pt-3 text-[10px] font-bold uppercase tracking-wide text-white/45">
                  {tr(section.label, section.labelEn ?? section.label)}
                </p>
              )}
              {section.links.map((item) => (
                <Link
                  key={item.to}
                  href={item.to}
                  onClick={() => setMobileMenu(false)}
                  className={cn(
                    "flex h-10 items-center gap-3 rounded px-3 text-sm font-semibold transition-colors",
                    isActive(item.to) ? "bg-card/10 text-white" : "text-white/70 hover:bg-card/10 hover:text-white",
                  )}
                >
                  <item.icon className="size-4 shrink-0" />
                  <span className="flex-1">{tr(item.label, item.labelEn ?? item.label)}</span>
                  {item.to === notificationsHref && unread > 0 && (
                    <span className="tabular rounded bg-teal px-1.5 text-[10px] text-primary-foreground">{n(unread)}</span>
                  )}
                </Link>
              ))}
            </div>
          ))}
        </nav>
        <div className="space-y-2 border-t border-white/10 p-3">
          <span className="inline-flex items-center gap-1.5 rounded border border-white/20 bg-white/5 px-2 py-1 text-[10px] font-bold text-white/80">
            <span className="size-1.5 rounded-full bg-teal" aria-hidden="true" />
            {tr("وضع تجريبي — بيانات وهمية", "Demo mode — fictional data")}
          </span>
          <Link href="/" className="block px-3 py-1 text-[11px] text-white/60 hover:text-white">
            {tr("العودة إلى MAROS", "Back to MAROS")}
          </Link>
        </div>
      </aside>

      <header className="sticky top-0 z-30 hidden h-16 items-center gap-3 border-b bg-card px-6 md:flex md:me-60">
        <div className="min-w-0">
          <span className="block truncate text-sm font-semibold text-navy">{portalLabel}</span>
          <span className="block text-[10px] text-muted-foreground">{sessionRoleLabel}</span>
        </div>
        <div className="ms-auto flex items-center gap-2">
          <span className="hidden rounded border border-teal/40 bg-teal/10 px-2 py-1 text-[10px] font-bold text-teal lg:inline-flex">
            {tr("بيانات تجريبية", "Demo data")}
          </span>
          <LocaleToggle />
          <Link
            href={notificationsHref}
            aria-label={unread ? tr(`الإشعارات — ${n(unread)} غير مقروء`, `Notifications — ${n(unread)} unread`) : tr("الإشعارات", "Notifications")}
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
              <span className="grid size-5 place-items-center rounded-full bg-navy text-[9px] text-white">M</span>
              <span className="max-w-32 truncate">{sessionName ?? tr("حساب تجريبي", "Demo account")}</span>
              <ChevronLeft className="size-3" />
            </button>
            {profileMenu && (
              <div className="absolute top-11 start-0 z-40 w-52 border bg-card p-1 text-sm">
                <p className="px-3 pb-1 pt-2 text-[10px] font-semibold text-muted-foreground">{sessionRoleLabel}</p>
                {profileHref && (
                  <Link href={profileHref} onClick={() => setProfileMenu(false)} className="block rounded px-3 py-2 hover:bg-muted">
                    {tr("الملف الشخصي", "Profile")}
                  </Link>
                )}
                <button
                  type="button"
                  onClick={onLogout}
                  className="flex w-full items-center gap-2 rounded px-3 py-2 text-start text-destructive hover:bg-soft-error"
                >
                  <LogOut className="size-4" /> {tr("تسجيل الخروج", "Sign out")}
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <div className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b bg-card px-4 md:hidden">
        <Link href={allLinks[0]?.to ?? "/"} className="font-brand text-base font-bold text-navy">
          MAROS
        </Link>
        <span className="rounded border border-teal/40 bg-teal/10 px-1.5 py-0.5 text-[9px] font-bold text-teal">
          {tr("بيانات تجريبية", "Demo data")}
        </span>
        <div className="ms-auto flex items-center gap-1">
          <LocaleToggle />
          <Link href={notificationsHref} aria-label={tr("الإشعارات", "Notifications")} className="relative grid size-9 place-items-center rounded border">
            <Bell className="size-4" />
            {unread > 0 && <span className="absolute -start-1 -top-1 size-2 rounded-full bg-teal" />}
          </Link>
          <button
            type="button"
            aria-label={mobileMenu ? tr("إغلاق القائمة", "Close menu") : tr("فتح القائمة", "Open menu")}
            aria-expanded={mobileMenu}
            onClick={() => setMobileMenu((v) => !v)}
            className="grid size-9 place-items-center rounded border"
          >
            {mobileMenu ? <X className="size-4" /> : <Menu className="size-4" />}
          </button>
        </div>
      </div>

      {mobileMenu && (
        <div className="fixed inset-x-0 top-14 z-30 max-h-[calc(100dvh-3.5rem)] overflow-y-auto border-b bg-card p-3 md:hidden">
          <nav aria-label={tr("تنقل الجوال", "Mobile navigation")} className="grid grid-cols-2 gap-1">
            {allLinks.map((item) => (
              <Link
                key={item.to}
                href={item.to}
                onClick={() => setMobileMenu(false)}
                className={cn(
                  "flex items-center gap-2 rounded px-3 py-2 text-xs font-semibold",
                  isActive(item.to) ? "bg-soft-blue text-navy" : "text-muted-foreground",
                )}
              >
                <item.icon className="size-4" /> {tr(item.label, item.labelEn ?? item.label)}
              </Link>
            ))}
          </nav>
          <div className="mt-3 flex items-center justify-between border-t pt-3">
            <span className="text-[10px] text-muted-foreground">{sessionRoleLabel}</span>
            <button type="button" onClick={onLogout} className="flex items-center gap-1 text-xs font-semibold text-destructive">
              <LogOut className="size-4" /> {tr("خروج", "Sign out")}
            </button>
          </div>
        </div>
      )}

      <main className="min-w-0 px-4 pb-24 pt-5 md:me-60 md:px-6 md:pb-10 md:pt-7">{children}</main>

      <nav aria-label={tr("التنقل السريع", "Quick navigation")} className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t bg-card md:hidden">
        {mobilePrimary.map((item) => (
          <Link
            key={item.to}
            href={item.to}
            className={cn(
              "flex h-16 flex-col items-center justify-center gap-1 px-1 text-center text-[10px] font-semibold",
              isActive(item.to) ? "text-navy" : "text-muted-foreground",
            )}
          >
            <item.icon className="size-5" />
            <span className="line-clamp-1">{tr(item.label, item.labelEn ?? item.label)}</span>
          </Link>
        ))}
      </nav>
    </div>
  );
}
