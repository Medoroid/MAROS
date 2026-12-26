"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Bell,
  ChevronLeft,
  ChevronRight,
  Heart,
  Home,
  MapPin,
  Package,
  Search,
  ShoppingBag,
  User,
} from "lucide-react";
import { toast } from "sonner";
import { egp, getMedicine, getOffer, getPharmacy, n } from "@/lib/data";
import { getMedicine as getDemoMedicine } from "@/data/seeds/demo-data.js";
import { MAX_QTY, useStore } from "@/lib/store";
import { isDemoEnabled } from "@/lib/auth/demo-mode";
import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------ */
/* Brand                                                               */
/* ------------------------------------------------------------------ */

/** Brand lockup — official logo assets (transparent PNG) from /public/images. */
export function Logo({ className, href = "/" }) {
  const image = (
    // eslint-disable-next-line @next/next/no-img-element
    <img src="/images/logo m.png" alt="" aria-hidden="true" className="h-8 w-auto" />
  );
  if (href === null || href === false) {
    return <span className={cn("flex items-center gap-2", className)}>{image}</span>;
  }
  return (
    <Link href={href} className={cn("flex items-center gap-2", className)} aria-label="MAROS">
      {image}
    </Link>
  );
}

/* ------------------------------------------------------------------ */
/* Button                                                              */
/* ------------------------------------------------------------------ */

/** Product button — the only CTA shape in the system. */
export function Btn({ variant = "primary", className, ...props }) {
  const v = {
    primary: "bg-navy text-primary-foreground hover:bg-navy/90",
    teal: "bg-teal text-primary-foreground hover:bg-teal/90",
    outline: "border bg-card text-navy hover:bg-muted",
    ghost: "text-navy hover:bg-muted",
  }[variant];
  return (
    <button
      {...props}
      className={cn(
        "inline-flex h-11 items-center justify-center gap-2 rounded-md px-4 text-sm font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-50",
        v,
        className,
      )}
    />
  );
}

/* ------------------------------------------------------------------ */
/* Shell                                                               */
/* ------------------------------------------------------------------ */

const nav = [
  { to: "/", label: "الرئيسية", icon: Home },
  { to: "/search", label: "البحث", icon: Search },
  { to: "/cart", label: "السلة", icon: ShoppingBag },
  { to: "/orders", label: "طلباتي", icon: Package },
  { to: "/account", label: "حسابي", icon: User },
];

function isActive(path, to) {
  return to === "/" ? path === "/" : path.startsWith(to);
}

/**
 * Prototype indicator (PRD §7): fixed, non-interactive, present on every
 * customer-facing screen rendered inside the shell. Never claims any live
 * service is connected.
 */
export function DemoBadge() {
  if (!isDemoEnabled()) return null;
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none fixed bottom-[4.75rem] start-3 z-20 rounded-full border bg-card/90 px-2.5 py-0.5 text-[10px] font-semibold text-muted-foreground shadow-sm backdrop-blur md:bottom-3"
    >
      نسخة تجريبية — البيانات غير حقيقية
    </span>
  );
}

