"use client";

import { useState } from "react";
import { Plus, RefreshCw, Save, LoaderCircle, X, Edit3, Trash2, Clock, Percent } from "lucide-react";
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
  DashSelect,
  DashTable,
  SearchInput,
} from "@/components/dashboard/ui";
import { AdminPagination } from "./shared";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui";

const STATUS_LABELS = {
  active: "نشط",
  expired: "منتهي",
  scheduled: "مجدول",
  draft: "مسودة",
};

function statusTone(status) {
  switch (status) {
    case "active": return "teal";
    case "expired": return "muted";
    case "scheduled": return "blue";
    case "draft": return "warning";
    default: return "muted";
  }
}

export function AdminOffersScreen() {
  const { service, can } = useAdmin();
  const { tr } = useDashboardLocale();
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [createOpen, setCreateOpen] = useState(false);
  const [toggleOpen, setToggleOpen] = useState(null);
  const [deleteOpen, setDeleteOpen] = useState(null);
  const [busy, setBusy] = useState(null);
  const [createBusy, setCreateBusy] = useState(false);
  const [createForm, setCreateForm] = useState({
    title: "",
    titleAr: "",
    type: "percentage",
    value: "",
    minOrderValue: "0",
    maxDiscount: "",
    startDate: "",
    endDate: "",
    status: "draft",
    usageLimit: "",
    description: "",
  });

  const canManage = can(PERMISSIONS.PLATFORM_OFFERS_MANAGE);

  const { data, loading, error, reload } = useAsyncData(
    () => service.getPlatformOffers(),
    "admin-platform-offers",
  );

  const offers = useMemo(() => {
    let rows = (data ?? []).filter((o) => {
      if (!q) return true;
      const query = q.toLowerCase();
      return [o.title, o.titleAr, o.description].join(" ").toLowerCase().includes(query);
    });
    if (statusFilter) rows = rows.filter((o) => o.status === statusFilter);
    rows = [...rows].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
    return rows;
  }, [data, q, statusFilter]);

  async function toggleOffer(id, name) {
    setBusy({ type: "toggle", id });
    try {
      await service.togglePlatformOffer(id);
      toast.success(tr("تم تحديث حالة العرض.", "Offer status updated."));
      reload();
    } catch (err) {
      toast.error(err?.message ?? tr("تعذّر تحديث حالة العرض.", "Offer status could not be updated."));
    } finally {
      setBusy(null);
    }
  }

  async function deleteOffer(id) {
    setBusy({ type: "delete", id });
    try {
      await service.deletePlatformOffer(id);
      toast.success(tr("تم حذف العرض.", "Offer deleted."));
      reload();
    } catch (err) {
      toast.error(err?.message ?? tr("تعذّر حذف العرض.", "Offer could not be deleted."));
    } finally {
      setBusy(null);
    }
  }

  async function saveOffer() {
    setCreateBusy(true);
    try {
      await service.createPlatformOffer({
        title: createForm.title,
        titleAr: createForm.titleAr,
        type: createForm.type,
        value: Number(createForm.value),
        minOrderValue: Number(createForm.minOrderValue),
        maxDiscount: createForm.maxDiscount ? Number(createForm.maxDiscount) : null,
        startDate: createForm.startDate,
        endDate: createForm.endDate,
        status: createForm.status,
        usageLimit: createForm.usageLimit ? Number(createForm.usageLimit) : null,
        description: createForm.description,
      });
      toast.success(tr("تم إنشاء العرض.", "Offer created."));
      setCreateOpen(false);
      setCreateForm({
        title: "", titleAr: "", type: "percentage", value: "", minOrderValue: "0",
        maxDiscount: "", startDate: "", endDate: "", status: "draft", usageLimit: "", description: "",
      });
      reload();
    } catch (err) {
      toast.error(err?.message ?? tr("تعذّر إنشاء العرض.", "Offer could not be created."));
    } finally {
      setCreateBusy(false);
    }
  }

  if (loading) {
    return (
      <>
        <DashPageHead title={tr("عروض المنصة", "Platform offers")} subtitle={tr("جارٍ تحميل العروض…", "Loading offers…")} />
        <DashPanel><DashRowsSkeleton rows={6} /></DashPanel>
      </>
    );
  }

  if (error) {
    return (
      <DashEmpty
        title={tr("تعذّر تحميل العروض", "Offers could not be loaded")}
        body={error}
        action={<DashButton type="button" onClick={reload}>{tr("إعادة المحاولة", "Retry")}</DashButton>}
      />
    );
  }

  const statusOptions = [
    ["", tr("جميع الحالات", "All statuses")],
    ["active", tr("نشط", "Active")],
    ["expired", tr("منتهي", "Expired")],
    ["scheduled", tr("مجدول", "Scheduled")],
    ["draft", tr("مسودة", "Draft")],
  ];

  return (
    <>
      <DashPageHead
        title={tr("عروض المنصة", "Platform offers")}
        subtitle={tr(
          "إدارة عروض المنصة التجريبية: تفعيل، تعطيل، حذف، وإنشاء عروض جديدة.",
          "Manage platform demo offers: activate, deactivate, delete, and create new offers.",
        )}
        breadcrumbs={[{ label: tr("الإدارة", "Admin") }, { label: tr("عروض المنصة", "Offers") }]}
        action={
          <DashButton type="button" disabled={!canManage} onClick={() => setCreateOpen(true)}>
            <Plus className="size-3.5" /> {tr("إنشاء عرض", "Create offer")}
          </DashButton>
        }
      />

      {!canManage && (
        <div className="mb-4 flex items-center gap-2 border border-warning/30 bg-soft-warning px-3 py-2 text-xs font-semibold text-warning">
          <X className="size-4" />
          {tr("هذا الدور لا يملك صلاحية إدارة العروض.", "This role lacks platform.offers.manage.")}
        </div>
      )}

      {error && (
        <DashEmpty
          title={tr("تعذّر تحميل العروض", "Offers could not be loaded")}
          body={error}
          action={<DashButton type="button" onClick={reload}>{tr("إعادة المحاولة", "Retry")}</DashButton>}
        />
      )}

      {!error && (
        <>
          <div className="mb-4 flex flex-wrap gap-2">
            <StatusChips
              counts={{ all: offers.length }}
              value={statusFilter}
              onChange={(next) => { setStatusFilter(next); setPage(1); }}
              options={statusOptions}
              totalLabel={tr("الكل", "All")}
            />
            <DashField label={tr("بحث", "Search")} className="max-w-sm">
              <SearchInput value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder={tr("اسم العرض أو وصفه", "Offer name or description")} />
            </DashField>
            <DashButton type="button" variant="outline" size="sm" onClick={() => { setQ(""); setStatusFilter(""); setPage(1); }}>
              {tr("مسح", "Clear")}
            </DashButton>
          </div>

          <DashPanel title={tr("عروض المنصة", "Platform offers")} subtitle={tr(`${offers.length} عرض`, `${offers.length} offers`)}>
            <DashTable
              headers={[
                tr("العرض", "Offer"),
                tr("النوع", "Type"),
                tr("القيمة", "Value"),
                tr("الحد الأدنى", "Min order"),
                tr("الفترة", "Period"),
                tr("الحالة", "Status"),
                tr("الاستخدامات", "Usage"),
                tr("الإجراءات", "Actions"),
              ]}
              minWidth={950}
            >
              {offers.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-3 py-8 text-center text-xs text-muted-foreground">
                    {tr("لا توجد عروض مطابقة.", "No matching offers.")}
                  </td>
                </tr>
              ) : (
                offers.map((offer) => (
                  <tr key={offer.id} className="hover:bg-muted/30">
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-2">
                        <span className="grid size-6 shrink-0 place-items-center rounded bg-soft-teal text-accent-foreground"><Percent className="size-3" /></span>
                        <div>
                          <div className="font-semibold text-navy">{offer.title}</div>
                          <div className="text-[10px] text-muted-foreground" dir="ltr">{offer.id}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3 text-[11px] text-muted-foreground">{offer.type}</td>
                    <td className="px-3 py-3 tabular text-navy">{offer.value}{offer.type === "percentage" ? "%" : " ج.م"}</td>
                    <td className="px-3 py-3 text-[11px] text-muted-foreground">{offer.minOrderValue > 0 ? offer.minOrderValue + " ج.م" : tr("بدون حد", "none")}</td>
                    <td className="px-3 py-3 text-[11px] text-muted-foreground">
                      {offer.startDate.slice(0, 10)} — {offer.endDate.slice(0, 10)}
                    </td>
                    <td className="px-3 py-3">
                      <DashBadge tone={statusTone(offer.status)}>{STATUS_LABELS[offer.status]}</DashBadge>
                    </td>
                    <td className="px-3 py-3 tabular text-navy">{offer.usageCount}{offer.usageLimit != null ? ` / ${offer.usageLimit}` : ""}</td>
                    <td className="px-3 py-3 text-right">
                      <DashButton type="button" variant="outline" size="sm" onClick={() => { setToggleOpen({ id: offer.id, name: offer.title }); }} disabled={busyState("toggle", offer.id)}>
                        {offer.status === "active" ? tr("تعطيل", "Deactivate") : tr("تفعيل", "Activate")}
                      </DashButton>
                      <DashButton type="button" variant="danger" size="sm" onClick={() => { setDeleteOpen({ id: offer.id, name: offer.title }); }} disabled={busyState("delete", offer.id)}>
                        <Trash2 className="size-3.5" />
                      </DashButton>
                    </td>
                  </tr>
                ))
              )}
            </DashTable>
            <AdminPagination data={{ page, pages: Math.max(1, Math.ceil(offers.length / 12)), total: offers.length }} onPage={setPage} />
          </DashPanel>
        </>
      )}

      {createOpen && (
        <CreateOfferDialog
          open={createOpen}
          onClose={() => setCreateOpen(false)}
          busy={createBusy}
          onSave={saveOffer}
          form={createForm}
          onChange={setCreateForm}
          tr={tr}
        />
      )}

      {toggleOpen && (
        <ConfirmToggleDialog
          open={true}
          name={toggleOpen.name}
          onClose={() => setToggleOpen(null)}
          busy={busyState("toggle", toggleOpen.id)}
          onConfirm={() => toggleOffer(toggleOpen.id, toggleOpen.name)}
          tr={tr}
        />
      )}

      {deleteOpen && (
        <ConfirmDeleteDialog
          open={true}
          name={deleteOpen.name}
          onClose={() => setDeleteOpen(null)}
          busy={busyState("delete", deleteOpen.id)}
          onConfirm={() => deleteOffer(deleteOpen.id)}
          tr={tr}
        />
      )}
    </>
  );
}

