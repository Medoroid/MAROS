"use client";

import { useMemo, useState } from "react";
import { Plus, Save, ShieldCheck, Trash2, X, Edit3 } from "lucide-react";
import { toast } from "sonner";
import { useAsyncData } from "@/lib/pharmacist/hooks/use-async-data";
import { useAdmin } from "./admin-provider";
import { useDashboardLocale } from "@/components/dashboard/locale";
import { PERMISSIONS } from "@/lib/admin/permissions";
import { AVAILABLE_PERMISSIONS } from "@/lib/admin/mock-data";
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

const PERMISSION_LABELS = {
  "users.view": "عرض المستخدمين",
  "users.update": "تعديل حالة المستخدمين",
  "users.roles": "تعديل أدوار المستخدمين",
  "pharmacies.view": "عرض الصيدليات",
  "pharmacies.update": "تعديل حالة الصيدليات",
  "pharmacies.approve": "اعتماد الصيدليات",
  "warehouses.view": "عرض المخازن",
  "warehouses.update": "تعديل حالة المخازن",
  "warehouses.approve": "اعتماد المخازن",
  "catalog.view": "عرض كتالوج الأدوية",
  "catalog.manage": "إدارة كتالوج الأدوية",
  "categories.view": "عرض التصنيفات",
  "categories.manage": "إدارة التصنيفات",
  "orders.view": "مراقبة الطلبات",
  "notifications.view": "عرض الإشعارات",
  "activity.view": "عرض سجل النشاط",
  "activity.export": "تصدير سجل النشاط",
  "settings.view": "عرض الإعدادات",
  "settings.manage": "تعديل إعدادات المنصة",
};

function labelFor(permissionId) {
  return PERMISSION_LABELS[permissionId] ?? permissionId;
}

function roleTone(isSystem) {
  return isSystem ? "navy" : "teal";
}

