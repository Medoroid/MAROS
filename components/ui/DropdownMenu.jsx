"use client";

import { forwardRef, useState, useRef, useEffect, useId } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "./Button";

const DropdownMenuContext = React.createContext(null);

function useDropdownMenu() {
  const context = React.useContext(DropdownMenuContext);
  if (!context) throw new Error("DropdownMenu components must be used within DropdownMenu");
  return context;
}

export const DropdownMenu = ({ children, modal = false, ...props }) => {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef(null);
  const contentRef = useRef(null);
  const menuId = useId();
  const previousActiveElement = useRef(null);

  const openMenu = () => {
    previousActiveElement.current = document.activeElement;
    setOpen(true);
  };

  const closeMenu = () => {
    setOpen(false);
    previousActiveElement.current?.focus?.();
  };

  const toggleMenu = () => {
    if (open) closeMenu();
    else openMenu();
  };

  const handleKeyDown = (e) => {
    if (!open) {
      if (e.key === "ArrowDown" || e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openMenu();
      }
      return;
    }
    const items = contentRef.current?.querySelectorAll('[role="menuitem"]:not([disabled])');
    if (!items?.length) return;
    const currentIndex = Array.from(items).findIndex((item) => item === document.activeElement);
    let nextIndex = currentIndex;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      nextIndex = (currentIndex + 1) % items.length;
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      nextIndex = (currentIndex - 1 + items.length) % items.length;
    } else if (e.key === "Home") {
      e.preventDefault();
      nextIndex = 0;
    } else if (e.key === "End") {
      e.preventDefault();
      nextIndex = items.length - 1;
    } else if (e.key === "Escape" || e.key === "Tab") {
      e.preventDefault();
      closeMenu();
      return;
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      items[currentIndex]?.click?.();
      closeMenu();
      return;
    } else {
      return;
    }
    items[nextIndex]?.focus?.();
  };

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (triggerRef.current && !triggerRef.current.contains(e.target)) {
        if (contentRef.current && !contentRef.current.contains(e.target)) {
          closeMenu();
        }
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [open]);

  useEffect(() => {
    if (open) {
      document.body.style.overflow = modal ? "hidden" : "";
      const focusTimer = setTimeout(() => {
        contentRef.current?.querySelector('[role="menuitem"]')?.focus?.();
      }, 0);
      return () => {
        document.body.style.overflow = "";
        clearTimeout(focusTimer);
      };
    }
  }, [open, modal]);

  const contextValue = {
    open,
    close: closeMenu,
    triggerId: `${menuId}-trigger`,
    menuId,
  };

  return (
    <DropdownMenuContext.Provider value={contextValue}>
      <div className="relative inline-block" {...props}>
        {React.Children.map(children, (child) =>
          React.isValidElement(child) ? React.cloneElement(child, { ref: triggerRef }) : child
        )}
        {open && createPortal(
          <div
            ref={contentRef}
            role="menu"
            id={menuId}
            aria-labelledby={contextValue.triggerId}
            className={cn(
              "fixed z-50 min-w-[180px] max-w-[320px] rounded-md border bg-card py-1 shadow-lg",
              "animate-in fade-in-150 slide-in-from-top-2",
              modal && "inset-0 bg-navy/40 flex items-center justify-center"
            )}
            tabIndex={-1}
            onKeyDown={handleKeyDown}
          >
            {!modal && (
              <div className="absolute -top-2 start-1/2 -translate-x-1/2 size-4 rotate-45 border-t border-start bg-card" aria-hidden="true" />
            )}
            <div className={cn("max-h-96 overflow-y-auto", modal && "w-full max-w-md")}>
              {React.Children.map(children, (child) =>
                React.isValidElement(child) && child.type !== DropdownMenuTrigger
                  ? React.cloneElement(child)
                  : null
              )}
            </div>
          </div>,
          document.body
        )}
      </div>
    </DropdownMenuContext.Provider>
  );
};

DropdownMenu.displayName = "DropdownMenu";

export const DropdownMenuTrigger = forwardRef(({ children, className, ...props }, ref) => {
  const { open, close, triggerId } = useDropdownMenu();

  return (
    <Button
      ref={ref}
      id={triggerId}
      variant="ghost"
      onClick={() => open ? close() : (open = true)}
      aria-haspopup="menu"
      aria-expanded={open}
      className={cn("gap-1.5", className)}
      {...props}
    >
      {children}
    </Button>
  );
});

DropdownMenuTrigger.displayName = "DropdownMenuTrigger";

export const DropdownMenuContent = forwardRef(({ children, className, side = "bottom", align = "start", ...props }, ref) => {
  const { open, close, menuId } = useDropdownMenu();
  const contentRef = useRef(null);

  if (!open) return null;

  const portalContent = (
    <div
      ref={contentRef}
      role="menu"
      id={menuId}
      className={cn(
        "fixed z-50 min-w-[180px] max-w-[320px] rounded-md border bg-card py-1 shadow-lg",
        "animate-in fade-in-150 slide-in-from-top-2",
        className
      )}
      tabIndex={-1}
      {...props}
    >
      <div className="max-h-96 overflow-y-auto">
        {children}
      </div>
    </div>
  );

  return createPortal(portalContent, document.body);
});

DropdownMenuContent.displayName = "DropdownMenuContent";