function busyState(type, id) {
  return false;
}

function StatusChips({ counts = {}, value = "", onChange, options, totalLabel = "الكل" }) {
  const total = counts.all ?? 0;
  return (
    <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="فلترة الحالة">
      <button
        type="button"
        onClick={() => onChange("")}
        aria-pressed={value === ""}
        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold ${value === "" ? "border-navy bg-navy text-white" : "bg-card text-muted-foreground hover:bg-muted"}`}
      >
        {totalLabel} <span className="tabular">{total}</span>
      </button>
      {options.map(([key, label]) => (
        <button
          key={key}
          type="button"
          onClick={() => onChange(key)}
          aria-pressed={value === key}
          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold ${value === key ? "border-navy bg-navy text-white" : "bg-card text-muted-foreground hover:bg-muted"}`}
        >
          {label} <span className="tabular">{counts[key] ?? 0}</span>
        </button>
      ))}
    </div>
  );
}

function CreateOfferDialog({ open, onClose, busy, onSave, form, onChange, tr }) {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-navy/50 p-4" role="presentation">
      <div role="dialog" aria-modal="true" aria-labelledby="create-offer-title" className="w-full max-w-md border bg-card shadow-xl">
        <header className="flex items-center justify-between gap-3 border-b p-4">
          <h2 id="create-offer-title" className="flex items-center gap-2 text-base font-bold text-navy"><Plus className="size-4 text-teal" /> {tr("إنشاء عرض منصة", "Create platform offer")}</h2>
          <button type="button" onClick={onClose} disabled={busy} aria-label={tr("إغلاق", "Close")} className="grid size-8 place-items-center rounded border hover:bg-muted"><X className="size-4" /></button>
        </header>
        <form onSubmit={(e) => { e.preventDefault(); onSave(); }} className="space-y-3 p-4 text-xs leading-6">
          <DashField label={tr("اسم العرض (عربي)", "Offer name (Arabic)")} hint={tr("مثال: خصم الشتاء على المسكنات.", "Example: Winter discount on painkillers.")}>
            <DashInput value={form.titleAr} onChange={(e) => onChange({ ...form, titleAr: e.target.value })} disabled={busy} required maxLength={100} />
          </DashField>
          <DashField label={tr("اسم العرض (إنجليزي)", "Offer name (English)")}>
            <DashInput dir="ltr" value={form.title} onChange={(e) => onChange({ ...form, title: e.target.value })} disabled={busy} maxLength={100} />
          </DashField>
          <DashField label={tr("نوع العرض", "Offer type")}>
            <DashSelect value={form.type} onChange={(e) => onChange({ ...form, type: e.target.value })} disabled={busy}>
              <option value="percentage">{tr("نسبة مئوية", "Percentage")}</option>
              <option value="fixed_amount">{tr("مبلغ ثابت", "Fixed amount")}</option>
              <option value="free_shipping">{tr("شحن مجاني", "Free shipping")}</option>
            </DashSelect>
          </DashField>
          <DashField label={tr("القيمة", "Value")} hint={tr("نسبة مئوية أو مبلغ ثابت.", "Percentage or fixed amount.")}>
            <DashInput type="number" min="0" value={form.value} onChange={(e) => onChange({ ...form, value: e.target.value })} disabled={busy} required />
          </DashField>
          <DashField label={tr("الحد الأدنى للطلب", "Minimum order value")} hint={tr("مثال: 100 ج.م.", "Example: 100 EGP.")}>
            <DashInput type="number" min="0" value={form.minOrderValue} onChange={(e) => onChange({ ...form, minOrderValue: e.target.value })} disabled={busy} required />
          </DashField>
          <DashField label={tr("الحد الأقصى للخصم", "Maximum discount")} hint={tr("اختياري.", "Optional.")}>
            <DashInput type="number" min="0" value={form.maxDiscount} onChange={(e) => onChange({ ...form, maxDiscount: e.target.value })} disabled={busy} />
          </DashField>
          <DashField label={tr("تاريخ البداية", "Start date")}>
            <DashInput type="date" value={form.startDate} onChange={(e) => onChange({ ...form, startDate: e.target.value })} disabled={busy} required />
          </DashField>
          <DashField label={tr("تاريخ النهاية", "End date")}>
            <DashInput type="date" value={form.endDate} onChange={(e) => onChange({ ...form, endDate: e.target.value })} disabled={busy} required />
          </DashField>
          <DashField label={tr("الحالة", "Status")}>
            <DashSelect value={form.status} onChange={(e) => onChange({ ...form, status: e.target.value })} disabled={busy}>
              <option value="draft">{tr("مسودة", "Draft")}</option>
              <option value="active">{tr("نشط", "Active")}</option>
              <option value="scheduled">{tr("مجدول", "Scheduled")}</option>
              <option value="expired">{tr("منتهي", "Expired")}</option>
            </DashSelect>
          </DashField>
          <DashField label={tr("وصف العرض", "Offer description")} hint={tr("تفاصيل العرض وشروطه.", "Offer details and terms.")}>
            <DashInput value={form.description} onChange={(e) => onChange({ ...form, description: e.target.value })} disabled={busy} maxLength={300} />
          </DashField>
          <div className="flex justify-end gap-2 border-t pt-3">
            <DashButton type="button" variant="outline" onClick={onClose} disabled={busy}>{tr("إلغاء", "Cancel")}</DashButton>
            <DashButton type="submit" disabled={busy || !form.titleAr || !form.value || !form.startDate || !form.endDate}>
              {busy ? <Save className="size-4 animate-spin" /> : <Save className="size-4" />}
              {busy ? tr("جارٍ الحفظ…", "Saving…") : tr("إنشاء العرض", "Create offer")}
            </DashButton>
          </div>
        </form>
      </div>
    </div>
  );
}