export function AdminRolesScreen() {
  const { service, can } = useAdmin();
  const { tr } = useDashboardLocale();
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [createOpen, setCreateOpen] = useState(false);
  const [permOpen, setPermOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [busyRole, setBusyRole] = useState<string | null>(null);
  const [createBusy, setCreateBusy] = useState(false);
  const [permBusy, setPermBusy] = useState(false);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [createForm, setCreateForm] = useState({
    name: "",
    description: "",
    permissionIds: [],
  });
  const [selectedRole, setSelectedRole] = useState(null);
  const [permSelection, setPermSelection] = useState({});

  const canManage = can(PERMISSIONS.ROLES_MANAGE);
  const canView = can(PERMISSIONS.ROLES_VIEW);

  const { data, loading, error, reload } = useAsyncData(
    () => service.getRoles(),
    "admin-roles",
  );

  const roles = useMemo(() => {
    let rows = (data?.roles ?? []).filter((r) => {
      if (!q) return true;
      const query = q.toLowerCase();
      return [r.name, r.nameAr, r.description].join(" ").toLowerCase().includes(query);
    });
    rows = [...rows].sort((a, b) => (a.isSystem ? -1 : b.isSystem ? 1 : 0));
    return rows;
  }, [data, q]);

  async function saveRole() {
    setCreateBusy(true);
    try {
      await service.createRole({
        name: createForm.name,
        description: createForm.description,
        permissionIds: createForm.permissionIds,
      });
      toast.success(tr("تم إنشاء الدور.", "Role created."));
      setCreateOpen(false);
      setCreateForm({ name: "", description: "", permissionIds: [] });
      reload();
    } catch (err) {
      toast.error(err?.message ?? tr("تعذّر إنشاء الدور.", "Role could not be created."));
    } finally {
      setCreateBusy(false);
    }
  }

  async function savePermissions() {
    setPermBusy(true);
    try {
      const next = Object.entries(permSelection)
        .filter(([, v]) => v)
        .map(([k]) => k);
      await service.updateRolePermissions(selectedRole.id, next);
      toast.success(tr("تم حفظ صلاحيات الدور.", "Role permissions saved."));
      setPermOpen(false);
      reload();
    } catch (err) {
      toast.error(err?.message ?? tr("تعذّر حفظ الصلاحيات.", "Permissions could not be saved."));
    } finally {
      setPermBusy(false);
    }
  }

  async function confirmDelete() {
    setDeleteBusy(true);
    try {
      await service.deleteRole(selectedRole.id);
      toast.success(tr("تم حذف الدور.", "Role deleted."));
      setDeleteOpen(false);
      reload();
    } catch (err) {
      toast.error(err?.message ?? tr("تعذّر حذف الدور.", "Role could not be deleted."));
    } finally {
      setDeleteBusy(false);
    }
  }

  if (loading) {
    return (
      <>
        <DashPageHead title={tr("الأدوار والصلاحيات", "Roles & permissions")} subtitle={tr("جارٍ تحميل بيانات الأدوار…", "Loading role data…")} />
        <DashPanel><DashRowsSkeleton rows={6} /></DashPanel>
      </>
    );
  }

  if (error) {
    return (
      <DashEmpty
        title={tr("تعذّر تحميل الأدوار", "Roles could not be loaded")}
        body={error}
        action={<DashButton type="button" onClick={reload}>{tr("إعادة المحاولة", "Retry")}</DashButton>}
      />
    );
  }

  return (
    <>
      <DashPageHead
        title={tr("الأدوار والصلاحيات", "Roles & permissions")}
        subtitle={tr(
          "إدارة أدوار المنصة وصلاحيات كل دور. الأدوار الناظمة (النظامية) لا تُحذف ولا تُعدل.",
          "Manage platform roles and permissions for each role. System roles cannot be deleted or edited.",
        )}
        breadcrumbs={[{ label: tr("الإدارة", "Admin") }, { label: tr("الأدوار", "Roles") }]}
        action={
          <DashButton type="button" disabled={!canManage} onClick={() => setCreateOpen(true)}>
            <Plus className="size-3.5" /> {tr("إنشاء دور", "Create role")}
          </DashButton>
        }
      />

      {!canView && (
        <div className="mb-4 flex items-center gap-2 border border-warning/30 bg-soft-warning px-3 py-2 text-xs font-semibold text-warning">
          <ShieldCheck className="size-4" />
          {tr("هذا الدور لا يملك صلاحية عرض الأدوار.", "This role lacks roles.view.")}
        </div>
      )}

      {error && (
        <DashEmpty
          title={tr("تعذّر تحميل الأدوار", "Roles could not be loaded")}
          body={error}
          action={<DashButton type="button" onClick={reload}>{tr("إعادة المحاولة", "Retry")}</DashButton>}
        />
      )}

      {!error && (
        <DashPanel title={tr("الأدوار", "Roles")} subtitle={tr(`${roles.length} دور مسجل`, `${roles.length} roles registered`)}>
          <DashField label={tr("بحث", "Search")}>
            <SearchInput value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder={tr("اسم الدور أو وصفه", "Role name or description")} />
          </DashField>
          <DashTable
            headers={[
              tr("الدور", "Role"),
              tr("الوصف", "Description"),
              tr("المستخدمون", "Users"),
              tr("الصلاحيات", "Permissions"),
              tr("النوع", "Type"),
              tr("الإجراءات", "Actions"),
            ]}
            minWidth={900}
          >
            {roles.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-3 py-8 text-center text-xs text-muted-foreground">
                  {tr("لا توجد أدوار مطابقة.", "No matching roles.")}
                </td>
              </tr>
            ) : (
              roles.map((role) => (
                <tr key={role.id} className="hover:bg-muted/30">
                  <td className="px-3 py-3">
                    <div className="flex items-center gap-2">
                      <span className="grid size-6 shrink-0 place-items-center rounded bg-navy/10 text-navy">{role.id.charAt(0)}</span>
                      <div>
                        <div className="font-semibold text-navy">{role.name}</div>
                        <div className="text-[10px] text-muted-foreground" dir="ltr">{role.id}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-3 text-[11px] text-muted-foreground">{role.description}</td>
                  <td className="px-3 py-3 tabular text-navy">{role.userCount}</td>
                  <td className="px-3 py-3">
                    <span className="inline-flex items-center gap-1 rounded border bg-muted px-2 py-1 text-[10px]">
                      {role.permissionIds.length} {tr("صلاحية", "permissions")}
                    </span>
                  </td>
                  <td className="px-3 py-3">
                    <DashBadge tone={roleTone(role.isSystem)}>
                      {role.isSystem ? tr("نظامي", "System") : tr("مخصص", "Custom")}
                    </DashBadge>
                  </td>
                  <td className="px-3 py-3 text-right">
                    {!role.isSystem && canManage ? (
                      <>
                        <DashButton type="button" variant="outline" size="sm" onClick={() => { setSelectedRole(role); setPermSelection(Object.fromEntries(role.permissionIds.map((p) => [p, true]))); setPermOpen(true); }}>
                          <Edit3 className="size-3.5" /> {tr("تعديل الصلاحيات", "Edit permissions")}
                        </DashButton>
                        <DashButton type="button" variant="danger" size="sm" onClick={() => { setSelectedRole(role); setDeleteOpen(true); }} disabled={busyRole === role.id}>
                          <Trash2 className="size-3.5" />
                        </DashButton>
                      </>
                    ) : (
                      <span className="text-[10px] text-muted-foreground">{role.isSystem ? tr("محمي", "Protected") : tr("قراءة فقط", "Read-only")}</span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </DashTable>
          <AdminPagination data={{ page, pages: Math.max(1, Math.ceil(roles.length / 12)), total: roles.length }} onPage={setPage} />
        </DashPanel>
      )}

      {createOpen && (
        <CreateRoleDialog
          open={createOpen}
          onClose={() => setCreateOpen(false)}
          busy={createBusy}
          onSave={saveRole}
          form={createForm}
          onChange={setCreateForm}
          tr={tr}
        />
      )}

      {permOpen && selectedRole && (
        <PermissionsMatrixDialog
          open={permOpen}
          onClose={() => { setPermOpen(false); setSelectedRole(null); }}
          role={selectedRole}
          permissions={AVAILABLE_PERMISSIONS}
          busy={permBusy}
          onSave={savePermissions}
          selection={permSelection}
          onChangeSelection={setPermSelection}
          tr={tr}
        />
      )}

      {deleteOpen && selectedRole && (
        <ConfirmDeleteDialog
          open={deleteOpen}
          onClose={() => { setDeleteOpen(false); setSelectedRole(null); }}
          role={selectedRole}
          busy={deleteBusy}
          onConfirm={confirmDelete}
          tr={tr}
        />
      )}
    </>
  );
}

function CreateRoleDialog({ open, onClose, busy, onSave, form, onChange, tr }) {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-navy/50 p-4" role="presentation">
      <div role="dialog" aria-modal="true" aria-labelledby="create-role-title" className="w-full max-w-md border bg-card shadow-xl">
        <header className="flex items-center justify-between gap-3 border-b p-4">
          <h2 id="create-role-title" className="flex items-center gap-2 text-base font-bold text-navy"><Plus className="size-4 text-teal" /> {tr("إنشاء دور جديد", "Create new role")}</h2>
          <button type="button" onClick={onClose} disabled={busy} aria-label={tr("إغلاق", "Close")} className="grid size-8 place-items-center rounded border hover:bg-muted"><X className="size-4" /></button>
        </header>
        <form onSubmit={(e) => { e.preventDefault(); onSave(); }} className="space-y-3 p-4 text-xs leading-6">
          <DashField label={tr("اسم الدور", "Role name")} hint={tr("مثال: مشاهد، محلل، مشرف.", "Example: Viewer, Analyst, Supervisor.")}>
            <DashInput value={form.name} onChange={(e) => onChange({ ...form, name: e.target.value })} disabled={busy} required maxLength={80} />
          </DashField>
          <DashField label={tr("الوصف", "Description")} hint={tr("وصف قصير لصلاحية الدور واستخدامه.", "Short description of the role purpose.")}>
            <DashInput value={form.description} onChange={(e) => onChange({ ...form, description: e.target.value })} disabled={busy} maxLength={300} />
          </DashField>
          <DashField label={tr("اختر الصلاحيات", "Select permissions")} hint={tr("يجب اختيار صلاحية واحدة على الأقل.", "Select at least one permission.")}>
            <div className="grid gap-2 sm:grid-cols-2 max-h-60 overflow-y-auto p-2 border rounded bg-muted/30">
              {AVAILABLE_PERMISSIONS.map((p) => (
                <label key={p.id} className="flex items-center gap-2 rounded hover:bg-muted/50 p-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.permissionIds.includes(p.id)}
                    onChange={(e) => {
                      const next = e.target.checked
                        ? [...form.permissionIds, p.id]
                        : form.permissionIds.filter((id) => id !== p.id);
                      onChange({ ...form, permissionIds: next });
                    }}
                    disabled={busy}
                    className="size-4 rounded border accent-teal"
                  />
                  <span className="text-[11px]">{labelFor(p.id)}</span>
                </label>
              ))}
            </div>
          </DashField>
          <div className="flex justify-end gap-2 border-t pt-3">
            <DashButton type="button" variant="outline" onClick={onClose} disabled={busy}>{tr("إلغاء", "Cancel")}</DashButton>
            <DashButton type="submit" disabled={busy || !form.name || !form.permissionIds.length}>
              {busy ? <Save className="size-4 animate-spin" /> : <Save className="size-4" />}
              {busy ? tr("جارٍ الحفظ…", "Saving…") : tr("إنشاء الدور", "Create role")}
            </DashButton>
          </div>
        </form>
      </div>
    </div>
  );
}

function PermissionsMatrixDialog({ open, onClose, role, permissions, busy, onSave, selection, onChangeSelection, tr }) {
  const checkedCount = Object.values(selection).filter(Boolean).length;
  return (
    <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-navy/50 p-4" role="presentation">
      <div role="dialog" aria-modal="true" aria-labelledby="edit-perm-title" className="w-full max-w-md border bg-card shadow-xl">
        <header className="flex items-center justify-between gap-3 border-b p-4">
          <h2 id="edit-perm-title" className="flex items-center gap-2 text-base font-bold text-navy"><ShieldCheck className="size-4 text-teal" /> {tr("تعديل صلاحيات الدور", "Edit role permissions")}</h2>
          <button type="button" onClick={onClose} disabled={busy} aria-label={tr("إغلاق", "Close")} className="grid size-8 place-items-center rounded border hover:bg-muted"><X className="size-4" /></button>
        </header>
        <div className="p-4 text-xs leading-6">
          <p className="font-semibold text-navy">{role.name}</p>
          <p className="mt-1 text-[11px] text-muted-foreground">{tr("الصلاحيات المختارة:", "Selected permissions:")} <span className="font-semibold tabular">{checkedCount}</span></p>
          <div className="mt-3 grid gap-2 sm:grid-cols-2 max-h-80 overflow-y-auto p-2 border rounded bg-muted/30">
            {permissions.map((p) => (
              <label key={p.id} className="flex items-center gap-2 rounded hover:bg-muted/50 p-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(selection[p.id])}
                  onChange={(e) => onChangeSelection({ ...selection, [p.id]: e.target.checked })}
                  disabled={busy}
                  className="size-4 rounded border accent-teal"
                />
                <span className="text-[11px]">{labelFor(p.id)}</span>
              </label>
            ))}
          </div>
          <div className="mt-4 flex justify-end gap-2 border-t pt-3">
            <DashButton type="button" variant="outline" onClick={onClose} disabled={busy}>{tr("إلغاء", "Cancel")}</DashButton>
            <DashButton type="button" onClick={onSave} disabled={busy || checkedCount === 0}>
              {busy ? <Save className="size-4 animate-spin" /> : <Save className="size-4" />}
              {busy ? tr("جارٍ الحفظ…", "Saving…") : tr("حفظ الصلاحيات", "Save permissions")}
            </DashButton>
          </div>
        </div>
      </div>
    </div>
  );
}

function ConfirmDeleteDialog({ open, onClose, role, busy, onConfirm, tr }) {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-navy/50 p-4" role="presentation">
      <div role="dialog" aria-modal="true" aria-labelledby="delete-role-title" className="w-full max-w-md border bg-card shadow-xl">
        <header className="flex items-center justify-between gap-3 border-b p-4">
          <h2 id="delete-role-title" className="flex items-center gap-2 text-base font-bold text-navy"><Trash2 className="size-4 text-destructive" /> {tr("حذف الدور", "Delete role")}</h2>
          <button type="button" onClick={onClose} disabled={busy} aria-label={tr("إغلاق", "Close")} className="grid size-8 place-items-center rounded border hover:bg-muted"><X className="size-4" /></button>
        </header>
        <div className="space-y-3 p-4 text-xs leading-6">
          <p>{tr("هل أنت متأكد من حذف الدور", "Are you sure you want to delete the role")} <span className="font-semibold text-navy">{role.name}</span>?</p>
          <p className="font-semibold text-warning">{tr("لن يُحذف المستخدمون المرتبطون بهذا الدور، لكنهم سيفقدون صلاحيات هذا الدور.", "Users linked to this role are not deleted, but they will lose its permissions.")}</p>
          {role.userCount > 0 && (
            <p className="text-[10px] text-warning">{tr("هذا الدور مرتبط بعدد من المستخدمين ولا يمكن حذفه.", "This role is linked to users and cannot be deleted.")}</p>
          )}
        </div>
        <div className="flex justify-end gap-2 border-t p-4">
          <DashButton type="button" variant="outline" onClick={onClose} disabled={busy}>{tr("إلغاء", "Cancel")}</DashButton>
          <DashButton type="button" onClick={onConfirm} disabled={busy || role.userCount > 0}>
            {busy ? <Trash2 className="size-4 animate-spin" /> : <Trash2 className="size-4" />}
            {busy ? tr("جارٍ الحذف…", "Deleting…") : tr("حذف الدور", "Delete role")}
          </DashButton>
        </div>
      </div>
    </div>
  );
}

