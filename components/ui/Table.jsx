"use client";

import { forwardRef, useMemo, useState, useCallback } from "react";
import { ChevronUp, ChevronDown, ChevronsUpDown, ChevronRight, ChevronLeft } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "./Button";
import { Badge } from "./Badge";
import { Input } from "./Input";

export const Table = forwardRef(({ className, children, ...props }, ref) => {
  return (
    <div className={cn("w-full overflow-x-auto", className)} {...props}>
      <table className="w-full caption-bottom text-sm" role="table">
        {children}
      </table>
    </div>
  );
});

Table.displayName = "Table";

export const TableHeader = forwardRef(({ className, children, ...props }, ref) => {
  return (
    <thead ref={ref} className={cn("[&_tr]:border-b", className)} {...props}>
      {children}
    </thead>
  );
});

TableHeader.displayName = "TableHeader";

export const TableBody = forwardRef(({ className, children, ...props }, ref) => {
  return (
    <tbody ref={ref} className={cn("[&_tr:last-child]:border-0", className)} {...props}>
      {children}
    </tbody>
  );
});

TableBody.displayName = "TableBody";

export const TableFooter = forwardRef(({ className, children, ...props }, ref) => {
  return (
    <tfoot ref={ref} className={cn("border-t bg-muted/50 font-semibold [&>tr]:last:border-b-0", className)} {...props}>
      {children}
    </tfoot>
  );
});

TableFooter.displayName = "TableFooter";

export const TableRow = forwardRef(({ className, selected, clickable, onClick, ...props }, ref) => {
  return (
    <tr
      ref={ref}
      className={cn(
        "border-b border-border transition-colors hover:bg-muted/50",
        "data-[state=selected]:bg-navy/5 data-[state=selected]:text-navy",
        selected && "bg-navy/5",
        clickable && "cursor-pointer",
        className
      )}
      data-state={selected ? "selected" : undefined}
      onClick={clickable ? onClick : undefined}
      {...props}
    />
  );
});

TableRow.displayName = "TableRow";

export const TableHead = forwardRef(({ className, width, align = "start", ...props }, ref) => {
  return (
    <th
      ref={ref}
      scope="col"
      className={cn(
        "h-11 px-3 text-start font-semibold text-navy bg-muted/50",
        "text-[11px] uppercase tracking-wider",
        align === "center" && "text-center",
        align === "end" && "text-end",
        width && `w-[${width}]`,
        className
      )}
      style={width ? { width } : undefined}
      {...props}
    />
  );
});

TableHead.displayName = "TableHead";

export const TableCell = forwardRef(({ className, align = "start", width, ...props }, ref) => {
  return (
    <td
      ref={ref}
      className={cn(
        "p-3 align-top",
        align === "center" && "text-center",
        align === "end" && "text-end",
        width && `w-[${width}]`,
        className
      )}
      style={width ? { width } : undefined}
      {...props}
    />
  );
});

TableCell.displayName = "TableCell";

export const TableCaption = forwardRef(({ className, children, ...props }, ref) => {
  return (
    <caption ref={ref} className={cn("mt-4 text-sm text-muted-foreground", className)} {...props}>
      {children}
    </caption>
  );
});

TableCaption.displayName = "TableCaption";

export const SortableHeader = ({
  children,
  sortKey,
  currentSort,
  currentOrder,
  onSort,
  className,
  align = "start",
  width,
}) => {
  const isActive = currentSort === sortKey;
  const icon = isActive
    ? (currentOrder === "asc" ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />)
    : <ChevronsUpDown className="size-4 text-muted-foreground" />;

  return (
    <TableHead
      className={cn("cursor-pointer select-none flex items-center gap-1.5", className)}
      align={align}
      width={width}
      onClick={() => onSort?.(sortKey)}
      aria-sort={isActive ? (currentOrder === "asc" ? "ascending" : "descending") : "none"}
    >
      <span>{children}</span>
      {icon}
    </TableHead>
  );
};

