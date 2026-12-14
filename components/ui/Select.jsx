"use client";

import { forwardRef, useId, useRef, useState, useEffect, useCallback, useMemo } from "react";
import { ChevronDown, ChevronUp, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Input } from "./Input";

export const Select = forwardRef(
  (
    {
      label,
      error,
      hint,
      placeholder = "اختر...",
      options = [],
      value,
      onChange,
      disabled,
      required,
      searchable = false,
      clearable = false,
      className,
      id: providedId,
      fullWidth = true,
      optionRenderer,
      groupBy,
      emptyMessage = "لا توجد نتائج",
      ...props
    },
    ref
  ) => {
    const generatedId = useId();
    const id = providedId || generatedId;
    const triggerId = `${id}-trigger`;
    const listId = `${id}-list`;
    const errorId = `${id}-error`;
    const hintId = `${id}-hint`;
    const describedBy = [error && errorId, hint && hintId].filter(Boolean).join(" ") || undefined;

    const [open, setOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState("");
    const triggerRef = useRef(null);
    const listRef = useRef(null);
    const searchRef = useRef(null);

    const selectedOption = options.find((opt) => opt.value === value);
    const displayValue = selectedOption?.label || (value ? String(value) : "");

    const filteredOptions = useMemo(() => {
      let opts = options;
      if (groupBy) {
        opts = opts.filter((o) => !o.group);
      }
      if (searchable && searchQuery) {
        const query = searchQuery.toLowerCase();
        opts = opts.filter((o) =>
          o.label.toLowerCase().includes(query) ||
          (o.value && String(o.value).toLowerCase().includes(query))
        );
      }
      return opts;
    }, [options, searchQuery, searchable, groupBy]);

    const groupedOptions = useMemo(() => {
      if (!groupBy) return null;
      const groups = {};
      options.forEach((opt) => {
        const group = opt.group || "أخرى";
        if (!groups[group]) groups[group] = [];
        groups[group].push(opt);
      });
      return groups;
    }, [options, groupBy]);

    const handleKeyDown = useCallback(
      (e) => {
        if (!open) {
          if (e.key === "ArrowDown" || e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            setOpen(true);
          }
          return;
        }
        const options2 = searchable ? filteredOptions : options;
        const focusableOptions = options2.filter((o) => !o.disabled && !o.group);
        const currentIndex = focusableOptions.findIndex((o) => o.value === value);
        let nextIndex = currentIndex;

        if (e.key === "ArrowDown") {
          e.preventDefault();
          nextIndex = (currentIndex + 1) % focusableOptions.length;
        } else if (e.key === "ArrowUp") {
          e.preventDefault();
          nextIndex = (currentIndex - 1 + focusableOptions.length) % focusableOptions.length;
        } else if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          if (currentIndex >= 0) {
            onChange?.(focusableOptions[currentIndex].value);
            setOpen(false);
          }
        } else if (e.key === "Escape") {
          e.preventDefault();
          setOpen(false);
        } else if (e.key === "Home") {
          e.preventDefault();
          nextIndex = 0;
        } else if (e.key === "End") {
          e.preventDefault();
          nextIndex = focusableOptions.length - 1;
        } else if (searchable && e.key.length === 1) {
          return;
        } else {
          return;
        }
        if (nextIndex >= 0 && focusableOptions[nextIndex]) {
          onChange?.(focusableOptions[nextIndex].value);
        }
      },
      [open, value, options, filteredOptions, searchable, onChange]
    );

    useEffect(() => {
      if (open && searchable && searchRef.current) {
        searchRef.current.focus();
      }
    }, [open, searchable]);

    useEffect(() => {
      const handleClickOutside = (e) => {
        if (triggerRef.current && !triggerRef.current.contains(e.target)) {
          if (listRef.current && !listRef.current.contains(e.target)) {
            setOpen(false);
          }
        }
      };
      document.addEventListener("mousedown", handleClickOutside);
      return () => document.removeEventListener("mousedown", handleClickOutside);
    }, [open]);

    const handleSelect = (optionValue) => {
      onChange?.(optionValue);
      setOpen(false);
      setSearchQuery("");
    };

    const handleClear = (e) => {
      e.stopPropagation();
      onChange?.("");
      setOpen(false);
    };

    const triggerClasses = cn(
      "flex h-11 w-full items-center gap-3 rounded-md border bg-background px-3 text-sm outline-none transition-colors",
      "placeholder:text-muted-foreground",
      "focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/10",
      "disabled:cursor-not-allowed disabled:opacity-50 disabled:bg-muted",
      error && "border-destructive focus:border-destructive focus:ring-destructive/10",
      open && "border-brand-blue",
      className
    );

    const dropdownContent = (
      <div
        ref={listRef}
        id={listId}
        role="listbox"
        aria-label={label}
        className={cn(
          "absolute z-50 w-full max-h-96 mt-1.5 rounded-md border bg-card shadow-lg overflow-hidden",
          "animate-in fade-in-150 slide-in-from-top-2",
          "rtl"
        )}
      >
        {searchable && (
          <div className="p-2 border-b border-border sticky top-0 bg-card">
            <Input
              ref={searchRef}
              placeholder="بحث..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              leftIcon={<Search className="size-4" />}
              className="max-w-full"
            />
          </div>
        )}
        <div className="max-h-[300px] overflow-y-auto">
          {groupedOptions ? (
            Object.entries(groupedOptions).map(([groupName, groupOptions]) => (
              <div key={groupName}>
                <div className="px-3 py-1.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider bg-muted/50 border-b border-border">
                  {groupName}
                </div>
                {groupOptions.map((option) => (
                  <OptionItem
                    key={option.value}
                    option={option}
                    selected={option.value === value}
                    onSelect={handleSelect}
                    renderer={optionRenderer}
                  />
                ))}
              </div>
            ))
          ) : (
            filteredOptions.length === 0 ? (
              <div className="px-3 py-4 text-center text-sm text-muted-foreground">{emptyMessage}</div>
            ) : (
              filteredOptions.map((option) => (
                <OptionItem
                  key={option.value}
                  option={option}
                  selected={option.value === value}
                  onSelect={handleSelect}
                  renderer={optionRenderer}
                />
              ))
            )
          )}
        </div>
      </div>
    );

    return (
      <div className={cn("w-full", fullWidth && "max-w-full", className)}>
        {label && (
          <label
            htmlFor={triggerId}
            className="block mb-1.5 text-sm font-semibold text-navy"
          >
            {label}
            {required && <span className="text-destructive ml-1" aria-hidden="true">*</span>}
          </label>
        )}
        <div className="relative">
          <button
            ref={triggerRef}
            id={triggerId}
            type="button"
            role="combobox"
            onClick={() => !disabled && setOpen((v) => !v)}
            disabled={disabled}
            className={triggerClasses}
            aria-haspopup="listbox"
            aria-controls={listId}
            aria-expanded={open}
            aria-describedby={describedBy}
            aria-invalid={error ? "true" : "false"}
            aria-required={required}
            tabIndex={disabled ? -1 : 0}
            onKeyDown={handleKeyDown}
          >
            <span className={cn("flex-1 text-start truncate", value ? "text-navy" : "text-muted-foreground")}>
              {displayValue || placeholder}
            </span>
            {clearable && value && (
              <button
                type="button"
                onClick={handleClear}
                className="flex-shrink-0 text-muted-foreground hover:text-navy p-0.5 rounded"
                aria-label="مسح التحديد"
                tabIndex={-1}
              >
                <X className="size-4" />
              </button>
            )}
            <ChevronDown
              className={cn(
                "flex-shrink-0 size-4 text-muted-foreground transition-transform duration-150",
                open && "rotate-180"
              )}
              aria-hidden="true"
            />
          </button>
          {open && dropdownContent}
        </div>
        {error && (
          <p id={errorId} className="mt-1.5 text-sm text-destructive flex items-center gap-1" role="alert">
            <svg className="size-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            {error}
          </p>
        )}
        {hint && !error && (
          <p id={hintId} className="mt-1.5 text-sm text-muted-foreground">
            {hint}
          </p>
        )}
      </div>
    );
  }
);

