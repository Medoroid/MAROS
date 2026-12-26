"use client";

import { useState } from "react";
import { RefreshCw, Mail, Building2, CheckCircle2, X, LoaderCircle } from "lucide-react";
import { toast } from "sonner";
import { useAsyncData } from "@/lib/pharmacist/hooks/use-async-data";
import { useAdmin } from "./admin-provider";
import { useDashboardLocale } from "@/components/dashboard/locale";
import { PERMISSIONS } from "@/lib/admin/permissions";
import {
  DashBadge,
  DashButton,
  DashEmpty,
  DashField,
  DashInput,
  DashPageHead,
  DashPanel,
  DashRowsSkeleton,
  DashTable,
} from "@/components/dashboard/ui";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui";

const PHARMACY_DOCUMENTS = ["ترخيص مزاولة", "سجل تجاري", "بطاقة ضريبية"];
const WAREHOUSE_DOCUMENTS = ["رخصة مخزن", "بطاقة ضريبية", "عقد إيجار"];

function statusTone(status) {
  switch (status) {
    case "pending": return "warning";
    case "approved": return "teal";
    case "rejected": return "error";
    default: return "muted";
  }
}

export function AdminApprovalsScreen() {
  const { service, can } = useAdmin();
  const { tr } = useDashboardLocale();
  const [activeTab, setActiveTab] = useState("pharmacies");
  const [rejectOpen, setRejectOpen] = useState(null);
  const [rejectReason, setRejectReason] = useState("");
  const [busy, setBusy] = useState(null);
  const [rejectBusy, setRejectBusy] = useState(false);

  const canApprovePharmacies = can(PERMISSIONS.PHARMACIES_APPROVE);
  const canApproveWarehouses = can(PERMISSIONS.WAREHOUSES_APPROVE);

  const { data: pharmaciesData, loading: phLoading, error: phError, reload: reloadPharmacies } = useAsyncData(
    () => service.getPendingPharmacies(),
    "admin-pending-pharmacies",
  );
  const { data: warehousesData, loading: whLoading, error: whError, reload: reloadWarehouses } = useAsyncData(
    () => service.getPendingWarehouses(),
    "admin-pending-warehouses",
  );

  const pharmacies = pharmaciesData ?? [];
  const warehouses = warehousesData ?? [];

  async function approve(type, id) {
    setBusy({ type, id });
    try {
      if (type === "pharmacy") {
        await service.approvePharmacy(id);
        toast.success(tr("تم اعتماد الصيدلية.", "Pharmacy approved."));
        reloadPharmacies();
      } else {
        await service.approveWarehouse(id);
        toast.success(tr("تم اعتماد المخزن.", "Warehouse approved."));
        reloadWarehouses();
      }
    } catch (err) {
      toast.error(err?.message ?? tr("تعذّر الاعتماد.", "Approval failed."));
    } finally {
      setBusy(null);
    }
  }

  async function submitReject() {
    setRejectBusy(true);
    try {
      if (!rejectOpen) return;
      if (rejectOpen.type === "pharmacy") {
        await service.rejectPharmacy(rejectOpen.id, rejectReason);
        toast.success(tr("تم رفض الصيدلية.", "Pharmacy rejected."));
        reloadPharmacies();
      } else {
        await service.rejectWarehouse(rejectOpen.id, rejectReason);
        toast.success(tr("تم رفض المخزن.", "Warehouse rejected."));
        reloadWarehouses();
      }
    } catch (err) {
      toast.error(err?.message ?? tr("تعذّر الرفض.", "Rejection failed."));
    } finally {
      setRejectBusy(false);
      setRejectOpen(null);
      setRejectReason("");
    }
  }

  function isBusy(type, id) {
    return Boolean(busy && busy.type === type && busy.id === id);
  }

  if (phLoading || whLoading) {
    return (
      <>
        <DashPageHead title={tr("اعتماد الكيانات", "Entity approvals")} subtitle={tr("جارٍ تحميل الكيانات بانتظار الاعتماد…", "Loading pending entities…")} />
        <DashPanel><DashRowsSkeleton rows={6} /></DashPanel>
      </>
    );
  }

  if (phError || whError) {
    return (
      <DashEmpty
        title={tr("تعذّر تحميل الاعتمادات", "Approvals could not be loaded")}
        body={phError ?? whError}
        action={<DashButton type="button" onClick={() => { reloadPharmacies(); reloadWarehouses(); }}>{tr("إعادة المحاولة", "Retry")}</DashButton>}
      />
    );
  }

  return (
    <>
      <DashPageHead
        title={tr("اعتماد الصيدليات والمخازن", "Approve pharmacies & warehouses")}
        subtitle={tr(
          "مراجعة الكيانات التجريبية بحالة قيد الانتظار واعتمادها أو رفضها مع توثيق السبب.",
          "Review demo pharmacies and warehouses awaiting approval; approve or reject with a documented reason.",
        )}
        breadcrumbs={[{ label: tr("الإدارة", "Admin") }, { label: tr("الاعتمادات", "Approvals") }]}
        action={<DashButton type="button" variant="outline" size="sm" onClick={() => { reloadPharmacies(); reloadWarehouses(); }}><RefreshCw className="size-3.5" /> {tr("تحديث", "Refresh")}</DashButton>}
      />

      {!canApprovePharmacies && !canApproveWarehouses && (
        <div className="mb-4 flex items-center gap-2 border border-warning/30 bg-soft-warning px-3 py-2 text-xs font-semibold text-warning">
          <X className="size-4" />
          {tr("هذا الدور لا يملك صلاحية الاعتماد.", "This role lacks approval permissions.")}
        </div>
      )}

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full mb-4">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="pharmacies" disabled={!canApprovePharmacies}>
            <Mail className="size-4 me-2" />
            {tr("الصيدليات", "Pharmacies")}
          </TabsTrigger>
          <TabsTrigger value="warehouses" disabled={!canApproveWarehouses}>
            <Building2 className="size-4 me-2" />
            {tr("المخازن", "Warehouses")}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="pharmacies" className="mt-4">
          {renderList(tr, pharmacies, "pharmacy", PHARMACY_DOCUMENTS, canApprovePharmacies, approve, reloadPharmacies, busy, isBusy)}
        </TabsContent>

        <TabsContent value="warehouses" className="mt-4">
          {renderList(tr, warehouses, "warehouse", WAREHOUSE_DOCUMENTS, canApproveWarehouses, approve, reloadWarehouses, busy, isBusy)}
        </TabsContent>
      </Tabs>

      {rejectOpen && (
        <RejectDialog
          open={true}
          type={rejectOpen.type}
          name={rejectOpen.name}
          id={rejectOpen.id}
          onClose={() => { setRejectOpen(null); setRejectReason(""); }}
          busy={rejectBusy}
          reason={rejectReason}
          onChangeReason={setRejectReason}
          onConfirm={submitReject}
          tr={tr}
        />
      )}
    </>
  );
}

