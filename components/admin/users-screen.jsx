"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Eye, RefreshCw, Users } from "lucide-react";
import { useAsyncData } from "@/lib/pharmacist/hooks/use-async-data";
import { formatDate } from "@/lib/pharmacist/utils/pricing";
import { useAdmin } from "./admin-provider";
import { useDashboardLocale } from "@/components/dashboard/locale";
import {
  DashBadge,
  DashButton,
  DashEmpty,
  DashField,
  DashPageHead,
  DashPanel,
  DashRowsSkeleton,
  DashSelect,
  DashTable,
  SearchInput,
} from "@/components/dashboard/ui";
import { AdminPagination, EntityStatus, ROLE_LABEL, ROLE_TONE, StatusChips } from "./shared";

const STATUS_OPTIONS = [
  ["active", "نشط"],
  ["pending", "قيد الانتظار"],
  ["suspended", "معلّق"],
];

const ROLE_OPTIONS = [
  ["patient", "مريض"],
  ["pharmacist", "صيدلي"],
  ["warehouse", "مخزن"],
  ["admin", "إدارة"],
];

export function AdminUsersScreen() {
  const { service } = useAdmin();
  const { tr, lang } = useDashboardLocale();
  const params = useSearchParams();
  const [q, setQ] = useState(params.get("q") ?? "");
  const [role, setRole] = useState(params.get("role") ?? "");
  const [status, setStatus] = useState(params.get("status") ?? "");
  const [page, setPage] = useState(1);
  const { data, loading, error, reload } = useAsyncData(
    () => service.getUsers({ q, role, status, page }),
    `admin-users-${q}-${role}-${status}-${page}`,
  );

  return (
    <>
      <DashPageHead
        title={tr("المستخدمون", "Users")}
        subtitle={tr(
          "حسابات المرضى والصيادلة والمخازن والإدارة. يمكن تعليق أو تنشيط حساب غير إداري؛ لا يمكن حذف الحسابات أو تعديل أدوارها في هذا العرض.",
          "Patient, pharmacist, warehouse, and admin accounts. Non-admin accounts can be suspended or activated; accounts cannot be deleted and roles cannot be changed in this demo.",
        )}
        breadcrumbs={[{ label: tr("الإدارة", "Admin") }, { label: tr("المستخدمون", "Users") }]}
        action={<DashButton type="button" variant="outline" size="sm" onClick={reload}><RefreshCw className="size-3.5" /> {tr("تحديث", "Refresh")}</DashButton>}
      />

      {data && (
        <StatusChips
          counts={data.counts}
          value={status}
          onChange={(next) => { setStatus(next); setPage(1); }}
          options={STATUS_OPTIONS}
          totalLabel={tr("الكل", "All")}
        />
      )}

      <DashPanel className="mb-4" title={tr("بحث وفلترة", "Search & filters")}>
        <div className="grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-4">
          <DashField label={tr("بحث", "Search")} className="sm:col-span-2">
            <SearchInput value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder={tr("الاسم أو البريد أو الهاتف", "Name, email, or phone")} />
          </DashField>
          <DashField label={tr("الدور", "Role")}>
            <DashSelect value={role} onChange={(e) => { setRole(e.target.value); setPage(1); }}>
              <option value="">{tr("كل الأدوار", "All roles")}</option>
              {ROLE_OPTIONS.map(([value, label]) => <option key={value} value={value}>{tr(label, ROLE_LABEL[value])}</option>)}
            </DashSelect>
          </DashField>
          <DashField label={tr("الحالة", "Status")}>
            <DashSelect value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
              <option value="">{tr("كل الحالات", "All statuses")}</option>
              {STATUS_OPTIONS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </DashSelect>
          </DashField>
        </div>
      </DashPanel>

      {error && (
        <DashEmpty
          title={tr("تعذّر تحميل المستخدمين", "Users could not be loaded")}
          body={error}
          action={<DashButton type="button" onClick={reload}>{tr("إعادة المحاولة", "Retry")}</DashButton>}
        />
      )}

      {!error && (
        <DashPanel
          title={tr("قائمة المستخدمين", "User list")}
          subtitle={data ? tr(`${data.total} مستخدمًا مطابقًا`, `${data.total} matching users`) : undefined}
        >
          {loading ? (
            <DashRowsSkeleton rows={8} />
          ) : !data?.items?.length ? (
            <DashEmpty
              className="border-0"
              title={tr("لا يوجد مستخدمون مطابقون", "No matching users")}
              body={tr("غيّر البحث أو الفلاتر.", "Change the search or filters.")}
              action={<DashButton type="button" variant="outline" onClick={() => { setQ(""); setRole(""); setStatus(""); setPage(1); }}>{tr("مسح الفلاتر", "Clear filters")}</DashButton>}
            />
          ) : (
            <>
              <DashTable headers={[tr("المستخدم", "User"), tr("الدور", "Role"), tr("الحالة", "Status"), tr("الجهة المرتبطة", "Linked entity"), tr("أُنشئ", "Created"), ""]} minWidth={940}>
                {data.items.map((user) => (
                  <tr key={user.id} className="hover:bg-muted/30">
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-2">
                        <span className="grid size-7 shrink-0 place-items-center rounded-full bg-navy text-[10px] text-white"><Users className="size-3.5" /></span>
                        <div className="min-w-0">
                          <Link href={`/admin/users/${encodeURIComponent(user.id)}`} className="block truncate font-bold text-navy hover:text-brand-blue">{user.name}</Link>
                          <span className="block truncate text-[10px] text-muted-foreground" dir="ltr">{user.email}</span>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3"><DashBadge tone={ROLE_TONE[user.role]}>{ROLE_LABEL[user.role] ?? user.role}</DashBadge>{user.adminRole && <span className="mt-1 block text-[9px] text-muted-foreground">{user.adminRole}</span>}</td>
                    <td className="px-3 py-3"><EntityStatus status={user.status} /></td>
                    <td className="max-w-48 truncate px-3 py-3 text-[11px] text-muted-foreground">{user.linkedLabel || "—"}</td>
                    <td className="px-3 py-3 text-[10px] text-muted-foreground">{formatDate(user.createdAt)}</td>
                    <td className="px-3 py-3 text-end">
                      <Link href={`/admin/users/${encodeURIComponent(user.id)}`} className="inline-flex items-center gap-1 text-[11px] font-bold text-brand-blue hover:underline">
                        <Eye className="size-3" /> {tr("التفاصيل", "Details")}
                      </Link>
                    </td>
                  </tr>
                ))}
              </DashTable>
              <AdminPagination data={data} onPage={setPage} />
            </>
          )}
        </DashPanel>
      )}

      <p className="mt-4 text-[10px] text-muted-foreground">
        {tr(
          "حسابات الإدارة محمية من التعطيل داخل هذا العرض التجريبي. جميع الأسماء والبريد وأرقام الهاتف وهمية.",
          "Admin-role accounts are protected from suspension in this demo. All names, emails, and phone numbers are fictional.",
        )}
      </p>
    </>
  );
}
