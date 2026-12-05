"use client";

import { cn } from "@/lib/utils";
import {
  DECISION_LABEL,
  DECISION_SHORT,
  DECISION_TONE,
  REVIEW_LABEL,
  REVIEW_SHORT,
  REVIEW_TONE,
  STATUS_LABEL,
  STATUS_TONE,
} from "@/lib/pharmacist/patient-orders/utils/patient-order-status";

/** Compact, readable status pills for the patient-order workflow only. */
function Pill({ tone, children, testId, value }) {
  return (
    <span
      data-testid={testId}
      data-value={value}
      className={cn("inline-flex items-center rounded px-1.5 py-0.5 text-[11px] font-semibold", tone)}
    >
      {children}
    </span>
  );
}

export function PatientStatusBadge({ status, testId = "status-badge" }) {
  return (
    <Pill tone={STATUS_TONE[status] ?? "bg-muted text-muted-foreground"} testId={testId} value={status}>
      {STATUS_LABEL[status] ?? status}
    </Pill>
  );
}

export function PatientDecisionBadge({ decision, short = false, testId = "decision-badge" }) {
  return (
    <Pill tone={DECISION_TONE[decision] ?? "bg-muted text-muted-foreground"} testId={testId} value={decision}>
      {(short ? DECISION_SHORT : DECISION_LABEL)[decision] ?? decision}
    </Pill>
  );
}

export function PrescriptionReviewBadge({ review, short = false, testId = "review-badge" }) {
  return (
    <Pill tone={REVIEW_TONE[review] ?? "bg-muted text-muted-foreground"} testId={testId} value={review}>
      {(short ? REVIEW_SHORT : REVIEW_LABEL)[review] ?? review}
    </Pill>
  );
}

export function PrescriptionRequirementBadge({ required }) {
  return (
    <span
      data-testid="rx-requirement"
      data-value={required ? "required" : "not_required"}
      className={cn(
        "inline-flex items-center rounded px-1.5 py-0.5 text-[11px] font-semibold",
        required ? "bg-soft-blue text-brand-blue" : "bg-muted text-muted-foreground",
      )}
    >
      {required ? "روشتة مطلوبة" : "لا تحتاج روشتة"}
    </span>
  );
}
