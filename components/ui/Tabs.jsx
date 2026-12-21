"use client";

import React, { forwardRef, useState, useRef, useEffect } from "react";
import { cn } from "@/lib/utils";

export const Tabs = forwardRef(
  ({ defaultValue, value, onValueChange, children, className, orientation = "horizontal", ...props }, ref) => {
    const controlled = value !== undefined;
    const [uncontrolledValue, setUncontrolledValue] = useState(defaultValue);
    const activeValue = controlled ? value : uncontrolledValue;

    const handleChange = (newValue) => {
      if (!controlled) setUncontrolledValue(newValue);
      onValueChange?.(newValue);
    };

    // Tabs must publish the context that TabsTrigger / TabsContent consume,
    // otherwise every child that reads it throws at render time.
    return (
      <TabsContext.Provider value={{ activeValue, onChange: handleChange }}>
        <div
          ref={ref}
          className={cn("w-full", className)}
          data-orientation={orientation}
          {...props}
        >
          {children}
        </div>
      </TabsContext.Provider>
    );
  }
);

Tabs.displayName = "Tabs";

export const TabsList = forwardRef(
  ({ children, className, ...props }, ref) => {
    return (
      <div
        ref={ref}
        role="tablist"
        aria-orientation="horizontal"
        className={cn(
          "inline-flex h-10 items-center justify-center gap-1 rounded-md bg-muted p-1",
          className
        )}
        {...props}
      >
        {children}
      </div>
    );
  }
);

TabsList.displayName = "TabsList";

export const TabsTrigger = forwardRef(
  ({ value, disabled, className, children, ...props }, ref) => {
    const context = useTabsContext();
    const active = context.activeValue === value;

    return (
      <button
        ref={ref}
        role="tab"
        aria-selected={active}
        aria-controls={`${value}-panel`}
        id={`${value}-trigger`}
        tabIndex={active ? 0 : -1}
        disabled={disabled}
        onClick={() => !disabled && context.onChange(value)}
        className={cn(
          "flex h-9 items-center justify-center gap-1.5 rounded-md px-3 text-sm font-semibold transition-all",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
            "disabled:pointer-events-none disabled:opacity-50",
            active
              ? "bg-card text-navy shadow-card"
              : "text-muted-foreground hover:text-navy hover:bg-muted/50",
            className
        )}
        {...props}
      >
        {children}
      </button>
    );
  }
);

TabsTrigger.displayName = "TabsTrigger";

export const TabsContent = forwardRef(
  ({ value, children, className, ...props }, ref) => {
    const context = useTabsContext();
    const active = context.activeValue === value;

    if (!active) return null;

    return (
      <div
        ref={ref}
        role="tabpanel"
        id={`${value}-panel`}
        aria-labelledby={`${value}-trigger`}
        className={cn("mt-2 ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2", className)}
        {...props}
      >
        {children}
      </div>
    );
  }
);

TabsContent.displayName = "TabsContent";

const TabsContext = React.createContext(null);

function useTabsContext() {
  const context = React.useContext(TabsContext);
  if (!context) throw new Error("Tabs components must be used within Tabs");
  return context;
}

export const TabsProvider = ({ children, value, onValueChange, defaultValue }) => {
  const controlled = value !== undefined;
  const [uncontrolledValue, setUncontrolledValue] = useState(defaultValue);
  const activeValue = controlled ? value : uncontrolledValue;

  const handleChange = (newValue) => {
    if (!controlled) setUncontrolledValue(newValue);
    onValueChange?.(newValue);
  };

  return (
    <TabsContext.Provider value={{ activeValue, onChange: handleChange }}>
      {children}
    </TabsContext.Provider>
  );
};

export function TabsRoot({ defaultValue, value, onValueChange, children, className, orientation = "horizontal", ...props }) {
  const controlled = value !== undefined;
  const [uncontrolledValue, setUncontrolledValue] = useState(defaultValue);
  const activeValue = controlled ? value : uncontrolledValue;

  const handleChange = (newValue) => {
    if (!controlled) setUncontrolledValue(newValue);
    onValueChange?.(newValue);
  };

  return (
    <TabsContext.Provider value={{ activeValue, onChange: handleChange }}>
      <div className={cn("w-full", className)} data-orientation={orientation} {...props}>
        {children}
      </div>
    </TabsContext.Provider>
  );
}

TabsRoot.displayName = "TabsRoot";