/** Desktop sticky header + fixed mobile bottom nav (auth routes sit outside this shell). */
export function AppShell({ children }) {
  const path = usePathname();
  const { cartTotals, unreadCount } = useStore();
  const count = cartTotals().count;
  const unread = unreadCount();

  return (
    <div className="min-h-screen pb-20 md:pb-0">
      <header className="sticky top-0 z-30 hidden border-b bg-card md:block">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-2 px-4 lg:gap-6 lg:px-6">
          <Logo />
          <nav className="flex items-center gap-0.5 lg:gap-1">
            {nav
              .slice(0, 4)
              .filter((item) => item.to !== "/cart")
              .map((item) => (
                <Link
                  key={item.to}
                  href={item.to}
                  className={cn(
                    "rounded-md px-2 py-2 text-sm font-semibold lg:px-3",
                    isActive(path, item.to) ? "bg-secondary text-navy" : "text-muted-foreground hover:text-navy",
                  )}
                >
                  {item.label}
                </Link>
              ))}
          </nav>
          <div className="ms-auto flex items-center gap-1 lg:gap-2">
            <div className="hidden lg:block">
              <AddressPicker compact />
            </div>
            <Link
              href="/favorites"
              className="grid size-10 place-items-center rounded-md text-muted-foreground hover:bg-muted"
              aria-label="المفضلة"
            >
              <Heart className="size-5" />
            </Link>
            <Link
              href="/notifications"
              className="relative grid size-10 place-items-center rounded-md text-muted-foreground hover:bg-muted"
              aria-label={unread > 0 ? `الإشعارات — ${n(unread)} تحديث جديد` : "الإشعارات"}
            >
              <Bell className="size-5" />
              {unread > 0 && (
                <span className="tabular absolute -top-0.5 -end-0.5 grid min-w-4 place-items-center rounded-full bg-teal px-1 text-[10px] font-bold text-primary-foreground">
                  {n(unread)}
                </span>
              )}
            </Link>
            <Link
              href="/account"
              className="flex h-10 items-center gap-2 rounded-md px-2 text-sm font-semibold text-navy hover:bg-muted"
              aria-label="حسابي"
            >
              <User className="size-5" />
              <span className="hidden xl:inline">حسابي</span>
            </Link>
            <Link
              href="/cart"
              className="relative flex h-10 items-center gap-2 rounded-md bg-navy px-3 text-sm font-semibold text-primary-foreground lg:px-4"
            >
              <ShoppingBag className="size-4" /> <span className="hidden lg:inline">السلة</span>
              {count > 0 && <span className="tabular rounded bg-teal px-1.5 text-xs">{n(count)}</span>}
            </Link>
          </div>
        </div>
      </header>

      <main>{children}</main>

      <nav className="fixed inset-x-0 bottom-0 z-30 border-t bg-card md:hidden">
        <div className="grid grid-cols-5">
          {nav.map((item) => {
            const active = isActive(path, item.to);
            return (
              <Link
                key={item.to}
                href={item.to}
                className={cn(
                  "relative flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-semibold",
                  active ? "text-navy" : "text-muted-foreground",
                )}
              >
                {active && <span className="absolute top-0 h-0.5 w-8 rounded-full bg-teal" />}
                <span className="relative">
                  <item.icon className="size-5" strokeWidth={active ? 2.4 : 1.8} />
                  {item.to === "/cart" && count > 0 && (
                    <span className="tabular absolute -end-2.5 -top-1.5 grid min-w-4 place-items-center rounded-full bg-teal px-1 text-[10px] text-primary-foreground">
                      {n(count)}
                    </span>
                  )}
                </span>
                {item.label}
              </Link>
            );
          })}
        </div>
      </nav>

      <DemoBadge />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Layout primitives                                                   */
/* ------------------------------------------------------------------ */

export function Page({ children, className }) {
  return <div className={cn("mx-auto w-full max-w-6xl px-4 py-4 md:px-6 md:py-8", className)}>{children}</div>;
}

export function PageTitle({ title, back, action }) {
  return (
    <div className="mb-4 flex items-center gap-2 md:mb-6">
      {back && (
        <button
          onClick={() => history.back()}
          className="grid size-9 place-items-center rounded-md border bg-card"
          aria-label="رجوع"
        >
          <ChevronRight className="size-5" />
        </button>
      )}
      <h1 className="text-lg font-bold text-navy md:text-2xl">{title}</h1>
      <div className="ms-auto">{action}</div>
    </div>
  );
}

export function AddressPicker({ compact }) {
  const { addresses, selectedAddressId } = useStore();
  const a = addresses.find((x) => x.id === selectedAddressId);
  return (
    <Link
      href="/addresses"
      className={cn("flex items-center gap-2 rounded-md text-start", compact ? "h-10 border px-3" : "")}
    >
      <MapPin className="size-4 shrink-0 text-teal" />
      <span className="min-w-0 leading-tight">
        <span className="block text-[11px] text-muted-foreground">التوصيل إلى</span>
        <span className="block max-w-44 truncate text-sm font-semibold text-navy">
          {a ? `${a.label} — ${a.street}` : "المنزل — اختر عنوانك"}
        </span>
      </span>
      <ChevronLeft className="size-4 text-muted-foreground" />
    </Link>
  );
}

/* ------------------------------------------------------------------ */
/* Status                                                              */
/* ------------------------------------------------------------------ */

export function StockBadge({ stock }) {
  const map = {
    in: ["متوفر", "bg-soft-teal text-accent-foreground"],
    low: ["كمية محدودة", "bg-soft-warning text-warning"],
    out: ["غير متوفر حاليًا", "bg-muted text-muted-foreground"],
  };
  const [label, classes] = map[stock];
  return <span className={cn("inline-flex items-center rounded px-1.5 py-0.5 text-[11px] font-semibold", classes)}>{label}</span>;
}

export function RxBadge() {
  return (
    <span className="inline-flex items-center rounded border border-brand-blue/30 bg-soft-blue px-1.5 py-0.5 text-[11px] font-semibold text-brand-blue">
      يحتاج روشتة
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Content blocks                                                      */
/* ------------------------------------------------------------------ */

export function MedicineThumb({ id, name, className }) {
  // Patient screens pass the medicine name from the HTTP catalog or the demo
  // source (74 medicines). Legacy call sites only pass an id, so fall back to
  // the local catalogue first and then the demo source (covers m31..m74). An
  // unknown id must never take the whole page down — fall back to "Rx".
  const m = getMedicine(id) || getDemoMedicine(id);
  const source = (name || m?.name || "").trim();
  const label = source.slice(0, 2).toUpperCase() || "Rx";
  return (
    <div
      className={cn("grid size-14 shrink-0 place-items-center rounded-md border bg-soft-blue font-brand text-xs font-bold text-navy", className)}
      dir="ltr"
    >
      {label}
    </div>
  );
}

export function Empty({ title, body, action }) {
  return (
    <div className="surface mx-auto max-w-md px-6 py-10 text-center">
      <h2 className="text-base font-bold text-navy">{title}</h2>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{body}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Summary({ subtotal, fee, total }) {
  return (
    <dl className="space-y-2 text-sm">
      <div className="flex justify-between">
        <dt className="text-muted-foreground">إجمالي الأدوية</dt>
        <dd className="tabular">{egp(subtotal)}</dd>
      </div>
      <div className="flex justify-between">
        <dt className="text-muted-foreground">رسوم التوصيل</dt>
        <dd className="tabular">{egp(fee)}</dd>
      </div>
      <div className="flex justify-between border-t pt-2 text-base font-bold text-navy">
        <dt>الإجمالي</dt>
        <dd className="tabular">{egp(total)}</dd>
      </div>
    </dl>
  );
}

/* ------------------------------------------------------------------ */
/* Cart rule — single pharmacy per cart                                */
/* ------------------------------------------------------------------ */

/** add-to-cart action + accessible pharmacy-conflict dialog.
 *  Dialog contract: labelled modal role, Escape to dismiss, Tab focus trap,
 *  initial focus on the first action and focus restored to the trigger. */
export function useAddToCart() {
  const { add, replaceCartWith, cartPharmacyId } = useStore();
  const router = useRouter();
  const [pending, setPending] = useState(null);
  const dialogRef = useRef(null);
  const restoreRef = useRef(null);
  const headingId = "cart-conflict-title";

  const closeDialog = useCallback(() => {
    setPending(null);
    window.setTimeout(() => restoreRef.current?.focus?.(), 0);
  }, []);

  useEffect(() => {
    if (!pending) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        closeDialog();
        return;
      }
      if (e.key !== "Tab") return;
      const root = dialogRef.current;
      if (!root) return;
      const focusables = Array.from(
        root.querySelectorAll('button:not([disabled]), [href], input:not([disabled]), [tabindex]:not([tabindex="-1"])'),
      );
      if (!focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    const focusTimer = window.setTimeout(() => dialogRef.current?.querySelector("button")?.focus(), 0);
    return () => {
      document.removeEventListener("keydown", onKey);
      window.clearTimeout(focusTimer);
    };
  }, [pending, closeDialog]);

  const addOffer = (offerId) => {
    const result = add(offerId);
    if (result === "conflict") {
      restoreRef.current = document.activeElement;
      return setPending(offerId);
    }
    if (result === "missing") return toast.error("الدواء ده مش متاح دلوقتي.");
    if (result === "limit")
      return toast.error(`وصلت للحد الأقصى: ${n(MAX_QTY)} علب من نفس الدواء في الطلب الواحد.`);
    toast.success("اتضاف للسلة", {
      action: {
        label: "عرض السلة",
        onClick: () => router.push("/cart"),
      },
    });
  };

  const dialog = pending ? (
    <div
      className="fixed inset-0 z-50 grid place-items-end bg-navy/40 md:place-items-center"
      onClick={closeDialog}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={headingId}
        className="w-full rounded-t-xl bg-card p-5 md:max-w-md md:rounded-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 id={headingId} className="text-base font-bold text-navy">السلة فيها طلب من صيدلية تانية</h3>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          كل طلب بيتوصل من صيدلية واحدة. سلتك الحالية من {getPharmacy(cartPharmacyId)?.name}. لو كملت، هنفضّي السلة ونبدأ
          طلب جديد من {getPharmacy(getOffer(pending).pharmacyId)?.name}.
        </p>
        <div className="mt-5 grid grid-cols-2 gap-2">
          <Btn variant="outline" onClick={closeDialog}>
            خليني في سلتي
          </Btn>
          <Btn
            onClick={() => {
              replaceCartWith(pending);
              closeDialog();
              toast.success("بدأنا سلة جديدة");
            }}
          >
            ابدأ سلة جديدة
          </Btn>
        </div>
      </div>
    </div>
  ) : null;

  return { addOffer, dialog };
}
