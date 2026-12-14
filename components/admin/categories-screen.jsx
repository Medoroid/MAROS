"use client";

import { useState } from "react";
import { FolderTree, LoaderCircle, Pencil, Plus, Power, RefreshCw, X } from "lucide-react";
import { toast } from "sonner";
import { useAsyncData } from "@/lib/pharmacist/hooks/use-async-data";
import { formatDate } from "@/lib/pharmacist/utils/pricing";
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
  DashTable,
  DashTextarea,
} from "@/components/dashboard/ui";
import { EntityStatus } from "./shared";

function CategoryDialog({ category, busy, error, onClose, onSave, tr }) {
  const [form, setForm] = useState({
    label: category?.label ?? "",
    labelEn: category?.labelEn ?? "",
    description: category?.description ?? "",
  });
  const [localError, setLocalError] = useState(null);
  const isEdit = Boolean(category);

  function submit(event) {
    event.preventDefault();
    if (!form.label.trim() || !form.labelEn.trim()) {
      setLocalError(tr("الاسم العربي والإنجليزي مطلوبان.", "Arabic and English names are required."));
      return;
    }
    setLocalError(null);
    onSave(form);
  }

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-navy/50 p-4" role="presentation" onMouseDown={(e) => e.target === e.currentTarget && !busy && onClose()}>
      <div role="dialog" aria-modal="true" aria-labelledby="category-dialog-title" className="mx-auto my-10 w-full max-w-lg border bg-card shadow-xl">
        <header className="flex items-center justify-between gap-3 border-b p-4">
          <h2 id="category-dialog-title" className="text-base font-bold text-navy">{isEdit ? tr("تعديل تصنيف", "Edit category") : tr("إضافة تصنيف", "Add category")}</h2>
          <button type="button" onClick={onClose} disabled={busy} aria-label={tr("إغلاق", "Close")} className="grid size-8 place-items-center rounded border hover:bg-muted"><X className="size-4" /></button>
        </header>
        <form onSubmit={submit} className="space-y-4 p-4">
          <DashField label={tr("الاسم العربي *", "Arabic name *")}><DashInput value={form.label} onChange={(e) => setForm((f) => ({ ...f, label: e.target.value }))} required /></DashField>
          <DashField label={tr("الاسم الإنجليزي *", "English name *")}><DashInput dir="ltr" className="text-start" value={form.labelEn} onChange={(e) => setForm((f) => ({ ...f, labelEn: e.target.value }))} required /></DashField>
          <DashField label={tr("الوصف", "Description")}><DashTextarea value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} maxLength={240} /></DashField>
          {(localError || error) && <p role="alert" className="rounded border border-destructive/30 bg-soft-error px-3 py-2 text-xs font-semibold text-destructive">{localError || error}</p>}
          <div className="flex justify-end gap-2">
            <DashButton type="button" variant="outline" onClick={onClose} disabled={busy}>{tr("إلغاء", "Cancel")}</DashButton>
            <DashButton type="submit" disabled={busy}>{busy ? <LoaderCircle className="size-4 animate-spin" /> : null}{isEdit ? tr("حفظ", "Save") : tr("إضافة", "Add")}</DashButton>
          </div>
        </form>
      </div>
    </div>
  );
}

