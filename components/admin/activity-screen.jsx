"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { Activity, Download, RefreshCw, ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import { useAsyncData } from "@/lib/pharmacist/hooks/use-async-data";
import { formatDate } from "@/lib/pharmacist/utils/pricing";
import { PERMISSIONS } from "@/lib/admin/permissions";
import { useAdmin } from "./admin-provider";
import { useDashboardLocale } from "@/components/dashboard/locale";
import {
  DashBadge,
  DashButton,
  DashEmpty,
  DashField,
  DashInput,
  DashNotice,
  DashPageHead,
  DashPanel,
  DashRowsSkeleton,
  DashSelect,
  DashTable,
  SearchInput,
} from "@/components/dashboard/ui";
import { ACTION_LABEL, AdminPagination } from "./shared";

const ENTITY_LABEL = {
  user: { ar: "مستخدم", en: "User" },
  pharmacy: { ar: "صيدلية", en: "Pharmacy" },
  warehouse: { ar: "مخزن", en: "Warehouse" },
  category: { ar: "تصنيف", en: "Category" },
  settings: { ar: "إعدادات", en: "Settings" },
  supply_order: { ar: "طلب توريد", en: "Supply order" },
  patient_order: { ar: "طلب مريض", en: "Patient order" },
  session: { ar: "جلسة", en: "Session" },
};

function entityLabel(type, tr) {
  const label = ENTITY_LABEL[type];
  return label ? tr(label.ar, label.en) : type;
}

