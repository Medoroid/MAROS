"use client";

import {
  Children,
  cloneElement,
  createContext,
  forwardRef,
  isValidElement,
  useCallback,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { Check, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "./Button";

const DropdownMenuContext = createContext(null);

function useDropdownMenu() {
  const context = useContext(DropdownMenuContext);
  if (!context) throw new Error("DropdownMenu components must be used within DropdownMenu");
  return context;
}

export const DropdownMenu = ({ children, modal = false, className, ...props }) => {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const triggerRef = useRef(null);
  const contentRef = useRef(null);
  const menuId = useId();
  const previousActiveElement = useRef(null);

  const openMenu = useCallback(() => {
    if (typeof document !== "undefined") {
      previousActiveElement.current = document.activeElement;
    }
    setOpen(true);
  }, []);

  const closeMenu = useCallback(() => {
    setOpen(false);
    const target = triggerRef.current || previousActiveElement.current;
    target?.focus?.();
  }, []);

  const toggleMenu = useCallback(() => {
    if (open) closeMenu();
    else openMenu();
  }, [open, closeMenu, openMenu]);

  const handleContentKeyDown = useCallback(
    (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        closeMenu();
        return;
      }
      if (e.key === "Tab") {
        closeMenu();
        return;
      }
      const items = Array.from(
        contentRef.current?.querySelectorAll(
          '[role="menuitem"]:not([disabled]):not([aria-disabled="true"])'
        ) || []
      );
      if (!items.length) return;
      const currentIndex = items.findIndex((item) => item === document.activeElement);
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
      } else {
        return;
      }
      items[nextIndex]?.focus?.();
    },
    [closeMenu]
  );

  useEffect(() => {
    if (!open) return undefined;
    const handleClickOutside = (event) => {
      const target = event.target;
      if (rootRef.current?.contains(target)) return;
      if (contentRef.current?.contains(target)) return;
      setOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("touchstart", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);
    };
  }, [open]);

  useEffect(() => {
    if (!open || !modal) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open, modal]);

  const contextValue = {
    open,
    setOpen,
    openMenu,
    closeMenu,
    toggleMenu,
    modal,
    triggerId: `${menuId}-trigger`,
    menuId,
    triggerRef,
    contentRef,
    handleContentKeyDown,
  };

  return (
    <DropdownMenuContext.Provider value={contextValue}>
      <div ref={rootRef} className={cn("relative inline-block", className)} {...props}>
        {children}
      </div>
    </DropdownMenuContext.Provider>
  );
};

DropdownMenu.displayName = "DropdownMenu";

export const DropdownMenuTrigger = forwardRef(
  ({ asChild = false, children, className, onClick, onKeyDown, ...props }, ref) => {
    const { open, toggleMenu, closeMenu, openMenu, triggerId, menuId, triggerRef } =
      useDropdownMenu();

    const handleClick = (event) => {
      onClick?.(event);
      if (!event.defaultPrevented) toggleMenu();
    };

    const handleKeyDown = (event) => {
      onKeyDown?.(event);
      if (event.defaultPrevented) return;
      if (event.key === "ArrowDown") {
        event.preventDefault();
        if (!open) openMenu();
      } else if (event.key === "Escape" && open) {
        event.preventDefault();
        closeMenu();
      }
    };

    if (asChild) {
      const child = Children.only(children);
      if (!isValidElement(child)) return null;
      const childProps = child.props || {};
      const childOnClick = childProps.onClick;
      const childOnKeyDown = childProps.onKeyDown;

      // eslint-disable-next-line react-hooks/refs -- Slot pattern: the ref prop is a callback ref invoked on commit, never read during render.
      return cloneElement(child, {
        ...props,
        ...childProps,
        id: childProps.id || triggerId,
        "aria-haspopup": childProps["aria-haspopup"] || "menu",
        "aria-expanded": open,
        "aria-controls": open ? menuId : childProps["aria-controls"],
        className: cn(className, childProps.className),
        ref: (node) => {
          if (typeof ref === "function") ref(node);
          else if (ref) ref.current = node;
          triggerRef.current = node;
          const childRef = childProps.ref;
          if (typeof childRef === "function") childRef(node);
          else if (childRef) childRef.current = node;
        },
        onClick: (event) => {
          childOnClick?.(event);
          handleClick(event);
        },
        onKeyDown: (event) => {
          childOnKeyDown?.(event);
          handleKeyDown(event);
        },
      });
    }

    return (
      <Button
        ref={(node) => {
          if (typeof ref === "function") ref(node);
          else if (ref) ref.current = node;
          triggerRef.current = node;
        }}
        id={triggerId}
        variant="ghost"
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={handleClick}
        onKeyDown={handleKeyDown}
        className={cn("gap-1.5", className)}
        {...props}
      >
        {children}
      </Button>
    );
  }
);

DropdownMenuTrigger.displayName = "DropdownMenuTrigger";

