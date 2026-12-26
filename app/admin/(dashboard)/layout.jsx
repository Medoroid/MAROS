"use client";

import Link from "next/link";
import {
  Activity,
  Bell,
  Building2,
  BarChart4,
  CheckCircle2,
  ClipboardList,
  FolderTree,
  LayoutDashboard,
  Pill,
  Settings,
  ShieldCheck,
  Store,
  Tag,
  Users,
  Warehouse,
} from "lucide-react";
import { BusinessShell } from "@/components/dashboard/business-shell";
import { DashboardLocaleProvider, useDashboardLocale } from "@/components/dashboard/locale";
import { RoleUnauthorized } from "@/components/dashboard/role-unauthorized";
import { DashSkeleton } from "@/components/dashboard/ui";
import { AdminProvider, useAdmin } from "@/components/admin/admin-provider";
import { isDemoEnabled } from "@/lib/auth/demo-mode";
import { ADMIN_ROLE_LABEL } from "@/lib/admin/permissions";
import { isHttpMode } from "@/lib/auth/http-session";

const NAV_SECTIONS = [
  {
    label: "نظرة عامة",
    labelEn: "Overview",
    links: [{ to: "/admin/dashboard", label: "لوحة المنصة", labelEn: "Platform dashboard", icon: LayoutDashboard }],
  },
  {
    label: "الحسابات والجهات",
    labelEn: "Accounts & organisations",
    links: [
      { to: "/admin/users", label: "المستخدمون", labelEn: "Users", icon: Users },
      { to: "/admin/pharmacies", label: "الصيدليات", labelEn: "Pharmacies", icon: Store },
      { to: "/admin/warehouses", label: "المخازن", labelEn: "Warehouses", icon: Warehouse },
    ],
  },
  {
    label: "المنصة",
    labelEn: "Platform",
    links: [
      { to: "/admin/medicines", label: "كتالوج الأدوية", labelEn: "Medicine catalogue", icon: Pill },
      { to: "/admin/orders", label: "مركز الطلبات", labelEn: "Orders center", icon: ClipboardList },
      { to: "/admin/categories", label: "التصنيفات", labelEn: "Categories", icon: FolderTree },
      { to: "/admin/roles", label: "الأدوار", labelEn: "Roles", icon: ShieldCheck },
      { to: "/admin/approvals", label: "الاعتمادات", labelEn: "Approvals", icon: CheckCircle2 },
      { to: "/admin/offers", label: "عروض المنصة", labelEn: "Platform offers", icon: Tag },
      { to: "/admin/analytics", label: "التحليلات", labelEn: "Analytics", icon: BarChart4 },
    ],
  },
  {
    label: "المتابعة",
    labelEn: "Monitoring",
    links: [
      { to: "/admin/notifications", label: "الإشعارات", labelEn: "Notifications", icon: Bell },
      { to: "/admin/activity", label: "سجل النشاط", labelEn: "Activity log", icon: Activity },
      { to: "/admin/settings", label: "إعدادات المنصة", labelEn: "Platform settings", icon: Settings },
    ],
  },
];

function AdminChrome({ children }) {
  const { session, ready, unread, logout, can } = useAdmin();
  const { tr } = useDashboardLocale();

  if (!ready) {
    return (
      <div className="mx-auto max-w-6xl space-y-3 p-6">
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
          roleLabelAr="إدارة المنصة"
          roleLabelEn="platform administration"
          loginPath="/admin/login"
          homePath="/"
        />
        <p className="mt-6 text-center text-[10px] text-muted-foreground">
          {isHttpMode() || !isDemoEnabled()
            ? tr(
                "سجّل الدخول بحسابك الحقيقي — الدور والصلاحيات تأتي من الخادم.",
                "Sign in with your real account — role and permissions come from the server.",
              )
            : tr(
                "حسابا العرض: admin@demo.maro و superadmin@demo.maro — كلمة المرور demo1234",
                "Demo accounts: admin@demo.maro and superadmin@demo.maro — password demo1234",
              )}
        </p>
        <div className="mt-2 text-center">
          <Link href="/admin/login" className="text-xs font-bold text-brand-blue">
            {tr("فتح شاشة دخول الإدارة", "Open admin sign-in")}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <BusinessShell
      portalLabel={tr("إدارة المنصة", "Platform administration")}
      portalLabelEn="Platform administration"
      sessionName={session.name}
      sessionRoleLabel={ADMIN_ROLE_LABEL[session.adminRole] ?? session.adminRole}
      navSections={NAV_SECTIONS}
      notificationsHref="/admin/notifications"
      profileHref="/admin/settings"
      loginPath="/admin/login"
      unread={unread}
      logout={logout}
    >
      {!can("dashboard.view") && (
        <div className="mb-4 flex items-center gap-2 border border-warning/30 bg-soft-warning px-3 py-2 text-xs font-semibold text-warning">
          <ShieldCheck className="size-4" />
          {tr("هذا الدور لا يملك صلاحية عرض لوحة المنصة.", "This role lacks dashboard.view.")}
        </div>
      )}
      {children}
    </BusinessShell>
  );
}

export default function AdminDashboardLayout({ children }) {
  return (
    <DashboardLocaleProvider className="min-h-screen bg-background">
      <AdminProvider>
        <AdminChrome>{children}</AdminChrome>
      </AdminProvider>
    </DashboardLocaleProvider>
  );
}