function renderList(
  tr,
  items,
  type,
  documents,
  canApprove,
  approve,
  reload,
  busy,
  isBusy,
) {
  if (!items.length) {
    return (
      <DashEmpty
        title={tr("لا توجد طلبات انتظار", "No pending approvals")}
        body={tr("جميع الكيانات معتمدة أو مرفوضة.", "All entities are approved or rejected.")}
        action={<DashButton type="button" onClick={reload}>{tr("تحديث", "Refresh")}</DashButton>}
      />
    );
  }
  return (
    <DashPanel title={type === "pharmacy" ? tr("الصيدليات قيد الانتظار", "Pending pharmacies") : tr("المخازن قيد الانتظار", "Pending warehouses")} subtitle={tr(`${items.length} كيان بانتظار المراجعة`, `${items.length} entities pending review`)}>
      <DashTable
        headers={[
          tr("الاسم", "Name"),
          tr("المدينة / المنطقة", "Area"),
          tr("المستندات", "Documents"),
          tr("تاريخ الطلب", "Requested"),
          tr("الحالة", "Status"),
          tr("الإجراء", "Action"),
        ]}
        minWidth={700}
      >
        {items.map((item) => (
          <tr key={item.id} className="hover:bg-muted/30">
            <td className="px-3 py-3">
              <div className="flex items-center gap-2">
                <span className="grid size-6 shrink-0 place-items-center rounded bg-muted text-muted-foreground">{type === "pharmacy" ? <Mail className="size-3" /> : <Building2 className="size-3" />}</span>
                <div>
                  <div className="font-semibold text-navy">{item.name}</div>
                  <div className="text-[10px] text-muted-foreground" dir="ltr">{item.id}</div>
                </div>
              </div>
            </td>
            <td className="px-3 py-3 text-[11px] text-muted-foreground">{item.area}</td>
            <td className="px-3 py-3">
              <span className="inline-flex items-center gap-1 rounded border bg-muted px-2 py-1 text-[10px]">
                {documents.length} {tr("مستند", "docs")}
              </span>
            </td>
            <td className="px-3 py-3 text-[11px] text-muted-foreground" dir="ltr">{item.createdAt ? item.createdAt.slice(0, 10) : "—"}</td>
            <td className="px-3 py-3">
              <DashBadge tone={statusTone(item.status)}>{item.status === "pending" ? tr("قيد الانتظار", "Pending") : item.status}</DashBadge>
            </td>
            <td className="px-3 py-3 text-right">
              {canApprove ? (
                <>
                  <DashButton type="button" variant="teal" size="sm" onClick={() => approve(type, item.id)} disabled={isBusy(type, item.id)}>
                    <CheckCircle2 className="size-3.5" /> {tr("اعتماد", "Approve")}
                  </DashButton>
                  <DashButton type="button" variant="outline" size="sm" onClick={() => setRejectOpen({ type, id: item.id, name: item.name })} disabled={isBusy(type, item.id)}>
                    <X className="size-3.5" />
                  </DashButton>
                </>
              ) : (
                <span className="text-[10px] text-muted-foreground">{tr("غير مصرح", "Not allowed")}</span>
              )}
            </td>
          </tr>
        ))}
      </DashTable>
    </DashPanel>
  );
}