export const DropdownMenuContent = forwardRef(
  ({ children, className, side = "bottom", align = "start", style, onKeyDown, ...props }, ref) => {
    const { open, menuId, triggerId, triggerRef, contentRef, handleContentKeyDown, modal } =
      useDropdownMenu();
    const localRef = useRef(null);

    const setContentRef = useCallback(
      (node) => {
        localRef.current = node;
        contentRef.current = node;
        if (typeof ref === "function") ref(node);
        else if (ref) ref.current = node;
      },
      [ref, contentRef]
    );

    useEffect(() => {
      if (!open) return undefined;
      const node = localRef.current;
      const trigger = triggerRef.current;
      if (!node || !trigger) return undefined;
      const updatePosition = () => {
        const rect = trigger.getBoundingClientRect();
        const gap = 8;
        node.style.top = "";
        node.style.bottom = "";
        node.style.left = "";
        node.style.right = "";
        if (modal) return;
        if (side === "top") node.style.bottom = `${Math.max(8, window.innerHeight - rect.top + gap)}px`;
        else node.style.top = `${rect.bottom + gap}px`;
        if (align === "end") node.style.right = `${Math.max(8, window.innerWidth - rect.right)}px`;
        else node.style.left = `${Math.max(8, rect.left)}px`;
      };
      updatePosition();
      node.style.visibility = "visible";
      window.addEventListener("resize", updatePosition);
      window.addEventListener("scroll", updatePosition, true);
      return () => {
        window.removeEventListener("resize", updatePosition);
        window.removeEventListener("scroll", updatePosition, true);
      };
    }, [open, side, align, triggerRef, modal]);

    useEffect(() => {
      if (!open) return undefined;
      const timer = setTimeout(() => {
        const node = localRef.current;
        if (!node || node.contains(document.activeElement)) return;
        node.querySelector('[role="menuitem"]:not([disabled]):not([aria-disabled="true"])')?.focus?.();
      }, 0);
      return () => clearTimeout(timer);
    }, [open]);

    if (!open || typeof document === "undefined") return null;

    const portalContent = (
      <div
        {...props}
        ref={setContentRef}
        role="menu"
        id={menuId}
        aria-labelledby={triggerId}
        tabIndex={-1}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          if (!event.defaultPrevented) handleContentKeyDown(event);
        }}
        className={cn(
          "fixed z-50 min-w-[180px] max-w-[320px] rounded-md border bg-card py-1 shadow-lg",
          "animate-in fade-in-150 slide-in-from-top-2",
          modal && "inset-0 bg-navy/40",
          className
        )}
        style={{ visibility: modal ? undefined : "hidden", ...style }}
      >
        <div className={cn("max-h-96 overflow-y-auto", modal && "w-full max-w-md")}>{children}</div>
      </div>
    );

    return createPortal(portalContent, document.body);
  }
);

DropdownMenuContent.displayName = "DropdownMenuContent";

export const DropdownMenuItem = forwardRef(
  ({ className, disabled, shortcut, icon, children, onClick, destructive, ...props }, ref) => {
    const { closeMenu } = useDropdownMenu();

    const handleClick = (e) => {
      if (disabled) return;
      onClick?.(e);
      if (!e.defaultPrevented) closeMenu();
    };

    return (
      <button
        ref={ref}
        type="button"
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
        <div className="flex-1 text-start truncate">{children}</div>
        {shortcut && <span className="ml-auto text-xs text-muted-foreground">{shortcut}</span>}
      </button>
    );
  }
);

DropdownMenuItem.displayName = "DropdownMenuItem";

export const DropdownMenuCheckboxItem = forwardRef(
  ({ className, checked, disabled, children, onClick, ...props }, ref) => {
    const { closeMenu } = useDropdownMenu();

    const handleClick = (e) => {
      if (disabled) return;
      onClick?.(e);
      if (!e.defaultPrevented) closeMenu();
    };

    return (
      <button
        ref={ref}
        type="button"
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
    const { closeMenu } = useDropdownMenu();

    const handleClick = (e) => {
      if (disabled) return;
      onClick?.(e);
      if (!e.defaultPrevented) closeMenu();
    };

    return (
      <button
        ref={ref}
        type="button"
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
  useDropdownMenu();

  useEffect(() => {
    if (!open) return undefined;
    const trigger = triggerRef.current;
    const content = contentRef.current;
    if (trigger && content) {
      const rect = trigger.getBoundingClientRect();
      content.style.top = `${rect.top}px`;
      content.style.left = `${rect.right + 4}px`;
      content.style.visibility = "visible";
    }
    const handleClickOutside = (e) => {
      if (contentRef.current && !contentRef.current.contains(e.target)) {
        if (triggerRef.current && !triggerRef.current.contains(e.target)) {
          setOpen(false);
        }
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [open]);

  const handleKeyDown = (e) => {
    if (!open) {
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        e.preventDefault();
        setOpen(true);
      }
      return;
    }
    if (e.key === "ArrowLeft" || e.key === "Escape") {
      e.preventDefault();
      setOpen(false);
      triggerRef.current?.focus?.();
    }
  };

  return (
    <div className="relative" {...props}>
      <button
        ref={triggerRef}
        type="button"
        role="menuitem"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={subMenuId}
        tabIndex={-1}
        onClick={() => setOpen((current) => !current)}
        onKeyDown={handleKeyDown}
        className="relative flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-none transition-colors focus:bg-accent focus:text-accent-foreground"
      >
        <span className="flex-1 text-start truncate">{children}</span>
        <ChevronRight className={cn("size-4 flex-shrink-0 transition-transform", open && "rotate-90")} aria-hidden="true" />
      </button>
      {open &&
        createPortal(
          <div
            ref={contentRef}
            role="menu"
            id={subMenuId}
            className="fixed z-50 min-w-[180px] max-w-[320px] rounded-md border bg-card py-1 shadow-lg animate-in fade-in-150 slide-in-from-top-2"
            style={{ visibility: "hidden" }}
          >
            <div className="max-h-96 overflow-y-auto">
              {Children.map(children, (child) =>
                isValidElement(child) ? cloneElement(child) : null
              )}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};

DropdownMenuSub.displayName = "DropdownMenuSub";
