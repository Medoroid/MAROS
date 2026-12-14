"use client";

import { forwardRef, useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, ChevronLeft, ChevronRight, LogOut, Menu, Search, Sun, Moon, User, Shield, Building2, Warehouse, LayoutDashboard } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "./Button";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuLabel } from "./DropdownMenu";
import { Avatar } from "./Avatar";
import { Badge } from "./Badge";

export const Header = forwardRef(
  ({
    title,
    subtitle,
    actions,
    user,
    notifications,
    onNotificationClick,
    onProfileClick,
    onLogout,
    className,
    showSearch = false,
    searchPlaceholder = "بحث...",
    onSearch,
    sidebarTrigger,
    ...props
  }, ref) => {
    const pathname = usePathname();
    const [searchQuery, setSearchQuery] = useState("");
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

    const unreadCount = notifications?.filter((n) => !n.read).length || 0;

    return (
      <header
        ref={ref}
        className={cn(
          "sticky top-0 z-30 border-b bg-card",
          "hidden h-16 items-center gap-3 px-4 md:flex",
          className
        )}
        {...props}
      >
        {sidebarTrigger}
        <div className="flex-1 flex items-center gap-4 min-w-0">
          {title && (
            <div className="flex flex-col min-w-0">
              <span className="text-sm font-semibold text-navy truncate">{title}</span>
              {subtitle && <span className="text-xs text-muted-foreground truncate">{subtitle}</span>}
            </div>
          )}
          {showSearch && (
            <div className="relative flex-1 max-w-md">
              <Search className="absolute start-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" aria-hidden="true" />
              <input
                type="search"
                placeholder={searchPlaceholder}
                value={searchQuery}
                onChange={(e) => { setSearchQuery(e.target.value); onSearch?.(e.target.value); }}
                className="w-full h-9 rounded-md border bg-background ps-10 pe-3 text-sm outline-none focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/10"
                aria-label="بحث"
              />
            </div>
          )}
        </div>
        <div className="ms-auto flex items-center gap-2">
          {actions}
          {notifications && notifications.length > 0 && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="relative">
                  <Bell className="size-5" />
                  {unreadCount > 0 && (
                    <span className="tabular absolute -start-1 -top-1 grid min-w-4 place-items-center rounded-full bg-teal px-1 text-[10px] text-primary-foreground">
                      {unreadCount > 9 ? "9+" : unreadCount}
                    </span>
                  )}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-80">
                <DropdownMenuLabel>الإشعارات</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {notifications.slice(0, 5).map((notification) => (
                  <DropdownMenuItem
                    key={notification.id}
                    onClick={() => onNotificationClick?.(notification)}
                    className={cn("p-2", !notification.read && "bg-soft-blue")}
                  >
                    <p className="font-medium text-sm text-navy">{notification.title}</p>
                    <p className="text-xs text-muted-foreground line-clamp-1">{notification.body}</p>
                    <p className="text-[10px] text-muted-foreground/70">{notification.time}</p>
                  </DropdownMenuItem>
                ))}
                {notifications.length > 5 && (
                  <DropdownMenuSeparator />
                )}
                <DropdownMenuItem
                  onClick={() => onNotificationClick?.({ viewAll: true })}
                  className="text-center text-brand-blue font-medium"
                >
                  عرض جميع الإشعارات
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="h-9 gap-2 px-2" aria-label="قائمة المستخدم">
                <Avatar
                  src={user?.avatar}
                  fallback={user?.name || "مستخدم"}
                  size="sm"
                />
                <span className="hidden sm:inline max-w-24 truncate font-semibold text-navy">
                  {user?.name || "حساب تجريبي"}
                </span>
                <ChevronLeft className="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuLabel className="flex items-center gap-2">
                <Shield className="size-4 text-teal" />
                {user?.role ? <Badge variant="outline" size="sm">{getRoleLabel(user.role)}</Badge> : null}
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={onProfileClick}>
                <User className="size-4" /> الملف الشخصي
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => {}}>الإعدادات</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={onLogout} destructive>
                <LogOut className="size-4" /> تسجيل الخروج
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>
    );
  }
);

Header.displayName = "Header";

function getRoleLabel(role) {
  const labels = {
    patient: "مريض",
    pharmacist: "صيدلي",
    warehouse: "مخزن",
    admin: "مدير النظام",
  };
  return labels[role] || role;
}

export const MobileHeader = ({
  title,
  subtitle,
  user,
  notifications,
  onNotificationClick,
  onProfileClick,
  onLogout,
  onMenuClick,
  className,
}) => {
  const unreadCount = notifications?.filter((n) => !n.read).length || 0;

  return (
    <div className={cn("sticky top-0 z-30 flex h-14 items-center border-b bg-card px-4 md:hidden", className)}>
      <div className="flex-1 flex items-center gap-2">
        <span className="font-brand text-base font-bold tracking-wide text-navy">MAROS</span>
        <span className="ms-2 rounded border border-teal/40 bg-teal/10 px-1.5 py-0.5 text-[9px] font-bold text-teal">
          وضع تجريبي
        </span>
      </div>
      <div className="flex items-center gap-1">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="relative">
              <Bell className="size-5" />
              {unreadCount > 0 && (
                <span className="absolute -start-1 -top-1 size-2 rounded-full bg-teal" />
              )}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-72">
            <DropdownMenuLabel>الإشعارات</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {notifications?.slice(0, 5).map((notification) => (
              <DropdownMenuItem key={notification.id} onClick={() => onNotificationClick?.(notification)}>
                <p className="font-medium text-sm">{notification.title}</p>
                <p className="text-xs text-muted-foreground line-clamp-1">{notification.body}</p>
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
        <Button
          variant="ghost"
          size="icon"
          onClick={onMenuClick}
          aria-label="فتح القائمة"
          className="md:hidden"
        >
          <Menu className="size-5" />
        </Button>
      </div>
    </div>
  );
};

export const PageHeader = ({
  title,
  description,
  action,
  back,
  onBack,
  className,
}) => (
  <div className={cn("mb-4 flex items-center gap-2 md:mb-6", className)}>
    {back && (
      <Button
        variant="ghost"
        size="icon"
        onClick={onBack}
        aria-label="رجوع"
        className="md:hidden"
      >
        <ChevronRight className="size-5" />
      </Button>
    )}
    <div className="flex-1 min-w-0">
      <h1 className="text-lg font-bold text-navy md:text-2xl truncate">{title}</h1>
      {description && <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>}
    </div>
    {action && <div className="ms-auto">{action}</div>}
  </div>
);

PageHeader.displayName = "PageHeader";

export const DashboardHeader = ({
  title,
  subtitle,
  stats,
  actions,
  className,
}) => (
  <div className={cn("space-y-4 px-4 py-4 md:px-6 md:py-8", className)}>
    <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
      <div>
        <h1 className="text-2xl font-bold text-navy">{title}</h1>
        {subtitle && <p className="text-sm text-muted-foreground">{subtitle}</p>}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
    {stats && stats.length > 0 && (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat, i) => (
          <div key={i} className="surface p-4">
            <p className="text-sm text-muted-foreground">{stat.label}</p>
            <p className="mt-1 text-2xl font-bold text-navy tabular">{stat.value}</p>
            {stat.change && (
              <p className={cn("mt-1 text-sm font-medium", stat.change > 0 ? "text-success" : "text-destructive")}>
                {stat.change > 0 ? "+" : ""}{stat.change}% من الشهر الماضي
              </p>
            )}
          </div>
        ))}
      </div>
    )}
  </div>
);

DashboardHeader.displayName = "DashboardHeader";