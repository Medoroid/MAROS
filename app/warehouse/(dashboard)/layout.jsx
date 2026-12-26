"use client";

import Link from "next/link";
import { BarChart3, Bell, Boxes, Building2, ClipboardList, LayoutDashboard, Pill, RotateCcw, Settings, Tag, Truck, Warehouse } from "lucide-react";
import { BusinessShell } from "@/components/dashboard/business-shell";
import { DashboardLocaleProvider, useDashboardLocale } from "@/components/dashboard/locale";
import { RoleUnauthorized } from "@/components/dashboard/role-unauthorized";
import { DashSkeleton } from "@/components/dashboard/ui";
import { WarehouseProvider, useWarehouse } from "@/components/warehouse/warehouse-provider";
import { isDemoEnabled } from "@/lib/auth/demo-mode";

const NAV_SECTIONS = [
  {
    label: "نظرة عامة",
    labelEn: "Overview",
    links: [{ to: "/warehouse/dashboard", label: "لوحة التحكم", labelEn: "Dashboard", icon: LayoutDashboard }],
  },
  {
    label: "العمليات",
    labelEn: "Operations",
    links: [
      { to: "/warehouse/orders", label: "طلبات الشراء", labelEn: "Purchase orders", icon: ClipboardList },
      { to: "/warehouse/inventory", label: "المخزون", labelEn: "Inventory", icon: Boxes },
      { to: "/warehouse/offers", label: "العروض", labelEn: "Offers", icon: Tag },
      { to: "/warehouse/shipments", label: "الشحنات", labelEn: "Shipments", icon: Truck },
      { to: "/warehouse/returns", label: "المرتجعات", labelEn: "Returns", icon: RotateCcw },
      { to: "/warehouse/customers", label: "العملاء", labelEn: "Customers", icon: Building2 },
      { to: "/warehouse/reports", label: "التقارير", labelEn: "Reports", icon: BarChart3 },
    ],
  },
  {
    label: "الكتالوج",
    labelEn: "Catalogue",
    links: [{ to: "/warehouse/medicines", label: "الأدوية", labelEn: "Medicines", icon: Pill }],
  },
  {
    label: "الحساب",
    labelEn: "Account",
    links: [
      { to: "/warehouse/notifications", label: "الإشعارات", labelEn: "Notifications", icon: Bell },
      { to: "/warehouse/profile", label: "بيانات المخزن", labelEn: "Warehouse profile", icon: Warehouse },
      { to: "/warehouse/settings", label: "الإعدادات", labelEn: "Settings", icon: Settings },
    ],
  },
];

function WarehouseChrome({ children }) {
  const { session, ready, unread, logout } = useWarehouse();
  const { tr } = useDashboardLocale();

  if (!ready) {
    return (
      <div className="mx-auto max-w-5xl space-y-3 p-6">
        <DashSkeleton className="h-12 w-64" />
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => <DashSkeleton key={i} className="h-24" />)}
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="min-h-screen px-4 py-16">
        <RoleUnauthorized
          roleLabelAr="مدير المخزن"
          roleLabelEn="warehouse access"
          loginPath="/warehouse/login"
          homePath="/"
        />
        {isDemoEnabled() && (
          <p className="mt-6 text-center text-[10px] text-muted-foreground">
            {tr("حساب العرض: warehouse@demo.maro — كلمة المرور demo1234", "Demo account: warehouse@demo.maro — password demo1234")}
          </p>
        )}
        <div className="mt-2 text-center">
          <Link href="/warehouse/login" className="text-xs font-bold text-brand-blue">{tr("فتح شاشة الدخول", "Open sign-in")}</Link>
        </div>
      </div>
    );
  }

  return (
    <BusinessShell
      portalLabel={tr("بوابة المخزن", "Warehouse portal")}
      portalLabelEn="Warehouse portal"
      sessionName={session.name}
      sessionRoleLabel={tr("مدير المخزن — w1", "Warehouse manager — w1")}
      navSections={NAV_SECTIONS}
      notificationsHref="/warehouse/notifications"
      profileHref="/warehouse/profile"
      loginPath="/warehouse/login"
      unread={unread}
      logout={logout}
    >
      {children}
    </BusinessShell>
  );
}

export default function WarehouseDashboardLayout({ children }) {
  return (
    <DashboardLocaleProvider className="min-h-screen bg-background">
      <WarehouseProvider>
        <WarehouseChrome>{children}</WarehouseChrome>
      </WarehouseProvider>
    </DashboardLocaleProvider>
  );
}