export function AdminActivityScreen() {
  const { service, can } = useAdmin();
  const { tr } = useDashboardLocale();
  const params = useSearchParams();
  const [q, setQ] = useState(params.get("q") ?? "");
  const [action, setAction] = useState(params.get("action") ?? "");
  const [entityType, setEntityType] = useState(params.get("entityType") ?? "");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [page, setPage] = useState(1);
  const [exporting, setExporting] = useState(false);
  const canExport = can(PERMISSIONS.ACTIVITY_EXPORT);
  const filters = { q, action, entityType, dateFrom, dateTo };
  const { data, loading, error, reload } = useAsyncData(
    () => service.getActivity({ ...filters, page }),
    `admin-activity-${q}-${action}-${entityType}-${dateFrom}-${dateTo}-${page}`,
  );

  async function exportCsv() {
    setExporting(true);
    try {
      const file = await service.exportActivityCsv(filters);
      const blob = new Blob([file.content], { type: "text/csv;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = file.filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      toast.success(tr("تم تنزيل سجل النشاط بصيغة CSV.", "Activity log downloaded as CSV."));
    } catch (err) {
      toast.error(err?.message ?? tr("تعذّر تصدير سجل النشاط.", "Activity log could not be exported."));
    } finally {
      setExporting(false);
    }
  }

  function clearFilters() {
    setQ("");
    setAction("");
    setEntityType("");
    setDateFrom("");
    setDateTo("");
    setPage(1);
  }

  return (
    <>
      <DashPageHead
        title={tr("سجل النشاط", "Activity log")}
        subtitle={tr(
          "إجراءات الإدارة وأحداث طلبات المرضى والتوريد في سجل زمني واحد للقراءة. التصدير متاح لمدير المنصة الأعلى فقط ويُنفّذ داخل الخدمة بفحص صلاحية.",
          "Admin actions plus patient-order and supply-order events in one read-only timeline. CSV export is Super Admin only and is permission-checked inside the service.",
        )}
        breadcrumbs={[{ label: tr("الإدارة", "Admin") }, { label: tr("سجل النشاط", "Activity log") }]}
        action={
          <div className="flex flex-wrap gap-2">
            <DashButton type="button" variant="outline" size="sm" onClick={reload}><RefreshCw className="size-3.5" /> {tr("تحديث", "Refresh")}</DashButton>
            <DashButton
              type="button"
              size="sm"
              onClick={exportCsv}
              disabled={!canExport || exporting}
              title={!canExport ? tr("متاح لمدير المنصة الأعلى فقط", "Super Admin only") : undefined}
            >
              <Download className="size-3.5" /> {exporting ? tr("جارٍ التصدير…", "Exporting…") : tr("تصدير CSV", "Export CSV")}
            </DashButton>
          </div>
        }
      />

      {!canExport && (
        <DashNotice tone="warning" className="mb-4">
          <ShieldAlert className="mt-0.5 size-4 shrink-0" />
          {tr(
            "دورك الحالي يرى السجل فقط. تصدير CSV محجوز لمدير المنصة الأعلى، والزر معطّل لأن الخدمة سترفض العملية أيضًا.",
            "Your role can view the log only. CSV export is reserved for Super Admin; the button is disabled because the service also rejects the operation.",
          )}
        </DashNotice>
      )}

      <DashPanel className="mb-4" title={tr("بحث وفلترة", "Search & filters")}>
        <div className="grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-4">
          <DashField label={tr("بحث", "Search")} className="sm:col-span-2">
            <SearchInput value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder={tr("المستخدم أو الكيان أو التفاصيل", "Actor, entity, or detail")} />
          </DashField>
          <DashField label={tr("الإجراء", "Action")}>
            <DashSelect value={action} onChange={(e) => { setAction(e.target.value); setPage(1); }}>
              <option value="">{tr("كل الإجراءات", "All actions")}</option>
              {(data?.actions ?? []).map((item) => (
                <option key={item.action} value={item.action}>{ACTION_LABEL[item.action] ?? item.label}</option>
              ))}
            </DashSelect>
          </DashField>
          <DashField label={tr("نوع الكيان", "Entity type")}>
            <DashSelect value={entityType} onChange={(e) => { setEntityType(e.target.value); setPage(1); }}>
              <option value="">{tr("كل الكيانات", "All entities")}</option>
              {(data?.entityTypes ?? []).map((entity) => (
                <option key={entity} value={entity}>{entityLabel(entity, tr)}</option>
              ))}
            </DashSelect>
          </DashField>
          <DashField label={tr("من تاريخ", "From date")}><DashInput type="date" value={dateFrom} onChange={(e) => { setDateFrom(e.target.value); setPage(1); }} /></DashField>
          <DashField label={tr("إلى تاريخ", "To date")}><DashInput type="date" value={dateTo} onChange={(e) => { setDateTo(e.target.value); setPage(1); }} /></DashField>
          <div className="flex items-end sm:col-span-2">
            <DashButton type="button" variant="outline" onClick={clearFilters}>{tr("مسح الفلاتر", "Clear filters")}</DashButton>
          </div>
        </div>
      </DashPanel>

      {error && (
        <DashEmpty
          title={tr("تعذّر تحميل سجل النشاط", "Activity log could not be loaded")}
          body={error}
          action={<DashButton type="button" onClick={reload}>{tr("إعادة المحاولة", "Retry")}</DashButton>}
        />
      )}

      {!error && (
        <DashPanel
          title={tr("الأحداث", "Events")}
          subtitle={data ? tr(`${data.total} حدثًا ضمن آخر ${data.retentionDays} يومًا`, `${data.total} events within the last ${data.retentionDays} days`) : undefined}
          action={<DashBadge tone="muted"><Activity className="me-1 size-3" /> {tr("للقراءة فقط", "Read-only")}</DashBadge>}
        >
          {loading ? (
            <DashRowsSkeleton rows={9} />
          ) : !data?.items?.length ? (
            <DashEmpty
              className="border-0"
              title={tr("لا توجد أحداث مطابقة", "No matching events")}
              body={tr("غيّر الفلاتر أو الفترة الزمنية.", "Change the filters or date range.")}
              action={<DashButton type="button" variant="outline" onClick={clearFilters}>{tr("مسح الفلاتر", "Clear filters")}</DashButton>}
            />
          ) : (
            <>
              <DashTable headers={[tr("التاريخ", "Date"), tr("الإجراء", "Action"), tr("المستخدم", "Actor"), tr("الكيان", "Entity"), tr("التفاصيل", "Detail")]} minWidth={940}>
                {data.items.map((entry) => (
                  <tr key={entry.id} className="hover:bg-muted/30">
                    <td className="whitespace-nowrap px-3 py-3 text-[10px] text-muted-foreground">{formatDate(entry.at)}</td>
                    <td className="px-3 py-3">
                      <span className="font-bold text-navy">{ACTION_LABEL[entry.action] ?? entry.actionLabel}</span>
                      <span className="block font-brand text-[9px] text-muted-foreground" dir="ltr">{entry.action}</span>
                    </td>
                    <td className="px-3 py-3">
                      <span className="font-semibold text-navy">{entry.actorName}</span>
                      <span className="block text-[9px] text-muted-foreground" dir="ltr">{entry.actor}</span>
                    </td>
                    <td className="px-3 py-3">
                      <span className="text-[11px] font-semibold text-navy">{entry.entityLabel}</span>
                      <span className="block text-[9px] text-muted-foreground">{entityLabel(entry.entityType, tr)} · {entry.entityId}</span>
                    </td>
                    <td className="max-w-96 px-3 py-3 text-[11px] leading-5 text-muted-foreground">{entry.detail}</td>
                  </tr>
                ))}
              </DashTable>
              <AdminPagination data={data} onPage={setPage} />
            </>
          )}
        </DashPanel>
      )}

      <p className="mt-4 text-[10px] leading-5 text-muted-foreground">
        {tr(
          `السجل يجمع نشاط إدارة محفوظًا وأحداثًا مشتقة من مستودعي الطلبات. لا تتم كتابة أي حدث داخل طلب أو تغيير حالته. مدة الاحتفاظ الحالية ${data?.retentionDays ?? 180} يومًا.`,
          `The log combines stored admin activity with events derived from both order repositories. It never writes into an order or changes its state. Current retention is ${data?.retentionDays ?? 180} days.`,
        )}
      </p>
      <p className="mt-2 text-[10px] text-muted-foreground">
        {tr("الأدوار المعروضة للأحداث المشتقة هي أدوار تجريبية مصدرها سجل الطلب، وليست هوية مستخدم إنتاجية.", "Actors shown for derived events are demo labels from the order record, not production user identities.")}
      </p>
    </>
  );
}