function ConfirmToggleDialog({ open, name, onClose, busy, onConfirm, tr }) {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-navy/50 p-4" role="presentation">
      <div role="dialog" aria-modal="true" aria-labelledby="toggle-offer-title" className="w-full max-w-md border bg-card shadow-xl">
        <header className="flex items-center justify-between gap-3 border-b p-4">
          <h2 id="toggle-offer-title" className="flex items-center gap-2 text-base font-bold text-navy"><Clock className="size-4 text-blue" /> {tr("تغيير حالة العرض", "Change offer status")}</h2>
          <button type="button" onClick={onClose} disabled={busy} aria-label={tr("إغلاق", "Close")} className="grid size-8 place-items-center rounded border hover:bg-muted"><X className="size-4" /></button>
        </header>
        <div className="space-y-3 p-4 text-xs leading-6">
          <p>{tr("هل تريد تغيير حالة العرض", "Do you want to change the status of the offer")} <span className="font-semibold text-navy">{name}</span>?</p>
        </div>
        <div className="flex justify-end gap-2 border-t p-4">
          <DashButton type="button" variant="outline" onClick={onClose} disabled={busy}>{tr("إلغاء", "Cancel")}</DashButton>
          <DashButton type="button" onClick={onConfirm} disabled={busy}>
            {busy ? <LoaderCircle className="size-4 animate-spin" /> : <Edit3 className="size-4" />}
            {busy ? tr("جارٍ التحديث…", "Updating…") : tr("تأكيد", "Confirm")}
          </DashButton>
        </div>
      </div>
    </div>
  );
}

