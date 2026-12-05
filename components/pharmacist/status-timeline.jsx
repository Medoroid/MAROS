"use client";

import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { STATUS_LABEL, STATUS_NOTE } from "@/lib/pharmacist/utils/order-status";
import { formatDate } from "@/lib/pharmacist/utils/pricing";

/** Vertical status timeline driven by the order's statusHistory. */
export function StatusTimeline({ history = [] }) {
  if (history.length === 0) return <p className="text-xs text-muted-foreground">لا يوجد سجل حالات لهذا الطلب.</p>;
  return (
    <ol className="space-y-0">
      {history.map((event, i) => {
        const last = i === history.length - 1;
        return (
          <li key={`${event.status}-${i}`} className="flex gap-3">
            <div className="flex flex-col items-center">
              <span
                className={cn(
                  "grid size-6 shrink-0 place-items-center rounded-full border text-[10px] font-bold",
                  last ? "border-teal bg-teal text-primary-foreground" : "border-border bg-muted text-muted-foreground",
                )}
              >
                {last ? <Check className="size-3.5" /> : i + 1}
              </span>
              {!last && <span className="h-9 w-px bg-border" aria-hidden="true" />}
            </div>
            <div className="pb-3 pt-0.5">
              <p className={cn("text-xs font-bold", last ? "text-navy" : "text-muted-foreground")}>{STATUS_LABEL[event.status] ?? event.status}</p>
              <p className="mt-0.5 text-[11px] leading-5 text-muted-foreground">{event.note ?? STATUS_NOTE[event.status]}</p>
              <p className="tabular mt-0.5 text-[10px] text-muted-foreground">{formatDate(event.at)}{event.demo ? " · محاكاة" : ""}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