function RejectDialog({ open, type, name, id, onClose, busy, reason, onChangeReason, onConfirm, tr }) {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-navy/50 p-4" role="presentation">
      <div role="dialog" aria-modal="true" aria-labelledby="reject-title" className="w-full max-w-md border bg-card shadow-xl">
        <header className="flex items-center justify-between gap-3 border-b p-4">
          <h2 id="reject-title" className="flex items-center gap-2 text-base font-bold text-navy"><X className="size-4 text-destructive" /> {tr("رفض الكيان", "Reject entity")}</h2>
          <button type="button" onClick={onClose} disabled={busy} aria-label={tr("إغلاق", "Close")} className="grid size-8 place-items-center rounded border hover:bg-muted"><X className="size-4" /></button>
        </header>
        <div className="p-4 text-xs leading-6">
          <p>{tr("سبب رفض", "Reason for rejecting")} <span className="font-semibold text-navy">{name}</span>:</p>
          <DashField label={tr("السبب", "Reason")} hint={tr("سيسجل السبب في سجل النشاط.", "Reason will be recorded in the activity log.")}>
            <DashInput value={reason} onChange={(e) => onChangeReason(e.target.value)} disabled={busy} required maxLength={300} />
          </DashField>
        </div>
        <div className="flex justify-end gap-2 border-t p-4">
          <DashButton type="button" variant="outline" onClick={onClose} disabled={busy}>{tr("إلغاء", "Cancel")}</DashButton>
          <DashButton type="button" onClick={onConfirm} disabled={busy || !reason.trim()}>
            {busy ? <LoaderCircle className="size-4 animate-spin" /> : <X className="size-4" />}
            {busy ? tr("جارٍ الرفض…", "Rejecting…") : tr("تأكيد الرفض", "Confirm reject")}
          </DashButton>
        </div>
      </div>
    </div>
  );
}

