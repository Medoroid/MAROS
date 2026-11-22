"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Upload, X } from "lucide-react";
import { toast } from "sonner";
import { Btn, Empty, Page, PageTitle } from "@/components/maros";
import { useStore } from "@/lib/store";

const MAX_MB = 5;

/** Prescription selection — ported from the reference template
 *  (src/routes/prescription.$id.tsx), hardened:
 *  - file type + size validation
 *  - object URL kept in memory only and revoked on replace/unmount
 *  - honest prototype copy: NO upload, NO pharmacist review (PRD §7/§12)
 *  The store only receives a boolean flag; image contents are never persisted. */
export function PrescriptionScreen({ id }) {
  const { orders, ready, markRxUploaded } = useStore();
  const router = useRouter();
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const urlRef = useRef(null);

  useEffect(() => {
    return () => {
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    };
  }, []);

  const order = orders.find((o) => o.id === id);

  const pick = (e) => {
    const f = e.target.files?.[0] ?? null;
    e.target.value = ""; // allow re-picking a file with the same name
    if (!f) return;
    if (!f.type.startsWith("image/")) return toast.error("اختار صورة للروشتة (JPG أو PNG).");
    if (f.size > MAX_MB * 1024 * 1024) return toast.error(`حجم الصورة كبير — الحد الأقصى ${MAX_MB} ميجابايت.`);
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    const url = URL.createObjectURL(f);
    urlRef.current = url;
    setFile(f);
    setPreview(url);
  };

  const remove = () => {
    if (urlRef.current) {
      URL.revokeObjectURL(urlRef.current);
      urlRef.current = null;
    }
    setFile(null);
    setPreview(null);
  };

  if (!ready)
    return (
      <Page className="max-w-xl">
        <div className="h-96 animate-pulse rounded-lg bg-muted" />
      </Page>
    );

  if (!order)
    return (
      <Page className="max-w-xl">
        <PageTitle title="رفع الروشتة" back />
        <Empty
          title="الطلب ده مش موجود"
          body="ممكن يكون الرقم غلط أو الطلب اتحذف من الجهاز ده."
          action={
            <Link href="/orders">
              <Btn>طلباتي</Btn>
            </Link>
          }
        />
      </Page>
    );

  return (
    <Page className="max-w-xl">
      <PageTitle title="رفع الروشتة" back />
      <div className="surface space-y-4 p-5">
        <p className="rounded-md bg-soft-blue p-3 text-xs leading-relaxed text-navy">
          نسخة تجريبية: الصورة بتفضل على جهازك فقط — مفيش رفع على خادم، ومفيش صيدلي استلمها أو راجعها حاليًا.
        </p>
        <p className="text-sm leading-relaxed text-muted-foreground">
          صوّر الروشتة كاملة وواضحة: اسم الدكتور، التاريخ، واسم الدواء والجرعة. في النسخة الكاملة، الصيدلي هيراجعها
          ويبلغك بالموافقة أو لو محتاج حاجة. مش هيتم تغيير أي دواء من غير موافقتك.
        </p>
        <label className="grid min-h-48 cursor-pointer place-items-center rounded-lg border-2 border-dashed bg-background p-4 text-center">
          {preview ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={preview} alt="معاينة الصورة المختارة" className="max-h-64 rounded" />
            </>
          ) : (
            <span className="text-sm text-muted-foreground">
              <Upload className="mx-auto mb-2 size-6 text-brand-blue" />
              اضغط لاختيار صورة (JPG أو PNG)
            </span>
          )}
          <input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={pick} />
        </label>
        {file && (
          <div className="flex items-center justify-between gap-2 rounded-md border p-3 text-sm">
            <span className="min-w-0 truncate text-muted-foreground" dir="ltr">
              {file.name}
            </span>
            <button onClick={remove} className="flex shrink-0 items-center gap-1 text-xs font-semibold text-destructive">
              <X className="size-4" /> إزالة الصورة
            </button>
          </div>
        )}
        <Btn
          className="w-full"
          disabled={!file}
          onClick={() => {
            markRxUploaded(order.id);
            toast.success("تم حديد الصورة على الجهاز — مفيش رفع حقيقي في النسخة دي");
            router.push(`/orders/${order.id}`);
          }}
        >
          إرسال للمراجعة
        </Btn>
      </div>
    </Page>
  );
}
