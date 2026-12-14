"use client";

import { forwardRef, useMemo } from "react";
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "./Button";

export const Pagination = forwardRef(
  ({
    currentPage = 1,
    totalPages = 1,
    totalItems = 0,
    pageSize = 10,
    showPageSize = true,
    pageSizes = [10, 20, 50, 100],
    onPageChange,
    onPageSizeChange,
    className,
    showFirstLast = true,
    showPrevNext = true,
    maxPageButtons = 5,
    ...props
  }, ref) => {
    const pages = useMemo(() => {
      if (totalPages <= maxPageButtons) {
        return Array.from({ length: totalPages }, (_, i) => i + 1);
      }

      const half = Math.floor(maxPageButtons / 2);
      let start = Math.max(1, currentPage - half);
      let end = Math.min(totalPages, start + maxPageButtons - 1);

      if (end - start + 1 < maxPageButtons) {
        start = Math.max(1, end - maxPageButtons + 1);
      }

      const result = [];
      if (start > 1) {
        result.push(1);
        if (start > 2) result.push("...");
      }
      for (let i = start; i <= end; i++) {
        result.push(i);
      }
      if (end < totalPages) {
        if (end < totalPages - 1) result.push("...");
        result.push(totalPages);
      }
      return result;
    }, [totalPages, currentPage, maxPageButtons]);

    if (totalPages <= 1) return null;

    const startItem = (currentPage - 1) * pageSize + 1;
    const endItem = Math.min(currentPage * pageSize, totalItems);

    return (
      <nav
        ref={ref}
        aria-label="التنقل بين الصفحات"
        className={cn("flex flex-wrap items-center justify-between gap-4 px-2 py-2", className)}
        {...props}
      >
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          {showPageSize && (
            <>
              <span>إظهار</span>
              <select
                value={pageSize}
                onChange={(e) => onPageSizeChange?.(Number(e.target.value))}
                className="h-9 w-auto rounded-md border border-border bg-background px-2 text-sm outline-none focus:border-brand-blue"
                aria-label="حجم الصفحة"
              >
                {pageSizes.map((size) => (
                  <option key={size} value={size}>{size} صف</option>
                ))}
              </select>
            </>
          )}
          <span>صفحة {currentPage} من {totalPages}</span>
          {totalItems > 0 && (
            <span>({startItem}–{endItem} من {totalItems})</span>
          )}
        </div>

        <div className="flex items-center gap-1">
          {showFirstLast && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => onPageChange?.(1)}
              disabled={currentPage === 1}
              aria-label="الصفحة الأولى"
            >
              <ChevronsRight className="size-4" />
            </Button>
          )}
          {showPrevNext && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => onPageChange?.(currentPage - 1)}
              disabled={currentPage === 1}
              ariaLabel="السابق"
            >
              <ChevronRight className="size-4" />
            </Button>
          )}
          {pages.map((page, i) =>
            page === "..." ? (
              <span key={`ellipsis-${i}`} className="px-2 text-muted-foreground">...</span>
            ) : (
              <Button
                key={page}
                variant={page === currentPage ? "primary" : "outline"}
                size="sm"
                onClick={() => onPageChange?.(page)}
                aria-label={`صفحة ${page}`}
                aria-current={page === currentPage ? "page" : undefined}
                className="min-w-[40px]"
              >
                {page}
              </Button>
            )
          )}
          {showPrevNext && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => onPageChange?.(currentPage + 1)}
              disabled={currentPage === totalPages}
              ariaLabel="التالي"
            >
              <ChevronLeft className="size-4" />
            </Button>
          )}
          {showFirstLast && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => onPageChange?.(totalPages)}
              disabled={currentPage === totalPages}
              aria-label="الصفحة الأخيرة"
            >
              <ChevronsLeft className="size-4" />
            </Button>
          )}
        </div>
      </nav>
    );
  }
);

Pagination.displayName = "Pagination";

export const SimplePagination = ({
  currentPage = 1,
  totalPages = 1,
  onPageChange,
  className,
  maxButtons = 5,
}) => {
  const pages = useMemo(() => {
    if (totalPages <= maxButtons) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }
    const half = Math.floor(maxButtons / 2);
    let start = Math.max(1, currentPage - half);
    let end = Math.min(totalPages, start + maxButtons - 1);
    if (end - start + 1 < maxButtons) start = Math.max(1, end - maxButtons + 1);
    const result = [];
    if (start > 1) { result.push(1); if (start > 2) result.push("..."); }
    for (let i = start; i <= end; i++) result.push(i);
    if (end < totalPages) { if (end < totalPages - 1) result.push("..."); result.push(totalPages); }
    return result;
  }, [totalPages, currentPage, maxButtons]);

  if (totalPages <= 1) return null;

  return (
    <nav aria-label="التنقل بين الصفحات" className={cn("flex items-center gap-1", className)}>
      <Button
        variant="ghost"
        size="sm"
        onClick={() => onPageChange?.(currentPage - 1)}
        disabled={currentPage === 1}
        ariaLabel="السابق"
      >
        <ChevronRight className="size-4" />
      </Button>
      {pages.map((page, i) =>
        page === "..." ? (
          <span key={`ellipsis-${i}`} className="px-2 text-muted-foreground">...</span>
        ) : (
          <Button
            key={page}
            variant={page === currentPage ? "primary" : "ghost"}
            size="sm"
            onClick={() => onPageChange?.(page)}
            aria-label={`صفحة ${page}`}
            aria-current={page === currentPage ? "page" : undefined}
            className="min-w-[36px] h-9"
          >
            {page}
          </Button>
        )
      )}
      <Button
        variant="ghost"
        size="sm"
        onClick={() => onPageChange?.(currentPage + 1)}
        disabled={currentPage === totalPages}
        ariaLabel="التالي"
      >
        <ChevronLeft className="size-4" />
      </Button>
    </nav>
  );
};