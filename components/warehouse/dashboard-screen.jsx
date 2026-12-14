"use client";

import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  Bell,
  Boxes,
  CheckCircle2,
  ClipboardList,
  LayoutDashboard,
  PackageCheck,
  PackageX,
  Pill,
  Plus,
  Tag,
  Truck,
  Wallet,
  XCircle,
} from "lucide-react";
import { useAsyncData } from "@/lib/pharmacist/hooks/use-async-data";
import { formatCount, formatDate, formatMoney } from "@/lib/pharmacist/utils/pricing";
import { useWarehouse } from "./warehouse-provider";
import { useDashboardLocale } from "@/components/dashboard/locale";
import {
  DashButton,
  DashEmpty,
  DashMetric,
  DashMoney,
  DashPageHead,
  DashPanel,
  DashRowsSkeleton,
  DashSkeleton,
  DashStatus,
  DashTable,
} from "@/components/dashboard/ui";

export function WarehouseDashboardScreen() {
  const { service } = useWarehouse();
  const { tr } = useDashboardLocale();
  const { data, loading, error, reload } = useAsyncData(() => service.getDashboard(), "warehouse-dashboard");

  if (loading) {
    return (
      <>
        <DashPageHead title={tr("لوحة المخزن", "Warehouse overview")} subtitle={tr("جارٍ تجهيز مؤشرات المخزن من البيانات التجريبية…", "Building warehouse metrics from demo data…")} />
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <DashSkeleton key={i} className="h-24 w-full" />
          ))}
        </div>
        <div className="mt-5 grid gap-5 xl:grid-cols-2">
          <DashPanel><DashRowsSkeleton rows={5} /></DashPanel>
          <DashPanel><DashRowsSkeleton rows={5} /></DashPanel>
        </div>
      </>
    );
  }

  if (error || !data) {
    return (
      <DashEmpty
        title={tr("تعذّر تحميل لوحة المخزن", "Warehouse overview could not be loaded")}
        body={error ?? tr("أعد المحاولة بعد تسجيل الدخول مرة أخرى.", "Try again after signing in again.")}
        action={<DashButton type="button" onClick={reload}>{tr("إعادة المحاولة", "Retry")}</DashButton>}
      />
    );
  }

  const { metrics } = data;
  const metricCards = [
    { label: tr("إجمالي الأدوية", "Total medicines"), value: formatCount(metrics.totalMedicines), icon: Pill, tone: "navy", href: "/warehouse/medicines" },
    { label: tr("أدوية متاحة", "Available medicines"), value: formatCount(metrics.availableMedicines), icon: PackageCheck, tone: "teal", href: "/warehouse/inventory?stock=in_stock" },
    { label: tr("مخزون منخفض", "Low stock"), value: formatCount(metrics.lowStockMedicines), icon: AlertTriangle, tone: "warning", href: "/warehouse/inventory?stock=low_stock" },
    { label: tr("غير متوفرة", "Out of stock"), value: formatCount(metrics.unavailableMedicines), icon: PackageX, tone: "error", href: "/warehouse/inventory?stock=out_of_stock" },
    { label: tr("إجمالي طلبات الصيدليات", "Total pharmacy orders"), value: formatCount(metrics.totalOrders), icon: ClipboardList, tone: "blue", href: "/warehouse/orders" },
    { label: tr("طلبات جديدة", "New orders"), value: formatCount(metrics.newOrders), icon: Truck, tone: "warning", href: "/warehouse/orders?status=pending" },
    { label: tr("قيد التجهيز / مقبولة", "Accepted / preparing"), value: formatCount(metrics.acceptedOrders + metrics.preparingOrders), icon: Boxes, tone: "teal", href: "/warehouse/orders?status=preparing" },
    { label: tr("إجمالي قيمة الطلبات", "Total order value"), value: formatMoney(metrics.totalOrderValue), icon: Wallet, tone: "navy", href: "/warehouse/orders" },
  ];

  return (
    <>
      <DashPageHead
        title={tr("لوحة المخزن", "Warehouse overview")}
        subtitle={tr(
          "كل الأرقام مشتقة من كتالوج المخزن ومخزونه وطلبات الصيدليات في مساحة w1. بيانات تجريبية وليست إنتاجية.",
          "Every number is derived from this warehouse's catalogue, inventory and pharmacy purchase orders in scope w1. Demo data only.",
        )}
        action={
          <div className="flex flex-wrap gap-2">
            <DashButton as="link" href="/warehouse/orders" variant="outline" size="sm">
              <ClipboardList className="size-3.5" /> {tr("كل الطلبات", "All orders")}
            </DashButton>
            <DashButton as="link" href="/warehouse/medicines/new" size="sm">
              <Plus className="size-3.5" /> {tr("إضافة دواء", "Add medicine")}
            </DashButton>
          </div>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {metricCards.map((card) => (
          <DashMetric key={card.label} {...card} />
        ))}
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <DashMetric label={tr("تحت المراجعة", "Under review")} value={formatCount(metrics.underReviewOrders)} icon={ClipboardList} tone="blue" href="/warehouse/orders?status=under_review" />
        <DashMetric label={tr("مكتملة", "Completed")} value={formatCount(metrics.completedOrders)} icon={CheckCircle2} tone="teal" href="/warehouse/orders?status=completed" />
        <DashMetric label={tr("مرفوضة", "Rejected")} value={formatCount(metrics.rejectedOrders)} icon={XCircle} tone="error" href="/warehouse/orders?status=rejected" />
        <DashMetric
          label={tr("قيمة آخر ٣٠ يومًا", "Value last 30 days")}
          value={formatMoney(metrics.valueLast30Days)}
          icon={Wallet}
          tone="blue"
          href="/warehouse/orders"
        />
      </div>

      <div className="mt-5 grid min-w-0 gap-5 xl:grid-cols-[1.35fr_1fr]">
        <div className="min-w-0 space-y-5">
          <DashPanel
            title={tr("طلبات تحتاج إجراءً", "Orders needing action")}
            subtitle={tr("طلبات جديدة أو تحت المراجعة — افتح الطلب لاتخاذ القرار.", "New or under-review orders — open one to decide.")}
            action={<Link href="/warehouse/orders" className="text-xs font-bold text-brand-blue">{tr("كل الطلبات", "All orders")}</Link>}
          >
            {data.pendingOrders.length === 0 ? (
              <p className="px-4 py-8 text-center text-xs text-muted-foreground">{tr("لا توجد طلبات معلّقة الآن.", "No pending orders right now.")}</p>
            ) : (
              <DashTable headers={[tr("الطلب", "Order"), tr("الصيدلية", "Pharmacy"), tr("القيمة", "Value"), tr("الحالة", "Status"), ""]} minWidth={560}>
                {data.pendingOrders.map((order) => (
                  <tr key={order.id}>
                    <td className="px-3 py-3">
                      <Link href={`/warehouse/orders/${order.id}`} className="font-bold text-brand-blue hover:underline">{order.orderNumber}</Link>
                      <span className="block text-[10px] text-muted-foreground">{formatDate(order.createdAt)}</span>
                    </td>
                    <td className="px-3 py-3">{order.pharmacy?.name}</td>
                    <td className="px-3 py-3"><DashMoney value={order.total} strong /></td>
                    <td className="px-3 py-3"><DashStatus status={order.status} /></td>
                    <td className="px-3 py-3 text-end">
                      <Link href={`/warehouse/orders/${order.id}`} className="inline-flex items-center gap-1 text-xs font-bold text-brand-blue">
                        {tr("فتح", "Open")} <ArrowLeft className="size-3" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </DashTable>
            )}
          </DashPanel>

          <DashPanel
            title={tr("أحدث طلبات الشراء", "Recent purchase orders")}
            action={<Link href="/warehouse/orders" className="text-xs font-bold text-brand-blue">{tr("عرض الكل", "View all")}</Link>}
          >
            {data.recentOrders.length === 0 ? (
              <p className="px-4 py-8 text-center text-xs text-muted-foreground">{tr("لا توجد طلبات بعد.", "No orders yet.")}</p>
            ) : (
              <DashTable headers={[tr("الرقم", "Number"), tr("التاريخ", "Date"), tr("الأصناف", "Items"), tr("الإجمالي", "Total"), tr("الحالة", "Status")]} minWidth={560}>
                {data.recentOrders.map((order) => (
                  <tr key={order.id}>
                    <td className="px-3 py-3"><Link href={`/warehouse/orders/${order.id}`} className="font-bold text-brand-blue hover:underline">{order.orderNumber}</Link></td>
                    <td className="px-3 py-3 text-muted-foreground">{formatDate(order.createdAt)}</td>
                    <td className="tabular px-3 py-3">{formatCount(order.itemCount)}</td>
                    <td className="px-3 py-3"><DashMoney value={order.total} strong /></td>
                    <td className="px-3 py-3"><DashStatus status={order.status} /></td>
                  </tr>
                ))}
              </DashTable>
            )}
          </DashPanel>

          <DashPanel
            title={tr("الأدوية الأكثر طلبًا", "Most requested medicines")}
            subtitle={tr("مجموع الكميات في طلبات هذا المخزن، باستثناء المرفوضة والملغاة.", "Quantities requested from this warehouse, excluding rejected/cancelled orders.")}
          >
            {data.topMedicines.length === 0 ? (
              <p className="px-4 py-8 text-center text-xs text-muted-foreground">{tr("لا توجد بيانات طلب كافية.", "Not enough order data.")}</p>
            ) : (
              <ol className="divide-y">
                {data.topMedicines.map((row, index) => (
                  <li key={row.medicineId} className="flex items-center justify-between gap-3 px-4 py-3 text-xs">
                    <span className="flex min-w-0 items-center gap-2">
                      <span className="grid size-6 shrink-0 place-items-center rounded bg-muted font-bold text-muted-foreground">{index + 1}</span>
                      <span className="min-w-0">
                        <span className="block truncate font-bold text-navy">{row.medicine?.nameAr ?? row.medicineId}</span>
                        <span dir="ltr" className="block truncate text-[10px] text-muted-foreground">{row.medicine?.name}</span>
                      </span>
                    </span>
                    <span className="shrink-0 text-end">
                      <span className="tabular block font-bold text-navy">{formatCount(row.quantity)}</span>
                      <span className="block text-[10px] text-muted-foreground">{formatMoney(row.value)}</span>
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </DashPanel>
        </div>

        <div className="min-w-0 space-y-5">
          <DashPanel title={tr("إجراءات سريعة", "Quick actions")}>
            <div className="grid grid-cols-2 gap-2 p-3">
              {[
                { href: "/warehouse/orders", label: tr("مراجعة الطلبات", "Review orders"), icon: ClipboardList },
                { href: "/warehouse/inventory", label: tr("تعديل المخزون", "Update inventory"), icon: Boxes },
                { href: "/warehouse/offers/new", label: tr("إنشاء عرض", "Create offer"), icon: Tag },
                { href: "/warehouse/medicines/new", label: tr("إضافة دواء", "Add medicine"), icon: Plus },
                { href: "/warehouse/notifications", label: tr("الإشعارات", "Notifications"), icon: Bell },
                { href: "/warehouse/profile", label: tr("بيانات المخزن", "Warehouse profile"), icon: LayoutDashboard },
              ].map((action) => (
                <Link key={action.href} href={action.href} className="flex items-center gap-2 rounded border px-3 py-2 text-xs font-semibold text-navy hover:bg-muted">
                  <action.icon className="size-4" /> {action.label}
                </Link>
              ))}
            </div>
          </DashPanel>

          <DashPanel
            title={tr("تنبيهات المخزون", "Low stock alerts")}
            subtitle={`${formatCount(metrics.lowStockMedicines)} ${tr("دواء بحاجة إلى متابعة", "medicines need attention")}`}
            action={<Link href="/warehouse/inventory" className="text-xs font-bold text-brand-blue">{tr("المخزون", "Inventory")}</Link>}
          >
            {data.lowStockAlerts.length === 0 ? (
              <p className="px-4 py-8 text-center text-xs text-muted-foreground">{tr("لا توجد تنبيهات انخفاض.", "No low-stock alerts.")}</p>
            ) : (
              <ul className="divide-y">
                {data.lowStockAlerts.map((row) => (
                  <li key={row.id} className="flex items-center justify-between gap-2 px-4 py-2.5 text-xs">
                    <Link href={`/warehouse/medicines/${row.id}`} className="min-w-0 font-semibold text-navy hover:text-brand-blue">
                      <span className="block truncate">{row.nameAr}</span>
                      <span className="block text-[10px] text-muted-foreground">{tr("الحد", "Threshold")}: {formatCount(row.minThreshold)}</span>
                    </Link>
                    <DashStatus status={row.availability} />
                    <span className="tabular shrink-0 font-bold text-warning">{formatCount(row.availableQuantity)}</span>
                  </li>
                ))}
              </ul>
            )}
          </DashPanel>

          <DashPanel title={tr("معاينة الإشعارات", "Notifications preview")} action={<Link href="/warehouse/notifications" className="text-xs font-bold text-brand-blue">{tr("عرض الكل", "View all")}</Link>}>
            {data.notifications.length === 0 ? (
              <p className="px-4 py-8 text-center text-xs text-muted-foreground">{tr("لا توجد إشعارات.", "No notifications.")}</p>
            ) : (
              <ul className="divide-y">
                {data.notifications.map((notification) => (
                  <li key={notification.id} className="px-4 py-2.5 text-xs">
                    <Link href={notification.href ?? "/warehouse/notifications"} className="block hover:text-brand-blue">
                      <span className="flex items-center gap-2">
                        <span className={`size-1.5 shrink-0 rounded-full ${notification.read ? "bg-muted-foreground/30" : "bg-teal"}`} />
                        <span className="font-semibold text-navy">{notification.title}</span>
                      </span>
                      <span className="mt-0.5 block ps-3.5 text-[10px] text-muted-foreground">{notification.body}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </DashPanel>

          <DashPanel title={tr("عروض تنتهي قريبًا", "Offers expiring soon")} action={<Link href="/warehouse/offers" className="text-xs font-bold text-brand-blue">{tr("العروض", "Offers")}</Link>}>
            {data.offersExpiring.length === 0 ? (
              <p className="px-4 py-8 text-center text-xs text-muted-foreground">{tr("لا توجد عروض على وشك الانتهاء.", "No offers expiring soon.")}</p>
            ) : (
              <ul className="divide-y">
                {data.offersExpiring.map((offer) => (
                  <li key={offer.id} className="flex items-center justify-between gap-2 px-4 py-2.5 text-xs">
                    <span className="min-w-0">
                      <span className="block truncate font-semibold text-navy">{offer.medicineId}</span>
                      <span className="block text-[10px] text-muted-foreground">{tr("ينتهي", "Ends")} {offer.validTo}</span>
                    </span>
                    <Link href={`/warehouse/offers/${offer.id}/edit`} className="shrink-0 text-[11px] font-bold text-brand-blue">{tr("تعديل", "Edit")}</Link>
                  </li>
                ))}
              </ul>
            )}
          </DashPanel>
        </div>
      </div>

      <DashPanel title={tr("النشاط الأخير", "Recent activity")} className="mt-5">
        {data.recentActivity.length === 0 ? (
          <p className="px-4 py-8 text-center text-xs text-muted-foreground">{tr("لا يوجد نشاط بعد.", "No activity yet.")}</p>
        ) : (
          <ul className="divide-y">
            {data.recentActivity.map((event) => (
              <li key={event.id} className="flex flex-wrap items-start justify-between gap-2 px-4 py-3 text-xs">
                <div className="min-w-0">
                  <p className="font-semibold text-navy">{event.title}</p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">{event.body}</p>
                </div>
                <span className="shrink-0 text-[10px] text-muted-foreground">{formatDate(event.at)}</span>
              </li>
            ))}
          </ul>
        )}
      </DashPanel>

      <p className="mt-4 text-[10px] text-muted-foreground">
        {tr(
          "البيانات تجريبية بالكامل، وكل قرارات المخزن هنا محاكاة محلية تُسجَّل في سجل الطلب وتُنشئ إشعارًا للصيدلية.",
          "All data is fictional; warehouse decisions are local simulations recorded in the order timeline with a pharmacist notification.",
        )}
      </p>
    </>
  );
}
