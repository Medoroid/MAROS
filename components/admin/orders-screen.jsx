"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeftRight,
  ClipboardList,
  Eye,
  PackageCheck,
  RefreshCw,
  X,
} from "lucide-react";
import { useAsyncData } from "@/lib/pharmacist/hooks/use-async-data";
import { formatCount, formatDate, formatMoney } from "@/lib/pharmacist/utils/pricing";
import { useAdmin } from "./admin-provider";
import { useDashboardLocale } from "@/components/dashboard/locale";
import {
  DashBadge,
  DashButton,
  DashEmpty,
  DashField,
  DashInput,
  DashPageHead,
  DashPanel,
  DashRowsSkeleton,
  DashSelect,
  DashStatus,
  DashTable,
  SearchInput,
} from "@/components/dashboard/ui";
import { AdminPagination, StatusChips } from "./shared";

function PatientOrderDialog({ order, onClose, tr }) {
  if (!order) return null;
  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-navy/50 p-4" role="presentation" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-labelledby="patient-order-title" className="mx-auto my-6 w-full max-w-3xl border bg-card shadow-xl">
        <header className="flex items-start justify-between gap-3 border-b p-4">
          <div>
            <h2 id="patient-order-title" className="text-base font-bold text-navy">{tr("طلب مريض", "Patient order")} {order.orderNumber}</h2>
            <p className="mt-0.5 text-[11px] text-muted-foreground">{order.patient.name} · {order.patient.phone} · {formatDate(order.createdAt)}</p>
          </div>
          <button type="button" onClick={onClose} aria-label={tr("إغلاق", "Close")} className="grid size-8 place-items-center rounded border hover:bg-muted"><X className="size-4" /></button>
        </header>
        <div className="space-y-4 p-4">
          <div className="flex flex-wrap items-center gap-2">
            <DashStatus status={order.status} label={order.statusLabel} />
            <DashStatus status={order.pharmacyDecision === "pending" ? "pending" : order.pharmacyDecision === "accepted" ? "approved" : "rejected"} label={order.decisionLabel} />
            <DashBadge tone="muted">{tr("قراءة فقط", "Read-only")}</DashBadge>
          </div>
          <div className="grid gap-3 text-xs sm:grid-cols-2">
            <div className="border p-3"><p className="text-[10px] text-muted-foreground">{tr("الصيدلية", "Pharmacy")}</p><p className="mt-1 font-semibold text-navy">{order.pharmacy.name}</p></div>
            <div className="border p-3"><p className="text-[10px] text-muted-foreground">{tr("العنوان", "Address")}</p><p className="mt-1 font-semibold text-navy">{order.address?.street}{order.address?.building ? ` — ${tr("مبنى", "building")} ${order.address.building}` : ""}</p></div>
            <div className="border p-3"><p className="text-[10px] text-muted-foreground">{tr("الدفع", "Payment")}</p><p className="mt-1 font-semibold text-navy">{order.payment === "cash" ? tr("نقدًا عند التسليم", "Cash on delivery") : tr("بطاقة عند التسليم", "Card on delivery")}</p></div>
            <div className="border p-3"><p className="text-[10px] text-muted-foreground">{tr("الإجمالي", "Total")}</p><p className="mt-1 font-bold text-navy">{formatMoney(order.total)}</p></div>
          </div>
          <div>
            <h3 className="mb-2 text-xs font-bold text-navy">{tr("الأصناف", "Items")}</h3>
            <DashTable headers={[tr("الدواء", "Medicine"), tr("الكمية", "Qty"), tr("سعر الوحدة", "Unit price"), tr("الإجمالي", "Line total")]} minWidth={480}>
              {order.lines.map((line) => (
                <tr key={line.offerId}>
                  <td className="px-3 py-2"> <span className="font-semibold text-navy">{line.medicine.nameAr}</span><span className="block text-[9px] text-muted-foreground" dir="ltr">{line.medicine.name} · {line.medicine.strength}</span></td>
                  <td className="tabular px-3 py-2">{line.qty}</td>
                  <td className="px-3 py-2">{formatMoney(line.unitPrice)}</td>
                  <td className="px-3 py-2">{formatMoney(line.lineTotal)}</td>
                </tr>
              ))}
            </DashTable>
          </div>
          {order.events?.length > 0 && (
            <div>
              <h3 className="mb-2 text-xs font-bold text-navy">{tr("مسار الطلب", "Order timeline")}</h3>
              <ol className="space-y-2 border-s-2 border-muted ps-4 text-[11px]">
                {order.events.map((event) => (
                  <li key={event.id}>
                    <p className="font-semibold text-navy">{event.note || tr("حدث", "Event")}</p>
                    <p className="text-[10px] text-muted-foreground">{event.actor} · {formatDate(event.at)}</p>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function SupplyOrderDialog({ order, onClose, tr }) {
  if (!order) return null;
  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-navy/50 p-4" role="presentation" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-labelledby="supply-order-title" className="mx-auto my-6 w-full max-w-3xl border bg-card shadow-xl">
        <header className="flex items-start justify-between gap-3 border-b p-4">
          <div>
            <h2 id="supply-order-title" className="text-base font-bold text-navy">{tr("طلب توريد", "Supply order")} {order.orderNumber}</h2>
            <p className="mt-0.5 text-[11px] text-muted-foreground">{order.pharmacy.name} → {order.warehouse.name} · {formatDate(order.createdAt)}</p>
          </div>
          <button type="button" onClick={onClose} aria-label={tr("إغلاق", "Close")} className="grid size-8 place-items-center rounded border hover:bg-muted"><X className="size-4" /></button>
        </header>
        <div className="space-y-4 p-4">
          <div className="flex flex-wrap items-center gap-2">
            <DashStatus status={order.status} label={order.statusLabel} />
            <DashBadge tone="muted">{tr("قراءة فقط", "Read-only")}</DashBadge>
          </div>
          <div className="grid gap-3 text-xs sm:grid-cols-3">
            <div className="border p-3"><p className="text-[10px] text-muted-foreground">{tr("الصيدلية", "Pharmacy")}</p><p className="mt-1 font-semibold text-navy">{order.pharmacy.name}</p></div>
            <div className="border p-3"><p className="text-[10px] text-muted-foreground">{tr("المخزن", "Warehouse")}</p><p className="mt-1 font-semibold text-navy">{order.warehouse.name}</p></div>
            <div className="border p-3"><p className="text-[10px] text-muted-foreground">{tr("القيمة", "Value")}</p><p className="mt-1 font-bold text-navy">{formatMoney(order.total)}</p></div>
          </div>
          <DashTable headers={[tr("الدواء", "Medicine"), tr("الكمية", "Qty"), tr("سعر الوحدة", "Unit price"), tr("الإجمالي", "Line total")]} minWidth={480}>
            {order.items.map((item) => (
              <tr key={item.medicineId}>
                <td className="px-3 py-2"><span className="font-semibold text-navy">{item.medicine.nameAr}</span><span className="block text-[9px] text-muted-foreground" dir="ltr">{item.medicine.name} · {item.medicine.strength}</span></td>
                <td className="tabular px-3 py-2">{item.quantity}</td>
                <td className="px-3 py-2">{formatMoney(item.unitPrice)}</td>
                <td className="px-3 py-2">{formatMoney(item.lineTotal)}</td>
              </tr>
            ))}
          </DashTable>
          {order.statusHistory?.length > 0 && (
            <div>
              <h3 className="mb-2 text-xs font-bold text-navy">{tr("سجل الحالات", "Status history")}</h3>
              <ol className="space-y-2 border-s-2 border-muted ps-4 text-[11px]">
                {order.statusHistory.map((event, i) => (
                  <li key={`${event.at}-${i}`}>
                    <p className="font-semibold text-navy">{event.status} — {event.note}</p>
                    <p className="text-[10px] text-muted-foreground">{event.actor === "warehouse" ? tr("المخزن", "Warehouse") : tr("النظام", "System")} · {formatDate(event.at)}</p>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function AdminOrdersScreen() {
  const { service } = useAdmin();
  const { tr } = useDashboardLocale();
  const params = useSearchParams();
  const [tab, setTab] = useState(params.get("tab") === "patient" ? "patient" : "supply");
  const [q, setQ] = useState(params.get("q") ?? "");
  const [status, setStatus] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(null);
  const { data, loading, error, reload } = useAsyncData(
    () => service.getOrders({ kind: tab, q, status, dateFrom, dateTo, page }),
    `admin-orders-${tab}-${q}-${status}-${dateFrom}-${dateTo}-${page}`,
  );

  const isPatient = tab === "patient";
  const statusOptions = data?.statusOptions ?? [];

  function switchTab(next) {
    setTab(next);
    setStatus("");
    setPage(1);
    setSelected(null);
  }

  return (
    <>
      <DashPageHead
        title={tr("مركز الطلبات", "Orders center")}
        subtitle={tr(
          "طلبات المرضى وطلبات التوريد في عرضين منفصلين تمامًا. الإدارة تراقب فقط ولا تغيّر حالة أي طلب.",
          "Patient orders and supply orders in two fully separate views. Admin monitors only and never changes any order state.",
        )}
        breadcrumbs={[{ label: tr("الإدارة", "Admin") }, { label: tr("مركز الطلبات", "Orders") }]}
        action={<DashButton type="button" variant="outline" size="sm" onClick={reload}><RefreshCw className="size-3.5" /> {tr("تحديث", "Refresh")}</DashButton>}
      />

      <div className="mb-4 grid gap-3 sm:grid-cols-2" role="tablist" aria-label={tr("نوع الطلبات", "Order type")}>
        <button
          type="button"
          role="tab"
          aria-selected={!isPatient}
          onClick={() => switchTab("supply")}
          className={`flex items-center gap-3 border p-4 text-start transition-colors ${!isPatient ? "border-teal bg-soft-teal/40" : "bg-card hover:bg-muted/30"}`}
        >
          <span className="grid size-9 place-items-center rounded bg-teal text-primary-foreground"><PackageCheck className="size-4" /></span>
          <span>
            <span className="block text-sm font-bold text-navy">{tr("طلبات التوريد", "Supply orders")}</span>
            <span className="block text-[10px] text-muted-foreground">{tr("نموذج طلب الشراء من الصيدلي إلى المخزن", "Pharmacist → warehouse purchase-order model")}</span>
          </span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={isPatient}
          onClick={() => switchTab("patient")}
          className={`flex items-center gap-3 border p-4 text-start transition-colors ${isPatient ? "border-brand-blue bg-soft-blue/40" : "bg-card hover:bg-muted/30"}`}
        >
          <span className="grid size-9 place-items-center rounded bg-brand-blue text-white"><ClipboardList className="size-4" /></span>
          <span>
            <span className="block text-sm font-bold text-navy">{tr("طلبات المرضى", "Patient orders")}</span>
            <span className="block text-[10px] text-muted-foreground">{tr("مسار المريض → الصيدلية المستقل", "Independent patient → pharmacy lifecycle")}</span>
          </span>
        </button>
      </div>

      {data && (
        <StatusChips
          counts={data.counts}
          value={status}
          onChange={(next) => { setStatus(next); setPage(1); }}
          options={statusOptions.map((option) => [option.value, option.label])}
          totalLabel={tr("الكل", "All")}
        />
      )}

      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <div className="border bg-card px-4 py-3"><p className="text-[10px] text-muted-foreground">{tr("إجمالي العرض", "View total")}</p><p className="tabular mt-1 text-lg font-bold text-navy">{formatCount(data?.total ?? 0)}</p></div>
        <div className="border bg-card px-4 py-3"><p className="text-[10px] text-muted-foreground">{tr("القيمة الإجمالية", "Total value")}</p><p className="mt-1 text-sm font-bold text-navy">{formatMoney(data?.totalValue ?? 0)}</p></div>
        <div className="border bg-card px-4 py-3"><p className="text-[10px] text-muted-foreground">{isPatient ? tr("بانتظار قرار الصيدلية", "Awaiting pharmacy decision") : tr("بانتظار إجراء المخزن", "Awaiting warehouse action")}</p><p className="tabular mt-1 text-lg font-bold text-warning">{formatCount(data?.counts?.pendingDecision ?? 0)}</p></div>
      </div>

      <DashPanel className="mb-4" title={tr("بحث وفلترة", "Search & filters")}>
        <div className="grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-4">
          <DashField label={tr("بحث", "Search")} className="sm:col-span-2">
            <SearchInput value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder={tr("رقم الطلب أو الجهة أو الدواء", "Order number, organisation, or medicine")} />
          </DashField>
          <DashField label={tr("الحالة", "Status")}>
            <DashSelect value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
              <option value="">{tr("كل الحالات", "All statuses")}</option>
              {statusOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </DashSelect>
          </DashField>
          <div className="grid grid-cols-2 gap-2">
            <DashField label={tr("من", "From")}><DashInput type="date" value={dateFrom} onChange={(e) => { setDateFrom(e.target.value); setPage(1); }} /></DashField>
            <DashField label={tr("إلى", "To")}><DashInput type="date" value={dateTo} onChange={(e) => { setDateTo(e.target.value); setPage(1); }} /></DashField>
          </div>
        </div>
        {(q || status || dateFrom || dateTo) && (
          <div className="border-t px-4 py-2">
            <button type="button" onClick={() => { setQ(""); setStatus(""); setDateFrom(""); setDateTo(""); setPage(1); }} className="text-[11px] font-bold text-brand-blue">{tr("مسح الفلاتر", "Clear filters")}</button>
          </div>
        )}
      </DashPanel>

      {error && <DashEmpty title={tr("تعذّر تحميل الطلبات", "Orders could not be loaded")} body={error} action={<DashButton type="button" onClick={reload}>{tr("إعادة المحاولة", "Retry")}</DashButton>} />}

      {!error && (
        <DashPanel
          title={isPatient ? tr("طلبات المرضى", "Patient orders") : tr("طلبات التوريد", "Supply orders")}
          subtitle={data ? tr(`${data.total} طلبًا مطابقًا`, `${data.total} matching orders`) : undefined}
          action={<DashBadge tone="muted"><ArrowLeftRight className="me-1 size-3" /> {tr("نموذجان منفصلان", "Separate models")}</DashBadge>}
        >
          {loading ? (
            <DashRowsSkeleton rows={8} />
          ) : !data?.items?.length ? (
            <DashEmpty className="border-0" title={tr("لا توجد طلبات مطابقة", "No matching orders")} body={tr("غيّر الفلاتر أو الفترة الزمنية.", "Change the filters or date range.")} />
          ) : (
            <>
              {isPatient ? (
                <DashTable headers={[tr("الطلب", "Order"), tr("المريض", "Patient"), tr("الصيدلية", "Pharmacy"), tr("الحالة", "Status"), tr("قرار الصيدلية", "Decision"), tr("الأصناف", "Items"), tr("القيمة", "Value"), tr("التاريخ", "Date"), ""]} minWidth={1120}>
                  {data.items.map((order) => (
                    <tr key={order.id} className="hover:bg-muted/30">
                      <td className="px-3 py-3 font-bold text-navy">{order.orderNumber}</td>
                      <td className="px-3 py-3"><span className="font-semibold text-navy">{order.patient?.name}</span><span className="block text-[9px] text-muted-foreground" dir="ltr">{order.patient?.phone}</span></td>
                      <td className="px-3 py-3 text-[11px]">{order.pharmacy?.name}</td>
                      <td className="px-3 py-3"><DashStatus status={order.status} label={order.statusLabel} /></td>
                      <td className="px-3 py-3"><DashStatus status={order.pharmacyDecision === "pending" ? "pending" : order.pharmacyDecision === "accepted" ? "approved" : "rejected"} label={order.decisionLabel} /></td>
                      <td className="tabular px-3 py-3">{order.itemCount} / {formatCount(order.totalQuantity)}</td>
                      <td className="px-3 py-3 font-semibold">{formatMoney(order.total)}</td>
                      <td className="px-3 py-3 text-[10px] text-muted-foreground">{formatDate(order.createdAt)}</td>
                      <td className="px-3 py-3 text-end"><button type="button" onClick={() => setSelected(order)} className="inline-flex items-center gap-1 text-[11px] font-bold text-brand-blue"><Eye className="size-3" /> {tr("عرض", "View")}</button></td>
                    </tr>
                  ))}
                </DashTable>
              ) : (
                <DashTable headers={[tr("الطلب", "Order"), tr("الصيدلية", "Pharmacy"), tr("المخزن", "Warehouse"), tr("الحالة", "Status"), tr("الأصناف", "Items"), tr("القيمة", "Value"), tr("التاريخ", "Date"), ""]} minWidth={1060}>
                  {data.items.map((order) => (
                    <tr key={order.id} className="hover:bg-muted/30">
                      <td className="px-3 py-3 font-bold text-navy">{order.orderNumber}</td>
                      <td className="px-3 py-3 text-[11px]">{order.pharmacy?.name}</td>
                      <td className="px-3 py-3 text-[11px]">{order.warehouse?.name}</td>
                      <td className="px-3 py-3"><DashStatus status={order.status} label={order.statusLabel} /></td>
                      <td className="tabular px-3 py-3">{order.itemCount} / {formatCount(order.totalQuantity)}</td>
                      <td className="px-3 py-3 font-semibold">{formatMoney(order.total)}</td>
                      <td className="px-3 py-3 text-[10px] text-muted-foreground">{formatDate(order.createdAt)}</td>
                      <td className="px-3 py-3 text-end"><button type="button" onClick={() => setSelected(order)} className="inline-flex items-center gap-1 text-[11px] font-bold text-brand-blue"><Eye className="size-3" /> {tr("عرض", "View")}</button></td>
                    </tr>
                  ))}
                </DashTable>
              )}
              <AdminPagination data={data} onPage={setPage} />
            </>
          )}
        </DashPanel>
      )}

      <p className="mt-4 flex items-start gap-2 text-[10px] text-muted-foreground">
        <ClipboardList className="mt-0.5 size-3.5 shrink-0" />
        {tr(
          "هذه الشاشة للقراءة فقط: لا قبول أو رفض أو تجهيز أو تسليم من بوابة الإدارة. طلبات التوريد تُديرها بوابة المخزن، وطلبات المرضى تُدار من مسار الصيدلية الحالي.",
          "This screen is read-only: no accept, reject, prepare, or deliver action from admin. Supply orders are driven by the warehouse portal and patient orders by the existing pharmacy flow.",
        )}
      </p>

      {selected && (isPatient ? <PatientOrderDialog order={selected} onClose={() => setSelected(null)} tr={tr} /> : <SupplyOrderDialog order={selected} onClose={() => setSelected(null)} tr={tr} />)}
    </>
  );
}