export const DataTable = ({
  columns,
  data,
  keyField = "id",
  sortable = true,
  filterable = true,
  selectable = false,
  selectedRows = [],
  onSelectionChange,
  onRowClick,
  pagination,
  pageSize = 10,
  pageSizes = [10, 20, 50, 100],
  loading,
  emptyMessage = "لا توجد بيانات للعرض",
  className,
  renderToolbar,
  rowClassName,
}) => {
  const [sortConfig, setSortConfig] = useState({ key: null, order: "asc" });
  const [currentPage, setCurrentPage] = useState(1);
  const [filters, setFilters] = useState({});
  const [localPageSize, setLocalPageSize] = useState(pageSize);

  const sortedData = useMemo(() => {
    if (!sortable || !sortConfig.key) return data;
    return [...data].sort((a, b) => {
      const aVal = a[sortConfig.key];
      const bVal = b[sortConfig.key];
      if (aVal === bVal) return 0;
      const order = sortConfig.order === "asc" ? 1 : -1;
      if (typeof aVal === "string" && typeof bVal === "string") {
        return aVal.localeCompare(bVal, "ar") * order;
      }
      return (aVal > bVal ? 1 : -1) * order;
    });
  }, [data, sortConfig, sortable]);

  const filteredData = useMemo(() => {
    if (!filterable) return sortedData;
    return sortedData.filter((row) =>
      Object.entries(filters).every(([key, value]) => {
        if (!value) return true;
        const rowValue = row[key];
        if (rowValue === undefined || rowValue === null) return false;
        return String(rowValue).toLowerCase().includes(String(value).toLowerCase());
      })
    );
  }, [sortedData, filters, filterable]);

  const paginatedData = useMemo(() => {
    if (!pagination) return filteredData;
    const start = (currentPage - 1) * localPageSize;
    return filteredData.slice(start, start + localPageSize);
  }, [filteredData, pagination, currentPage, localPageSize]);

  const totalPages = Math.ceil(filteredData.length / localPageSize) || 1;

  const handleSort = useCallback((key) => {
    setSortConfig((prev) => ({
      key,
      order: prev.key === key && prev.order === "asc" ? "desc" : "asc",
    }));
    setCurrentPage(1);
  }, []);

  const handleFilterChange = useCallback((key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setCurrentPage(1);
  }, []);

  const handlePageChange = useCallback((page) => {
    setCurrentPage(Math.max(1, Math.min(page, totalPages)));
  }, [totalPages]);

  const handlePageSizeChange = useCallback((size) => {
    setLocalPageSize(size);
    setCurrentPage(1);
  }, []);

  const handleSelectAll = useCallback(() => {
    if (selectedRows.length === paginatedData.length) {
      onSelectionChange?.([]);
    } else {
      onSelectionChange?.(paginatedData.map((row) => row[keyField]));
    }
  }, [selectedRows, paginatedData, keyField, onSelectionChange]);

  const handleSelectRow = useCallback((id) => {
    if (selectedRows.includes(id)) {
      onSelectionChange?.(selectedRows.filter((x) => x !== id));
    } else {
      onSelectionChange?.([...selectedRows, id]);
    }
  }, [selectedRows, onSelectionChange]);

  if (loading) {
    return (
      <div className={cn("space-y-3", className)}>
        {[...Array(5)].map((_, i) => (
          <div key={i} className="h-11 animate-pulse bg-muted rounded" />
        ))}
      </div>
    );
  }

  return (
    <div className={cn("space-y-4", className)}>
      {renderToolbar && renderToolbar()}

      {(filterable || (selectable && data.length)) && (
        <div className="flex flex-wrap gap-3 p-3 bg-muted/30 rounded-lg border border-border">
          {filterable &&
            columns
              .filter((c) => c.filterable !== false && c.filterKey)
              .map((col) => (
                <Input
                  key={col.filterKey}
                  placeholder={col.filterPlaceholder || `تصفية ${col.header}`}
                  value={filters[col.filterKey] || ""}
                  onChange={(e) => handleFilterChange(col.filterKey, e.target.value)}
                  className="max-w-[200px] flex-1"
                  leftIcon={col.filterIcon}
                />
              ))}
          {selectable && data.length > 0 && (
            <div className="ms-auto flex items-center gap-2 text-sm text-muted-foreground">
              <span>{selectedRows.length} مختار</span>
              {selectedRows.length > 0 && (
                <Button variant="ghost" size="sm" onClick={() => onSelectionChange?.([])}>
                  إلغاء التحديد
                </Button>
              )}
            </div>
          )}
        </div>
      )}

      <Table className="border border-border rounded-lg overflow-hidden">
        <TableHeader>
          <TableRow>
            {selectable && (
              <TableHead width="44px" align="center">
                <input
                  type="checkbox"
                  checked={selectedRows.length === paginatedData.length && paginatedData.length > 0}
                  indeterminate={selectedRows.length > 0 && selectedRows.length < paginatedData.length}
                  onChange={handleSelectAll}
                  className="rounded border-border text-brand-blue focus:ring-brand-blue"
                  aria-label="تحديد الكل"
                />
              </TableHead>
            )}
            {columns.map((col) => (
              sortable && col.sortable !== false ? (
                <SortableHeader
                  key={col.key}
                  sortKey={col.key}
                  currentSort={sortConfig.key}
                  currentOrder={sortConfig.order}
                  onSort={handleSort}
                  align={col.align}
                  width={col.width}
                  className={col.headerClass}
                >
                  {col.header}
                </SortableHeader>
              ) : (
                <TableHead key={col.key} align={col.align} width={col.width} className={col.headerClass}>
                  {col.header}
                </TableHead>
              )
            ))}
            {columns.some((c) => c.actions) && (
              <TableHead width="80px" align="center">
                إجراءات
              </TableHead>
            )}
          </TableRow>
        </TableHeader>
        <TableBody>
          {paginatedData.length === 0 ? (
            <TableRow>
              <TableCell
                colSpan={columns.length + (selectable ? 1 : 0) + (columns.some((c) => c.actions) ? 1 : 0)}
                className="py-10 text-center"
              >
                <div className="flex flex-col items-center gap-2 text-muted-foreground">
                  <svg className="size-12 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  <p>{emptyMessage}</p>
                </div>
              </TableCell>
            </TableRow>
          ) : (
            paginatedData.map((row, rowIndex) => (
              <TableRow
                key={row[keyField] || rowIndex}
                selected={selectedRows.includes(row[keyField])}
                clickable={!!onRowClick}
                onClick={() => onRowClick?.(row)}
                className={rowClassName?.(row)}
              >
                {selectable && (
                  <TableCell align="center" className="px-2">
                    <input
                      type="checkbox"
                      checked={selectedRows.includes(row[keyField])}
                      onChange={() => handleSelectRow(row[keyField])}
                      className="rounded border-border text-brand-blue focus:ring-brand-blue"
                      aria-label={`تحديد ${row[keyField]}`}
                    />
                  </TableCell>
                )}
                {columns.map((col) => (
                  <TableCell key={col.key} align={col.align} className={col.cellClass}>
                    {col.render ? col.render(row[col.key], row, rowIndex) : row[col.key]}
                  </TableCell>
                ))}
                {columns.some((c) => c.actions) && (
                  <TableCell align="center" className="px-2">
                    <div className="flex items-center justify-center gap-1">
                      {columns.find((c) => c.actions)?.actions?.map((action, i) => (
                        <Button
                          key={i}
                          variant="ghost"
                          size="icon"
                          onClick={(e) => { e.stopPropagation(); action.onClick(row); }}
                          disabled={action.disabled?.(row)}
                          className={action.variant ? `text-${action.variant}` : undefined}
                          aria-label={action.label}
                        >
                          {action.icon}
                        </Button>
                      ))}
                    </div>
                  </TableCell>
                )}
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>

      {pagination && totalPages > 1 && (
        <div className="flex items-center justify-between gap-4 px-2 py-2">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <span>إظهار</span>
            <select
              value={localPageSize}
              onChange={(e) => handlePageSizeChange(Number(e.target.value))}
              className="h-9 w-auto rounded-md border border-border bg-background px-2 text-sm outline-none focus:border-brand-blue"
              aria-label="حجم الصفحة"
            >
              {pageSizes.map((size) => (
                <option key={size} value={size}>{size} صف</option>
              ))}
            </select>
            <span>من {filteredData.length} نتيجة</span>
          </div>
          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="sm"
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={currentPage === 1}
              aria-label="السابق"
            >
              <ChevronRight className="size-4" />
            </Button>
            <span className="w-20 text-center text-sm font-medium text-navy">
              صفحة {currentPage} من {totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => handlePageChange(currentPage + 1)}
              disabled={currentPage === totalPages}
              ariaLabel="التالي"
            >
              <ChevronLeft className="size-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};

export const Column = ({
  key,
  header,
  align = "start",
  width,
  render,
  sortable = true,
  filterable = true,
  filterKey,
  filterPlaceholder,
  filterIcon,
  headerClass,
  cellClass,
  actions,
}) => null;

Column.displayName = "Column";