"use client";

import { forwardRef, useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, X, Menu } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { Button } from "./Button";

export const Sidebar = forwardRef(
  ({
    children,
    className,
    collapsed = false,
    onCollapseChange,
    width = "w-60",
    collapsedWidth = "w-16",
    breakpoint = "md",
    position = "end",
    header,
    footer,
    ...props
  }, ref) => {
    const [mobileOpen, setMobileOpen] = useState(false);
    const sidebarRef = useRef(null);
    const pathname = usePathname();

    useEffect(() => {
      const handleResize = () => {
        if (window.innerWidth >= 768) setMobileOpen(false);
      };
      window.addEventListener("resize", handleResize);
      return () => window.removeEventListener("resize", handleResize);
    }, []);

    const isActive = (href) => {
      if (href === "/") return pathname === "/";
      return pathname.startsWith(href);
    };

    const navItems = React.Children.toArray(children).filter(
      (child) => React.isValidElement(child) && child.type === SidebarGroup
    );

    const sidebarClasses = cn(
      "fixed inset-y-0 z-40 flex flex-col bg-navy text-white transition-all duration-200",
      position === "end" ? "right-0" : "left-0",
      collapsed ? collapsedWidth : width,
      mobileOpen ? "translate-x-0" : "translate-x-full",
      className
    );

    const overlay = mobileOpen && (
      <div
        className="fixed inset-0 z-30 bg-navy/40 md:hidden"
        onClick={() => setMobileOpen(false)}
        aria-hidden="true"
      />
    );

    const sidebarContent = (
      <aside ref={sidebarRef} className={sidebarClasses} aria-label="القائمة الجانبية" {...props}>
        <div className="flex h-16 items-center justify-between border-b border-white/10 px-4">
          {!collapsed && header}
          <Button
            variant="ghost"
            size="icon"
            onClick={() => onCollapseChange?.(!collapsed)}
            aria-label={collapsed ? "توسيع القائمة" : "طي القائمة"}
            className="text-white/70 hover:text-white"
          >
            {collapsed ? <ChevronRight className="size-5" /> : <ChevronLeft className="size-5" />}
          </Button>
        </div>
        <nav className="flex-1 overflow-y-auto p-3" aria-label="التنقل الرئيسي">
          {navItems.map((group) => (
            <SidebarGroupRenderer
              key={group.props.label}
              group={group}
              collapsed={collapsed}
              pathname={pathname}
              isActive={isActive}
            />
          ))}
        </nav>
        <div className="border-t border-white/10 p-3">
          {!collapsed && footer}
        </div>
      </aside>
    );

    return (
      <>
        {overlay}
        {sidebarContent}
      </>
    );
  }
);

Sidebar.displayName = "Sidebar";

function SidebarGroupRenderer({ group, collapsed, pathname, isActive }) {
  const { label, children, className } = group.props;
  const items = React.Children.toArray(children).filter(
    (child) => React.isValidElement(child) && (child.type === SidebarItem || child.type === SidebarSubItem)
  );

  if (collapsed) return null;

  return (
    <div className={cn("space-y-1", className)}>
      {label && (
        <p className="px-3 pb-1 pt-3 text-[10px] font-bold uppercase tracking-wide text-white/45">
          {label}
        </p>
      )}
      {items.map((item) => (
        <SidebarItemRenderer
          key={item.props.to || item.props.label}
          item={item}
          pathname={pathname}
          isActive={isActive}
        />
      ))}
    </div>
  );
}