export const DropdownMenuItem = forwardRef(
  ({ className, disabled, shortcut, icon, children, onClick, destructive, ...props }, ref) => {
    const { close } = useDropdownMenu();

    const handleClick = (e) => {
      if (!disabled) {
        onClick?.(e);
        close();
      }
    };

    return (
      <button
        ref={ref}
        role="menuitem"
        tabIndex={-1}
        disabled={disabled}
        onClick={handleClick}
        className={cn(
          "relative flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-none transition-colors",
          "focus:bg-accent focus:text-accent-foreground",
          "disabled:pointer-events-none disabled:opacity-50",
          destructive && "text-destructive focus:bg-destructive/10 focus:text-destructive",
          className
        )}
        {...props}
      >
        {icon && <span className="size-4 flex-shrink-0" aria-hidden="true">{icon}</span>}
        <span className="flex-1 text-start truncate">{children}</span>
        {shortcut && <span className="ml-auto text-xs text-muted-foreground">{shortcut}</span>}
      </button>
    );
  }
);

DropdownMenuItem.displayName = "DropdownMenuItem";

export const DropdownMenuCheckboxItem = forwardRef(
  ({ className, checked, disabled, children, onClick, ...props }, ref) => {
    const { close } = useDropdownMenu();

    const handleClick = (e) => {
      if (!disabled) {
        onClick?.(e);
        close();
      }
    };

    return (
      <button
        ref={ref}
        role="menuitemcheckbox"
        aria-checked={checked}
        tabIndex={-1}
        disabled={disabled}
        onClick={handleClick}
        className={cn(
          "relative flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-none transition-colors",
          "focus:bg-accent focus:text-accent-foreground",
          "disabled:pointer-events-none disabled:opacity-50",
          className
        )}
        {...props}
      >
        <span className="flex h-4 w-4 items-center justify-center flex-shrink-0">
          {checked && <Check className="size-3 text-navy" />}
        </span>
        <span className="flex-1 text-start truncate">{children}</span>
      </button>
    );
  }
);

DropdownMenuCheckboxItem.displayName = "DropdownMenuCheckboxItem";

export const DropdownMenuRadioItem = forwardRef(
  ({ className, checked, disabled, children, onClick, ...props }, ref) => {
    const { close } = useDropdownMenu();

    const handleClick = (e) => {
      if (!disabled) {
        onClick?.(e);
        close();
      }
    };

    return (
      <button
        ref={ref}
        role="menuitemradio"
        aria-checked={checked}
        tabIndex={-1}
        disabled={disabled}
        onClick={handleClick}
        className={cn(
          "relative flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-none transition-colors",
          "focus:bg-accent focus:text-accent-foreground",
          "disabled:pointer-events-none disabled:opacity-50",
          className
        )}
        {...props}
      >
        <span className="flex h-4 w-4 items-center justify-center flex-shrink-0">
          {checked && <span className="size-2 rounded-full bg-navy" />}
        </span>
        <span className="flex-1 text-start truncate">{children}</span>
      </button>
    );
  }
);

DropdownMenuRadioItem.displayName = "DropdownMenuRadioItem";

export const DropdownMenuSeparator = forwardRef(({ className, ...props }, ref) => {
  return (
    <div
      ref={ref}
      role="separator"
      className={cn("-mx-1 my-1 h-px bg-border", className)}
      {...props}
    />
  );
});

DropdownMenuSeparator.displayName = "DropdownMenuSeparator";

export const DropdownMenuLabel = forwardRef(({ className, inset, children, ...props }, ref) => {
  return (
    <div
      ref={ref}
      className={cn("px-2 py-1.5 text-sm font-semibold text-muted-foreground", inset && "pl-8", className)}
      {...props}
    >
      {children}
    </div>
  );
});

DropdownMenuLabel.displayName = "DropdownMenuLabel";

export const DropdownMenuGroup = ({ children, className, ...props }) => {
  return (
    <div className={cn("py-1", className)} {...props}>
      {children}
    </div>
  );
};

DropdownMenuGroup.displayName = "DropdownMenuGroup";

export const DropdownMenuSub = ({ children, ...props }) => {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef(null);
  const contentRef = useRef(null);
  const subMenuId = useId();
  const parentMenu = useDropdownMenu();

  const handleKeyDown = (e) => {
    if (!open) {
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        setOpen(true);
      }
      return;
    }
    if (e.key === "ArrowRight" || e.key === "Escape") {
      e.preventDefault();
      setOpen(false);
      triggerRef.current?.focus?.();
    }
  };

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (open && contentRef.current && !contentRef.current.contains(e.target)) {
        if (triggerRef.current && !triggerRef.current.contains(e.target)) {
          setOpen(false);
        }
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [open]);

  return (
    <div className="relative" {...props}>
      <button
        ref={triggerRef}
        role="menuitem"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={subMenuId}
        tabIndex={-1}
        onClick={() => setOpen(!open)}
        onKeyDown={handleKeyDown}
        className="relative flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-none transition-colors focus:bg-accent focus:text-accent-foreground"
      >
        <span className="flex-1 text-start truncate">{children}</span>
        <ChevronRight className={cn("size-4 flex-shrink-0 transition-transform", open && "rotate-90")} aria-hidden="true" />
      </button>
      {open && createPortal(
        <div
          ref={contentRef}
          role="menu"
          id={subMenuId}
          className="fixed z-50 min-w-[180px] max-w-[320px] rounded-md border bg-card py-1 shadow-lg animate-in fade-in-150 slide-in-from-top-2"
        >
          <div className="max-h-96 overflow-y-auto">
            {React.Children.map(children, (child) =>
              React.isValidElement(child) ? React.cloneElement(child) : null
            )}
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};

DropdownMenuSub.displayName = "DropdownMenuSub";

import React from "react";