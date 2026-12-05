"use client";

import { useState } from "react";
import Link from "next/link";
import { Bell, CheckCheck } from "lucide-react";
import { toast } from "sonner";
import { usePharmacist } from "./pharmacist-provider";
import { usePatientOrders } from "./patient-orders-provider";
import { formatCount, formatDate } from "@/lib/pharmacist/utils/pricing";
import { PhButton, PhEmpty, PhNotice, PhPageHead, PhPanel } from "./ui";

const TYPE_LABEL = {
  order_created: "طلب توريد جديد",
  order_accepted: "طلب توريد مقبول",
  order_rejected: "طلب توريد مرفوض",
  status_update: "تحديث حالة توريد",
  new_order: "طلب مريض جديد",
  awaiting_rx: "بانتظار روشتة",
  accepted: "طلب مريض مقبول",
  rejected: "طلب مريض مرفوض",
  rx_review: "مراجعة روشتة",
  rx_approved: "روشتة معتمدة",
  rx_rejected: "روشتة مرفوضة",
};

const CATEGORY_LABEL = { patient_order: "طلبات المرضى", supply: "توريد المخازن" };

export function NotificationsScreen() {
  const { notifications, unread, markRead, markAllRead } = usePharmacist();
  const patient = usePatientOrders();
  const [onlyUnread, setOnlyUnread] = useState(false);
  const [category, setCategory] = useState("all");

  const merged = [
    ...notifications.map((note) => ({ ...note, category: "supply" })),
    ...patient.notifications.map((note) => ({ ...note, category: "patient_order" })),
  ].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  const shown = merged
    .filter((note) => (category === "all" ? true : note.category === category))
    .filter((note) => (onlyUnread ? !note.read : true));
  const totalUnread = unread + patient.unread;

  const categories = [
    ["all", "الكل", merged.length],
    ["patient_order", "طلبات المرضى", patient.notifications.length],
    ["supply", "توريد المخازن", notifications.length],
  ];

  async function allRead() {
    try {
      await Promise.all([markAllRead(), patient.markAllRead()]);
      toast.success("تم تعليم كل الإشعارات كمقروءة.");
    } catch {
      toast.error("تعذّر تعليم الإشعارات كمقروءة.");
    }
  }

  async function markOne(note) {
    try {
      if (note.category === "patient_order") await patient.markRead(note.id);
      else await markRead(note.id);
      toast.success("تم تعليم الإشعار كمقروء.");
    } catch {
      toast.error("تعذّر تعليم الإشعار كمقروء.");
    }
  }

  return (
    <>
      <PhPageHead
        title="إشعارات الصيدلي"
        subtitle={
          formatCount(totalUnread) +
          " إشعارًا غير مقروء — طلبات المرضى وتوريد المخازن في سجل واحد مع فصل واضح لكل مسار."
        }
        breadcrumbs={[{ label: "بوابة الصيدلي", href: "/pharmacist/dashboard" }, { label: "الإشعارات" }]}
        action={
          <PhButton variant="outline" size="sm" onClick={allRead} disabled={totalUnread === 0}>
            <CheckCheck className="size-3.5" /> تعليم الكل كمقروء
          </PhButton>
        }
      />

      <PhNotice tone="warning" className="mb-5">
        هذه الإشعارات مشتقة من سجلات الطلبات في متصفحك. لا توجد خدمة Push أو رسائل خارجية، ولا تُرسل أي إشعارات حقيقية للمرضى أو المخازن.
      </PhNotice>

      <div className="mb-3 flex flex-wrap items-center gap-1.5" role="group" aria-label="تصفية الإشعارات حسب المسار">
        {categories.map(([key, label, count]) => {
          const active = category === key;
          return (
            <button
              key={key}
              type="button"
              aria-pressed={active}
              onClick={() => setCategory(key)}
              className={
                "inline-flex items-center gap-1.5 rounded border px-2.5 py-1 text-[11px] font-semibold transition-colors " +
                (active ? "border-brand-blue bg-soft-blue text-navy" : "bg-card text-muted-foreground hover:bg-muted")
              }
            >
              {label}
              <span className="tabular rounded bg-card px-1 text-[10px] text-muted-foreground">{formatCount(count)}</span>
            </button>
          );
        })}
      </div>

      <PhPanel
        title="السجل"
        subtitle={onlyUnread ? "غير المقروءة فقط" : "كل الإشعارات"}
        action={
          <button type="button" onClick={() => setOnlyUnread((value) => !value)} className="rounded border px-2.5 py-1 text-[11px] font-semibold text-navy hover:bg-muted">
            {onlyUnread ? "عرض الكل" : "غير المقروءة فقط"}
          </button>
        }
      >
        {shown.length === 0 ? (
          <PhEmpty className="border-0" title="لا توجد إشعارات" body={onlyUnread ? "كل الإشعارات مقروءة." : "ستظهر تحديثات الطلبات هنا بعد تنفيذ إجراء."} />
        ) : (
          <ul className="divide-y">
            {shown.map((note) => (
              <li key={note.id} className={note.read ? "bg-card" : "bg-soft-blue/40"}>
                <div className="flex items-start gap-3 px-4 py-3">
                  <span
                    className={
                      "mt-1.5 size-2 shrink-0 rounded-full " +
                      (note.read ? "bg-muted" : note.category === "patient_order" ? "bg-brand-blue" : "bg-teal")
                    }
                    aria-hidden="true"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-xs font-bold text-navy">{note.title}</p>
                      <span
                        className={
                          "rounded px-1.5 py-0.5 text-[10px] font-semibold " +
                          (note.category === "patient_order" ? "bg-soft-blue text-brand-blue" : "bg-muted text-muted-foreground")
                        }
                      >
                        {CATEGORY_LABEL[note.category]}
                      </span>
                      <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-semibold text-muted-foreground">
                        {TYPE_LABEL[note.type] ?? note.type}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] leading-6 text-muted-foreground">{note.body}</p>
                    <div className="mt-1.5 flex items-center gap-3 text-[10px] text-muted-foreground">
                      <span className="tabular">{formatDate(note.createdAt)}</span>
                      {note.orderId && (
                        <Link
                          href={
                            note.category === "patient_order"
                              ? "/pharmacist/patient-orders/" + note.orderId
                              : "/pharmacist/orders/" + note.orderId
                          }
                          className="font-bold text-brand-blue hover:underline"
                        >
                          {note.category === "patient_order" ? "عرض طلب المريض" : "عرض طلب التوريد"}
                        </Link>
                      )}
                      {!note.read && (
                        <button type="button" onClick={() => markOne(note)} className="font-bold text-brand-blue hover:underline">
                          تعليم كمقروء
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </PhPanel>

      <p className="mt-4 flex items-center gap-2 text-[11px] text-muted-foreground"><Bell className="size-3.5" /> الإشعارات محلية بالكامل وتُحفظ في المتصفح، ومساحة طلبات المرضى منفصلة عن توريد المخازن.</p>
    </>
  );
}
