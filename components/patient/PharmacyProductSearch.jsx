"use client";

import { useState, useCallback } from "react";
import { Search, X, RefreshCw } from "lucide-react";
import { Input } from "@/components/ui";
import { Button } from "@/components/ui";
import { cn } from "@/lib/utils";

/**
 * Pharmacy Product Search
 * Search bar for searching medicines within a specific pharmacy.
 */
export function PharmacyProductSearch({
  query,
  onQueryChange,
  onClear,
  onSearch,
  loading,
  placeholder = "ابحث عن دواء داخل هذه الصيدلية...",
}) {
  const handleSubmit = useCallback(
    (e) => {
      e.preventDefault();
      onSearch?.(query);
    },
    [query, onSearch]
  );

  return (
    <form onSubmit={handleSubmit} className="relative">
      <div className="flex items-center gap-2">
        <Input
          placeholder={placeholder}
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          leftIcon={<Search className="size-4" />}
          rightIcon={
            query ? (
              <button
                type="button"
                onClick={() => {
                  onClear?.();
                  onSearch?.("");
                }}
                className="text-muted-foreground hover:text-destructive"
                aria-label="مسح البحث"
              >
                <X className="size-4" />
              </button>
            ) : (
              <Button
                type="submit"
                variant="outline"
                size="sm"
                disabled={loading}
                className="gap-1"
              >
                {loading ? <RefreshCw className="size-3 animate-spin" /> : <Search className="size-3" />}
                بحث
              </Button>
            )
          }
          disabled={loading}
        />
      </div>
    </form>
  );
}