export function AdminCategoriesScreen() {
  const { service } = useAdmin();
  const { tr } = useDashboardLocale();
  const { data, loading, error, reload } = useAsyncData(() => service.getCategories(), "admin-categories");
  const [dialog, setDialog] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [saveBusy, setSaveBusy] = useState(false);
  const [saveError, setSaveError] = useState(null);

  async function save(payload) {
    setSaveBusy(true);
    setSaveError(null);
    try {
      if (dialog?.id) await service.updateCategory(dialog.id, payload);
      else await service.createCategory(payload);
      toast.success(dialog?.id ? tr("حُدّث التصنيف.", "Category updated.") : tr("أُضيف التصنيف.", "Category added."));
      setDialog(null);
      reload();
    } catch (err) {
      setSaveError(err?.message ?? tr("تعذّر حفظ التصنيف.", "Category could not be saved."));
    } finally {
      setSaveBusy(false);
    }
  }

  async function toggle(category) {
    setBusyId(category.id);
    try {
      await service.toggleCategory(category.id);
      toast.success(category.isActive ? tr("عُطّل التصنيف.", "Category disabled.") : tr("فُعّل التصنيف.", "Category enabled."));
      reload();
    } catch (err) {
      toast.error(err?.message ?? tr("تعذّر تغيير حالة التصنيف.", "Category status could not be changed."));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <>
      <DashPageHead
        title={tr("التصنيفات", "Categories")}
        subtitle={tr(
          "إدارة مركزية لتصنيفات العرض. التغييرات تُحفظ في مساحة الإدارة، ولا تعيد كتابة كتالوج الصيدلي التجريبي.",
          "Central demo-category management. Changes persist in the admin namespace and never rewrite the pharmacist demo catalogue.",
        )}
        breadcrumbs={[{ label: tr("الإدارة", "Admin") }, { label: tr("التصنيفات", "Categories") }]}
        action={
          <div className="flex flex-wrap gap-2">
            <DashButton type="button" variant="outline" size="sm" onClick={reload}><RefreshCw className="size-3.5" /> {tr("تحديث", "Refresh")}</DashButton>
            <DashButton type="button" size="sm" onClick={() => { setSaveError(null); setDialog({}); }}><Plus className="size-3.5" /> {tr("تصنيف جديد", "New category")}</DashButton>
          </div>
        }
      />

      {error && <DashEmpty title={tr("تعذّر تحميل التصنيفات", "Categories could not be loaded")} body={error} action={<DashButton type="button" onClick={reload}>{tr("إعادة المحاولة", "Retry")}</DashButton>} />}

      {!error && (
        <DashPanel title={tr("قائمة التصنيفات", "Category list")} subtitle={data ? tr(`${data.length} تصنيفًا`, `${data.length} categories`) : undefined}>
          {loading ? (
            <DashRowsSkeleton rows={7} />
          ) : !data?.length ? (
            <DashEmpty className="border-0" title={tr("لا توجد تصنيفات", "No categories")} body={tr("أضف أول تصنيف تجريبي.", "Add the first demo category.")} action={<DashButton type="button" onClick={() => setDialog({})}>{tr("تصنيف جديد", "New category")}</DashButton>} />
          ) : (
            <DashTable headers={[tr("التصنيف", "Category"), tr("الأدوية", "Medicines"), tr("الحالة", "Status"), tr("آخر تحديث", "Updated"), ""]} minWidth={820}>
              {data.map((category) => (
                <tr key={category.id} className="hover:bg-muted/30">
                  <td className="px-3 py-3">
                    <div className="flex items-center gap-2">
                      <span className="grid size-7 shrink-0 place-items-center rounded bg-muted text-muted-foreground"><FolderTree className="size-3.5" /></span>
                      <div>
                        <p className="font-bold text-navy">{category.label}</p>
                        <p className="text-[10px] text-muted-foreground" dir="ltr">{category.labelEn} · {category.id}</p>
                        {category.description && <p className="mt-0.5 max-w-md text-[10px] text-muted-foreground">{category.description}</p>}
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-3"><DashBadge tone="muted">{category.medicineCount} {tr("دواء", "medicines")}</DashBadge></td>
                  <td className="px-3 py-3"><EntityStatus status={category.isActive ? "active" : "inactive"} /></td>
                  <td className="px-3 py-3 text-[10px] text-muted-foreground">{formatDate(category.updatedAt)}</td>
                  <td className="px-3 py-3">
                    <div className="flex items-center justify-end gap-3">
                      <button type="button" onClick={() => { setSaveError(null); setDialog(category); }} className="inline-flex items-center gap-1 text-[11px] font-bold text-brand-blue"><Pencil className="size-3" /> {tr("تعديل", "Edit")}</button>
                      <button type="button" onClick={() => toggle(category)} disabled={busyId === category.id} className={`inline-flex items-center gap-1 text-[11px] font-bold disabled:opacity-50 ${category.isActive ? "text-destructive" : "text-teal"}`}>
                        <Power className="size-3" /> {busyId === category.id ? tr("جارٍ…", "Working…") : category.isActive ? tr("تعطيل", "Disable") : tr("تفعيل", "Enable")}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </DashTable>
          )}
        </DashPanel>
      )}

      <DashNotice tone="warning" className="mt-4">
        {tr(
          "لا يوجد حذف للتصنيفات حفاظًا على السجل. تعطيل تصنيف لا يحذف أدويته من كتالوج العرض. أي ربط إنتاجي حقيقي بين التصنيف المركزي وكتالوج الصيدلي يحتاج Backend.",
          "Categories cannot be deleted in this demo to preserve history. Disabling one does not delete its medicines from the demo catalogue. A real production link between central categories and the pharmacist catalogue needs a backend.",
        )}
      </DashNotice>

      {dialog !== null && (
        <CategoryDialog
          key={dialog.id ?? "new"}
          category={dialog.id ? dialog : null}
          busy={saveBusy}
          error={saveError}
          onClose={() => setDialog(null)}
          onSave={save}
          tr={tr}
        />
      )}
    </>
  );
}