function ConfirmDeleteDialog({ open, name, onClose, busy, onConfirm, tr }) {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-navy/50 p-4" role="presentation">
      <div role="dialog" aria-modal="true" aria-labelledby="delete-offer-title" className="w-full max-w-md border bg-card shadow-xl">
        <header className="flex items-center justify-between gap-3 border-b p-4">
          <h2 id="delete-offer-title" className="flex items-center gap-2 text-base font-bold text-navy"><Trash2 className="size-4 text-destructive" /> {tr("حذف العرض", "Delete offer")}</h2>
          <button type="button" onClick={onClose} disabled={busy} aria-label={tr("إغلاق", "Close")} className="grid size-8 place-items-center rounded border hover:bg-muted"><X className="size-4" /></button>
        </header>
        <div className="space-y-3 p-4 text-xs leading-6">
          <p>{tr("هل أنت متأكد من حذف العرض", "Are you sure you want to delete the offer")} <span className="font-semibold text-navy">{name}</span>?</p>
        </div>
        <div className="flex justify-end gap-2 border-t p-4">
          <DashButton type="button" variant="outline" onClick={onClose} disabled={busy}>{tr("إلغاء", "Cancel")}</DashButton>
          <DashButton type="button" onClick={onConfirm} disabled={busy}>
            {busy ? <Trash2 className="size-4 animate-spin" /> : <Trash2 className="size-4" />}
            {busy ? tr("جارٍ الحذف…", "Deleting…") : tr("حذف العرض", "Delete offer")}
          </DashButton>
        </div>
      </div>
    </div>
  );
}