function SidebarItemRenderer({ item, pathname, isActive }) {
  const { to, label, icon, badge, children, className, onClick } = item.props;
  const active = isActive(to);
  const [open, setOpen] = useState(active);

  if (children) {
    // Submenu
    const subItems = React.Children.toArray(children).filter(
      (child) => React.isValidElement(child) && child.type === SidebarSubItem
    );

    return (
      <div className={cn("space-y-1", className)}>
        <button
          type="button"
          onClick={() => setOpen(!open)}
          className={cn(
            "flex w-full items-center gap-3 rounded px-3 py-2 text-sm font-semibold transition-colors",
            active ? "bg-card/10 text-white" : "text-white/70 hover:bg-card/10 hover:text-white",
            className
          )}
          aria-expanded={open}
        >
          <span className="flex-1">{label}</span>
          {badge && <span className="tabular rounded bg-teal px-1.5 text-[10px] text-primary-foreground">{badge}</span>}
          <ChevronRight className={cn("size-4 shrink-0 transition-transform", open && "rotate-90")} />
        </button>
        {open && (
          <div className="ps-8 space-y-1 animate-in slide-in-from-top-2">
            {subItems.map((subItem) => (
              <SidebarSubItemRenderer key={subItem.props.to} item={subItem} pathname={pathname} isActive={isActive} />
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <Link
      href={to}
      onClick={onClick}
      className={cn(
        "flex h-10 items-center gap-3 rounded px-3 text-sm font-semibold transition-colors",
        active ? "bg-card/10 text-white" : "text-white/70 hover:bg-card/10 hover:text-white",
        className
      )}
      aria-current={active ? "page" : undefined}
    >
      <span className="size-4 shrink-0" aria-hidden="true">{icon}</span>
      <span className="flex-1">{label}</span>
      {badge && <span className="tabular rounded bg-teal px-1.5 text-[10px] text-primary-foreground">{badge}</span>}
    </Link>
  );
}

function SidebarSubItemRenderer({ item, pathname, isActive }) {
  const { to, label, icon, badge, className, onClick } = item.props;
  const active = isActive(to);

  return (
    <Link
      href={to}
      onClick={onClick}
      className={cn(
        "flex h-9 items-center gap-2 rounded px-2 text-sm font-medium transition-colors",
        active ? "bg-card/10 text-white" : "text-white/60 hover:bg-card/10 hover:text-white",
        className
      )}
      aria-current={active ? "page" : undefined}
    >
      {icon && <span className="size-3.5 shrink-0" aria-hidden="true">{icon}</span>}
      <span className="flex-1">{label}</span>
      {badge && <span className="tabular rounded bg-teal px-1.5 text-[10px] text-primary-foreground">{badge}</span>}
    </Link>
  );
}

export const SidebarGroup = ({ label, children, className }) => (
  <div className={cn("space-y-1", className)} data-sidebar-group>
    {label && <p className="px-3 pb-1 pt-3 text-[10px] font-bold uppercase tracking-wide text-white/45">{label}</p>}
    {children}
  </div>
);

SidebarGroup.displayName = "SidebarGroup";

export const SidebarItem = ({ to, label, icon, badge, className, onClick, children }) => (
  <a
    href={to}
    className={cn("flex h-10 items-center gap-3 rounded px-3 text-sm font-semibold transition-colors", className)}
    onClick={onClick}
    data-sidebar-item
  >
    {icon && <span className="size-4 shrink-0" aria-hidden="true">{icon}</span>}
    <span className="flex-1">{label}</span>
    {badge && <span className="tabular rounded bg-teal px-1.5 text-[10px] text-primary-foreground">{badge}</span>}
    {children && <ChevronRight className="size-4 shrink-0" />}
  </a>
);

SidebarItem.displayName = "SidebarItem";

export const SidebarSubItem = ({ to, label, icon, badge, className, onClick }) => (
  <a
    href={to}
    className={cn("flex h-9 items-center gap-2 rounded px-2 text-sm font-medium transition-colors", className)}
    onClick={onClick}
    data-sidebar-subitem
  >
    {icon && <span className="size-3.5 shrink-0" aria-hidden="true">{icon}</span>}
    <span className="flex-1">{label}</span>
    {badge && <span className="tabular rounded bg-teal px-1.5 text-[10px] text-primary-foreground">{badge}</span>}
  </a>
);

SidebarSubItem.displayName = "SidebarSubItem";

export const MobileSidebarTrigger = ({ children, className }) => {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        variant="ghost"
        size="icon"
        onClick={() => setOpen(!open)}
        aria-label={open ? "إغلاق القائمة" : "فتح القائمة"}
        className={cn("md:hidden", className)}
      >
        {open ? <X className="size-5" /> : <Menu className="size-5" />}
      </Button>
      {open && createPortal(
        <div className="fixed inset-0 z-50 md:hidden">
          <div className="fixed inset-0 bg-navy/40" onClick={() => setOpen(false)} />
          <div className="fixed inset-y-0 end-0 z-50 w-60 bg-navy text-white shadow-xl animate-in slide-in-from-right">
            <div className="flex h-16 items-center justify-between border-b border-white/10 px-4">
              <span className="font-brand text-base font-bold tracking-wide text-white">MAROS</span>
              <Button variant="ghost" size="icon" onClick={() => setOpen(false)} aria-label="إغلاق">
                <X className="size-5" />
              </Button>
            </div>
            <nav className="flex-1 overflow-y-auto p-3">
              {children}
            </nav>
          </div>
        </div>,
        document.body
      )}
    </>
  );
};

import React from "react";