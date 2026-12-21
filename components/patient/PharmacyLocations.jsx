"use client";

import Link from "next/link";
import { MapPin, Phone, Clock, Building2 } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui";
import { cn } from "@/lib/utils";

/**
 * Pharmacy Locations
 * Displays pharmacy branches with addresses, hours, and map buttons.
 */
export function PharmacyLocations({ pharmacy, branches, onBranchSelect }) {
  const allBranches = branches && branches.length > 0 ? branches : [pharmacy];

  return (
    <section className="space-y-5">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Building2 className="size-5" />
            فروع الصيدلية
          </CardTitle>
          {allBranches.length > 1 && (
            <span className="ml-auto text-xs font-medium text-muted-foreground">
              {allBranches.length} فروع
            </span>
          )}
        </CardHeader>
        <CardContent className="space-y-4">
          {allBranches.length === 0 ? (
            <div className="p-6 text-center text-muted-foreground">
              <p>لا توجد فروع مسجلة لهذه الصيدلية.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {allBranches.map((branch, i) => (
                <BranchCard
                  key={branch.id || i}
                  branch={branch}
                  isMain={!branches || branches.length === 0 || i === 0}
                  onSelect={onBranchSelect}
                />
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </section>
  );
}

function BranchCard({ branch, isMain, onSelect }) {
  return (
    <div className={cn("surface p-4 rounded-xl border border-border", isMain && "border-teal/30 bg-teal/5")}>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <div className="flex-shrink-0 size-8 rounded-lg bg-muted flex items-center justify-center">
            <Building2 className="size-4 text-muted-foreground" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <h4 className="font-bold text-navy">{branch.name}</h4>
              {isMain && (
                <Badge variant="outline" size="sm">
                  الفرع الرئيسي
                </Badge>
              )}
            </div>
            <p className="text-sm text-muted-foreground truncate">
              {branch.address || branch.area}، {branch.city}
            </p>
            {branch.phone && (
              <div className="flex items-center gap-1 mt-1 text-xs text-muted-foreground">
                <Phone className="size-3" />
                <a href={`tel:${branch.phone}`} className="hover:underline">
                  {branch.phone}
                </a>
              </div>
            )}
            {branch.hours && (
              <div className="flex items-center gap-1 mt-1 text-xs text-muted-foreground">
                <Clock className="size-3" />
                {branch.hours}
              </div>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Badge
            variant={branch.isOpen !== false ? "success" : "destructive"}
            size="sm"
          >
            {branch.isOpen !== false ? "مفتوح" : "مغلق"}
          </Badge>
          <Button variant="outline" size="sm" onClick={() => onSelect?.(branch)} className="gap-1">
            <MapPin className="size-3" />
            على الخريطة
          </Button>
        </div>
      </div>
    </div>
  );
}

function Badge({ variant = "default", size = "sm", children }) {
  const variants = {
    default: "bg-muted text-muted-foreground",
    teal: "bg-teal text-primary-foreground",
    success: "bg-success text-white",
    destructive: "bg-destructive text-white",
    outline: "border border-border bg-transparent text-navy",
  };
  const sizes = {
    sm: "px-1.5 py-0.5 text-[11px]",
    md: "px-2 py-0.5 text-xs",
  };
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full font-semibold transition-colors", variants[variant], sizes[size])}>
      {children}
    </span>
  );
}

function Button({ variant = "outline", size = "sm", children, className, onClick }) {
  const base = "inline-flex items-center justify-center gap-1.5 rounded-md border px-3 py-1.5 text-sm font-medium transition-colors disabled:opacity-50";
  const variants = {
    outline: "border bg-card text-navy hover:bg-muted",
  };
  const sizes = {
    sm: "h-8 text-xs",
  };
  return (
    <button className={cn(base, variants[variant], sizes[size], className)} onClick={onClick}>
      {children}
    </button>
  );
}
