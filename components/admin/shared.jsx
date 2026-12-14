"use client";

import { DashButton, DashPagination, DashStatus } from "@/components/dashboard/ui";

export const ADMIN_STATUS_LABEL = {
  active: "نشط",
  pending: "قيد الانتظار",
  suspended: "معلّق",
  inactive: "غير نشط",
};

export const ROLE_LABEL = {
  patient: "مريض",
  pharmacist: "صيدلي",
  warehouse: "مخزن",
  admin: "إدارة",
};

export const ROLE_TONE = {
  patient: "blue",
  pharmacist: "teal",
  warehouse: "warning",
  admin: "navy",
};

export const ACTION_LABEL = {
  "user.registered": "تسجيل مستخدم",
  "user.status": "حالة مستخدم",
  "pharmacy.status": "حالة صيدلية",
  "warehouse.status": "حالة مخزن",
  "category.create": "إضافة تصنيف",
  "category.update": "تعديل تصنيف",
  "category.status": "حالة تصنيف",
  "settings.update": "إعدادات المنصة",
  "supply_order.status": "طلب توريد",
  "patient_order.event": "طلب مريض",
  "admin.login": "دخول إدارة",
};

/** Filter chips with derived counts. */
export function StatusChips({ counts = {}, value = "", onChange, options, totalLabel = "الكل" }) {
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

/**
 * Real status-change control. The service enforces permissions; this control
 * only gives an explanation for a disabled control. Uses a native form so no
 * state is synchronised inside an effect.
 */
export function StatusChangeForm({ current, options, onChange, busy, disabled, disabledReason, labels = ADMIN_STATUS_LABEL }) {
  const selectable = options.filter((status) => status !== current);
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        const next = new FormData(event.currentTarget).get("status");
        if (next && next !== current) onChange(String(next));
      }}
      className="flex flex-wrap items-end gap-2"
    >
      <div>
        <label className="mb-1 block text-[10px] font-bold text-muted-foreground" htmlFor="status-change">
          تغيير الحالة
        </label>
        <select
          key={current}
          id="status-change"
          name="status"
          defaultValue={selectable[0] ?? current}
          disabled={disabled || busy || !selectable.length}
          className="h-9 rounded border bg-background px-2 text-xs font-semibold disabled:bg-muted disabled:text-muted-foreground"
        >
          {selectable.map((status) => (
            <option key={status} value={status}>{labels[status] ?? status}</option>
          ))}
        </select>
      </div>
      <DashButton type="submit" size="sm" disabled={disabled || busy || !selectable.length}>
        {busy ? "جارٍ الحفظ…" : "تحديث"}
      </DashButton>
      {disabled && disabledReason && (
        <p className="w-full text-[10px] text-warning">{disabledReason}</p>
      )}
    </form>
  );
}

export function EntityStatus({ status }) {
  return <DashStatus status={status} label={ADMIN_STATUS_LABEL[status]} />;
}

export function AdminPagination({ data, onPage }) {
  if (!data) return null;
  return (
    <DashPagination
      page={data.page}
      pages={data.pages}
      total={data.total}
      onPage={onPage}
      labels={{ previous: "السابق", next: "التالي", of: "من" }}
    />
  );
}

export function CountBadge({ value, label }) {
  return (
    <span className="inline-flex items-center gap-1 rounded border bg-card px-2 py-1 text-[10px] text-muted-foreground">
      {label} <strong className="tabular text-navy">{value}</strong>
    </span>
  );
}
