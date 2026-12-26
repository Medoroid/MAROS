"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Building2, Mail, MapPin, Phone, Plus, Search, Star } from "lucide-react";
import { toast } from "sonner";
import { usePharmacist } from "./pharmacist-provider";
import { getMockPharmacistService, MockPharmacistService } from "@/lib/pharmacist/services/mock-pharmacist-service";
import { useAsyncData } from "@/lib/pharmacist/hooks/use-async-data";
import { formatCount, formatDate } from "@/lib/pharmacist/utils/pricing";
import { PhDialog } from "./ph-dialog";
import {
  PhBadge,
  PhButton,
  PhEmpty,
  PhField,
  PhInput,
  PhMoney,
  PhPageHead,
  PhPanel,
  PhRowsSkeleton,
  PhSelect,
  PhStatusBadge,
  PhTable,
  PhTextarea,
} from "./ui";

export function SuppliersScreen() {
  const { service: ctxService } = usePharmacist();
  const service = useMemo(
    () => (ctxService instanceof MockPharmacistService ? ctxService : getMockPharmacistService()),
    [ctxService],
  );

  const [filters, setFilters] = useState({ q: "", status: "" });
  const suppliers = useAsyncData(() => service.getSuppliers(filters), JSON.stringify(filters));
  const [selected, setSelected] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);

  const [addOpen, setAddOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    nameAr: "",
    name: "",
    city: "",
    address: "",
    phone: "",
    email: "",
    contactPerson: "",
    paymentTerms: "آجل ٣٠ يوم",
    rating: "4.6",
    notes: "",
  });

  const rows = suppliers.data ?? [];

  const openDetails = async (id) => {
    setDetailsLoading(true);
    try {
      const data = await service.getSupplierById(id);
      setSelected(data);
    } catch (error) {
      toast.error(error?.message || "تعذر تحميل بيانات المورد.");
    } finally {
      setDetailsLoading(false);
    }
  };

  const submitSupplier = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      await service.addSupplier(form);
      toast.success("تمت إضافة المورد بنجاح.");
      setAddOpen(false);
      setForm({
        nameAr: "",
        name: "",
        city: "",
        address: "",
        phone: "",
        email: "",
        contactPerson: "",
        paymentTerms: "آجل ٣٠ يوم",
        rating: "4.6",
        notes: "",
      });
      suppliers.reload();
    } catch (error) {
      toast.error(error?.message || "تعذر إضافة المورد.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div dir="rtl">
      <PhPageHead
        title="الموردون والمخازن"
        subtitle="إدارة مخازن التوريد المعتمدة، شروط الدفع، ومتابعة آخر الطلبات."
        breadcrumbs={[{ label: "بوابة الصيدلي", href: "/pharmacist/dashboard" }, { label: "الموردون" }]}
        action={
          <PhButton size="sm" onClick={() => setAddOpen(true)}>
            <Plus className="size-4" /> إضافة مورد
          </PhButton>
        }
      />

      <PhPanel title="البحث والتصفية">
        <div className="grid gap-3 p-4 md:grid-cols-2">
          <PhField label="اسم المورد أو المدينة أو شروط الدفع">
            <PhInput
              value={filters.q}
              onChange={(e) => setFilters((f) => ({ ...f, q: e.target.value }))}
              placeholder="مثال: النور أو القاهرة أو آجل"
            />
          </PhField>
          <PhField label="الحالة">
            <PhSelect value={filters.status} onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))}>
              <option value="">كل الموردين</option>
              <option value="active">نشط</option>
              <option value="inactive">غير نشط</option>
            </PhSelect>
          </PhField>
        </div>
      </PhPanel>

      <div className="mt-5">
        <PhPanel title={`قائمة الموردين (${formatCount(rows.length)})`}>
          {suppliers.loading ? (
            <PhRowsSkeleton rows={5} />
          ) : suppliers.error ? (
            <PhEmpty title="تعذّر تحميل الموردين" body={suppliers.error} action={<PhButton onClick={suppliers.reload}>إعادة المحاولة</PhButton>} />
          ) : rows.length === 0 ? (
            <PhEmpty
              title="لا يوجد موردون مطابقون"
              body="جرّب تغيير نص البحث أو أضف موردًا جديدًا."
              action={
                <PhButton variant="outline" onClick={() => setFilters({ q: "", status: "" })}>
                  <Search className="size-3.5" /> مسح التصفية
                </PhButton>
              }
            />
          ) : (
            <PhTable headers={["اسم المورد", "المدينة", "شروط الدفع", "التقييم", "الطلبات", "الحالة", ""]}>
              {rows.map((s) => (
                <tr key={s.id} className="hover:bg-muted/40">
                  <td className="px-3 py-3">
                    <button
                      type="button"
                      onClick={() => openDetails(s.id)}
                      className="text-start font-bold text-navy hover:text-brand-blue hover:underline"
                    >
                      {s.nameAr}
                    </button>
                    <span dir="ltr" className="block text-end text-[11px] text-muted-foreground">{s.name}</span>
                  </td>
                  <td className="px-3 py-3 text-xs">{s.city}</td>
                  <td className="px-3 py-3 text-xs">{s.paymentTerms}</td>
                  <td className="px-3 py-3">
                    <span className="inline-flex items-center gap-1 font-bold text-navy">
                      <Star className="size-3.5 fill-warning text-warning" /> {s.rating}
                    </span>
                  </td>
                  <td className="tabular px-3 py-3">{formatCount(s.ordersCount)}</td>
                  <td className="px-3 py-3">
                    {s.isActive ? <PhBadge tone="teal">نشط</PhBadge> : <PhBadge tone="muted">غير نشط</PhBadge>}
                  </td>
                  <td className="px-3 py-3">
                    <PhButton size="sm" variant="outline" onClick={() => openDetails(s.id)}>
                      <Building2 className="size-3.5" /> التفاصيل
                    </PhButton>
                  </td>
                </tr>
              ))}
            </PhTable>
          )}
        </PhPanel>
      </div>

      <PhDialog
        open={Boolean(selected) || detailsLoading}
        onClose={() => setSelected(null)}
        size="lg"
        title={selected?.nameAr || "جاري تحميل بيانات المورد..."}
        description={selected ? `${selected.city} — ${selected.paymentTerms}` : ""}
        footer={<PhButton variant="outline" onClick={() => setSelected(null)}>إغلاق</PhButton>}
      >
        {detailsLoading ? (
          <PhRowsSkeleton rows={3} />
        ) : selected ? (
          <div className="space-y-4">
            <div className="grid gap-3 border bg-background p-3 text-xs sm:grid-cols-2">
              <div className="flex items-center gap-2"><MapPin className="size-4 text-teal" /> <span>{selected.address}</span></div>
              <div className="flex items-center gap-2"><Phone className="size-4 text-teal" /> <span dir="ltr">{selected.phone}</span></div>
              <div className="flex items-center gap-2"><Mail className="size-4 text-teal" /> <span dir="ltr">{selected.email}</span></div>
              <div className="flex items-center gap-2"><Building2 className="size-4 text-teal" /> <span>المسؤول: {selected.contactPerson}</span></div>
            </div>
            {selected.notes && (
              <p className="rounded border bg-muted/40 p-3 text-xs text-muted-foreground">{selected.notes}</p>
            )}
            <div>
              <h3 className="mb-2 text-xs font-bold text-navy">آخر طلبات التوريد ({formatCount(selected.recentOrders?.length ?? 0)})</h3>
              {!selected.recentOrders?.length ? (
                <p className="text-xs text-muted-foreground">لا توجد طلبات مسجلة لهذا المورد حتى الآن.</p>
              ) : (
                <PhTable headers={["رقم الطلب", "التاريخ", "الأصناف", "الإجمالي", "الحالة"]}>
                  {selected.recentOrders.map((o) => (
                    <tr key={o.id}>
                      <td className="px-3 py-2">
                        <Link href={`/pharmacist/orders/${o.id}`} className="font-bold text-brand-blue hover:underline">
                          {o.orderNumber}
                        </Link>
                      </td>
                      <td className="px-3 py-2 text-[11px] text-muted-foreground">{formatDate(o.createdAt)}</td>
                      <td className="tabular px-3 py-2">{formatCount(o.items.length)}</td>
                      <td className="px-3 py-2"><PhMoney value={o.total} strong /></td>
                      <td className="px-3 py-2"><PhStatusBadge status={o.status} /></td>
                    </tr>
                  ))}
                </PhTable>
              )}
            </div>
          </div>
        ) : null}
      </PhDialog>

      <PhDialog
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="إضافة مورد جديد"
        description="أدخل بيانات المخزن أو المورد وشروط الدفع لحفظه في القائمة."
        footer={
          <>
            <PhButton variant="outline" onClick={() => setAddOpen(false)}>إلغاء</PhButton>
            <PhButton type="submit" form="supplier-form" disabled={saving}>
              {saving ? "جاري الحفظ…" : "حفظ المورد"}
            </PhButton>
          </>
        }
      >
        <form id="supplier-form" onSubmit={submitSupplier} className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <PhField label="اسم المورد (عربي)">
              <PhInput required value={form.nameAr} onChange={(e) => setForm((f) => ({ ...f, nameAr: e.target.value }))} placeholder="مخزن الأمل الطبي" />
            </PhField>
            <PhField label="الاسم بالإنجليزية (اختياري)">
              <PhInput dir="ltr" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="Al Amal Medical" />
            </PhField>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <PhField label="المدينة">
              <PhInput required value={form.city} onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))} placeholder="القاهرة" />
            </PhField>
            <PhField label="شروط الدفع">
              <PhSelect value={form.paymentTerms} onChange={(e) => setForm((f) => ({ ...f, paymentTerms: e.target.value }))}>
                <option value="الدفع عند الاستلام">الدفع عند الاستلام</option>
                <option value="آجل ١٥ يوم">آجل ١٥ يوم</option>
                <option value="آجل ٣٠ يوم">آجل ٣٠ يوم</option>
                <option value="آجل ٤٥ يوم">آجل ٤٥ يوم</option>
                <option value="تحويل بنكي مقدم">تحويل بنكي مقدم</option>
              </PhSelect>
            </PhField>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <PhField label="رقم الهاتف">
              <PhInput dir="ltr" value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} placeholder="+20 100 000 0000" />
            </PhField>
            <PhField label="البريد الإلكتروني">
              <PhInput dir="ltr" type="email" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} placeholder="supply@demo.example" />
            </PhField>
            <PhField label="التقييم (1 إلى 5)">
              <PhInput type="number" min="1" max="5" step="0.1" value={form.rating} onChange={(e) => setForm((f) => ({ ...f, rating: e.target.value }))} />
            </PhField>
          </div>
          <PhField label="العنوان">
            <PhInput value={form.address} onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))} placeholder="الحي الصناعي — قطعة 8" />
          </PhField>
          <PhField label="ملاحظات">
            <PhTextarea value={form.notes} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))} placeholder="شروط إضافية أو مواعيد التوريد" />
          </PhField>
        </form>
      </PhDialog>
    </div>
  );
}
