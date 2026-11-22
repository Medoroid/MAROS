"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Check, MapPin, Pencil, Plus, Trash2 } from "lucide-react";
import { Btn, Empty, Page, PageTitle } from "@/components/maros";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

/** Address management — ported from the reference template
 *  (src/routes/addresses.tsx) with an explicit destructive-action confirmation. */
export function AddressesScreen() {
  const { addresses, selectedAddressId, selectAddress, removeAddress, cart } = useStore();
  const router = useRouter();
  const [confirmDelete, setConfirmDelete] = useState(null);

  return (
    <Page className="max-w-2xl">
      <PageTitle title="عناوين التوصيل" back />
      {addresses.length === 0 ? (
        <Empty
          title="مفيش عناوين محفوظة"
          body="ضيف عنوانك مرة واحدة وهنستخدمه في طلباتك الجاية."
          action={
            <Link href="/addresses/edit">
              <Btn>
                <Plus className="size-4" /> إضافة عنوان
              </Btn>
            </Link>
          }
        />
      ) : (
        <>
          <ul className="space-y-3">
            {addresses.map((a) => {
              const sel = a.id === selectedAddressId;
              const pending = confirmDelete === a.id;
              return (
                <li key={a.id} className={cn("surface p-4", sel && "border-teal ring-1 ring-teal")}>
                  <div className="flex items-start gap-3">
                    <button
                      onClick={() => selectAddress(a.id)}
                      className="flex flex-1 items-start gap-3 text-start"
                      aria-pressed={sel}
                    >
                      <span
                        className={cn(
                          "mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border",
                          sel && "border-teal bg-teal text-primary-foreground",
                        )}
                      >
                        {sel && <Check className="size-3" />}
                      </span>
                      <span>
                        <span className="flex items-center gap-1.5 font-bold text-navy">
                          <MapPin className="size-4 text-teal" />
                          {a.label}
                        </span>
                        <span className="block text-sm text-muted-foreground">
                          {a.street}، عمارة {a.building}، الدور {a.floor}، شقة {a.apt}
                        </span>
                        <span dir="ltr" className="block text-end text-xs text-muted-foreground">
                          {a.phone}
                        </span>
                      </span>
                    </button>
                    <Link
                      href={`/addresses/edit?id=${encodeURIComponent(a.id)}`}
                      className="grid size-9 shrink-0 place-items-center rounded-md border"
                      aria-label="تعديل العنوان"
                    >
                      <Pencil className="size-4" />
                    </Link>
                    <button
                      onClick={() => setConfirmDelete(pending ? null : a.id)}
                      className="grid size-9 shrink-0 place-items-center rounded-md border"
                      aria-label="حذف العنوان"
                      aria-expanded={pending}
                    >
                      <Trash2 className={cn("size-4", pending ? "text-destructive" : "text-muted-foreground")} />
                    </button>
                  </div>
                  {pending && (
                    <p className="mt-3 flex flex-wrap items-center gap-2 rounded-md bg-soft-error p-3 text-xs text-destructive">
                      متأكد إنك عايز تحذف العنوان ده؟
                      <button
                        onClick={() => {
                          removeAddress(a.id);
                          setConfirmDelete(null);
                        }}
                        className="rounded bg-destructive px-2 py-1 font-bold text-primary-foreground"
                      >
                        تأكيد الحذف
                      </button>
                      <button onClick={() => setConfirmDelete(null)} className="rounded border px-2 py-1 font-semibold">
                        إلغاء
                      </button>
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
          <div className="mt-4 flex flex-col gap-2 sm:flex-row">
            <Link href="/addresses/edit" className="flex-1">
              <Btn variant="outline" className="w-full">
                <Plus className="size-4" /> إضافة عنوان جديد
              </Btn>
            </Link>
            {cart.length > 0 && (
              <Btn className="flex-1" disabled={!selectedAddressId} onClick={() => router.push("/checkout")}>
                التوصيل للعنوان ده
              </Btn>
            )}
          </div>
        </>
      )}
    </Page>
  );
}