Select.displayName = "Select";

function OptionItem({ option, selected, onSelect, renderer }) {
  if (option.group) return null;
  if (option.divider) return <hr className="my-1 border-border" aria-hidden="true" />;
  if (option.disabled) {
    return (
      <div className="px-3 py-2 text-sm text-muted-foreground opacity-50 cursor-not-allowed">
        {option.label}
      </div>
    );
  }
  const content = renderer ? renderer(option) : option.label;
  return (
    <button
      type="button"
      role="option"
      aria-selected={selected}
      onClick={() => onSelect(option.value)}
      className={cn(
        "w-full px-3 py-2 text-sm text-start transition-colors",
        "hover:bg-accent hover:text-accent-foreground",
        selected && "bg-accent text-accent-foreground font-semibold",
        "focus:bg-accent focus:text-accent-foreground focus:outline-none"
      )}
      tabIndex={-1}
    >
      {content}
    </button>
  );
}

export const MultiSelect = forwardRef(
  (
    {
      label,
      error,
      hint,
      placeholder = "اختر...",
      options = [],
      value = [],
      onChange,
      disabled,
      required,
      searchable = false,
      maxTags = 3,
      className,
      id: providedId,
      fullWidth = true,
      ...props
    },
    ref
  ) => {
    const generatedId = useId();
    const id = providedId || generatedId;
    const listId = `${id}-list`;
    const [open, setOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState("");
    const triggerRef = useRef(null);
    const listRef = useRef(null);

    const selectedOptions = options.filter((opt) => value.includes(opt.value));

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setOpen(false);
      }
    };

    useEffect(() => {
      const handleClickOutside = (e) => {
        if (triggerRef.current && !triggerRef.current.contains(e.target)) {
          if (listRef.current && !listRef.current.contains(e.target)) {
            setOpen(false);
          }
        }
      };
      document.addEventListener("mousedown", handleClickOutside);
      return () => document.removeEventListener("mousedown", handleClickOutside);
    }, [open]);

    const handleToggle = (optionValue) => {
      const newValue = value.includes(optionValue)
        ? value.filter((v) => v !== optionValue)
        : [...value, optionValue];
      onChange?.(newValue);
    };

    const handleRemove = (e, optionValue) => {
      e.stopPropagation();
      onChange?.(value.filter((v) => v !== optionValue));
    };

    return (
      <div className={cn("w-full", fullWidth && "max-w-full", className)}>
        {label && (
          <label className="block mb-1.5 text-sm font-semibold text-navy">
            {label}
            {required && <span className="text-destructive ml-1" aria-hidden="true">*</span>}
          </label>
        )}
        <div className="relative">
          <button
            ref={triggerRef}
            type="button"
            role="combobox"
            onClick={() => !disabled && setOpen((v) => !v)}
            disabled={disabled}
            className={cn(
              "flex min-h-11 w-full flex-wrap items-center gap-1.5 rounded-md border bg-background px-3 text-sm outline-none transition-colors",
              "placeholder:text-muted-foreground",
              "focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/10",
              "disabled:cursor-not-allowed disabled:opacity-50 disabled:bg-muted",
              error && "border-destructive focus:border-destructive focus:ring-destructive/10",
              open && "border-brand-blue"
            )}
            aria-haspopup="listbox"
            aria-controls={listId}
            aria-expanded={open}
            aria-invalid={error ? "true" : "false"}
            tabIndex={disabled ? -1 : 0}
          >
            <div className="flex flex-wrap items-center gap-1.5 flex-1 min-w-0">
              {selectedOptions.length > 0 ? (
                selectedOptions.map((opt, i) => (
                  i < maxTags ? (
                    <span
                      key={opt.value}
                      className="inline-flex items-center gap-1 rounded bg-accent px-2 py-0.5 text-xs font-medium text-accent-foreground"
                    >
                      {opt.label}
                      <button
                        type="button"
                        onClick={(e) => handleRemove(e, opt.value)}
                        className="text-accent-foreground/70 hover:text-accent-foreground p-0.5"
                        aria-label={`إزالة ${opt.label}`}
                        tabIndex={-1}
                      >
                        <X className="size-3" />
                      </button>
                    </span>
                  ) : (
                    <span key="more" className="inline-flex items-center rounded bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                      +{selectedOptions.length - maxTags} أكثر
                    </span>
                  )
                ))
              ) : (
                <span className="text-muted-foreground w-full">{placeholder}</span>
              )}
            </div>
            <ChevronDown
              className={cn(
                "flex-shrink-0 size-4 text-muted-foreground transition-transform duration-150",
                open && "rotate-180"
              )}
              aria-hidden="true"
            />
          </button>
          {open && (
            <div
              ref={listRef}
              id={listId}
              role="listbox"
              aria-label={label}
              className={cn(
                "absolute z-50 w-full max-h-96 mt-1.5 rounded-md border bg-card shadow-lg overflow-hidden",
                "animate-in fade-in-150 slide-in-from-top-2"
              )}
            >
              {searchable && (
                <div className="p-2 border-b border-border sticky top-0 bg-card">
                  <Input
                    placeholder="بحث..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    leftIcon={<Search className="size-4" />}
                    className="max-w-full"
                  />
                </div>
              )}
              <div className="max-h-[300px] overflow-y-auto">
                {options.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    role="option"
                    aria-selected={value.includes(option.value)}
                    onClick={() => handleToggle(option.value)}
                    disabled={option.disabled}
                    className={cn(
                      "w-full px-3 py-2 text-sm text-start transition-colors",
                      "hover:bg-accent hover:text-accent-foreground",
                      value.includes(option.value) && "bg-accent text-accent-foreground font-semibold",
                      option.disabled && "opacity-50 cursor-not-allowed"
                    )}
                    tabIndex={-1}
                  >
                    <span className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={value.includes(option.value)}
                        disabled={option.disabled}
                        className="rounded border-border text-brand-blue focus:ring-brand-blue"
                        aria-hidden="true"
                      />
                      {option.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
        {error && (
          <p className="mt-1.5 text-sm text-destructive" role="alert">{error}</p>
        )}
        {hint && !error && <p className="mt-1.5 text-sm text-muted-foreground">{hint}</p>}
      </div>
    );
  }
);

MultiSelect.displayName = "MultiSelect";