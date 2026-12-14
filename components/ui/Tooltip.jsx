"use client";

import { forwardRef, useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";

export const TooltipProvider = ({ children, delay = 200, skipDelay = 300 }) => {
  const [open, setOpen] = useState(false);
  const [content, setContent] = useState(null);
  const [position, setPosition] = useState({ top: 0, left: 0 });
  const timeoutRef = useRef(null);
  const skipTimeoutRef = useRef(null);
  const triggerRef = useRef(null);

  const show = (tooltipContent, triggerElement) => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => {
      setContent(tooltipContent);
      triggerRef.current = triggerElement;
      updatePosition(triggerElement);
      setOpen(true);
    }, delay);
  };

  const hide = () => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    if (skipTimeoutRef.current) clearTimeout(skipTimeoutRef.current);
    setOpen(false);
    setContent(null);
    triggerRef.current = null;
    skipTimeoutRef.current = setTimeout(() => {}, skipDelay);
  };

  const updatePosition = (element) => {
    if (!element) return;
    const rect = element.getBoundingClientRect();
    setPosition({
      top: rect.bottom + 8,
      left: rect.left + rect.width / 2,
    });
  };

  useEffect(() => {
    if (open && triggerRef.current) {
      updatePosition(triggerRef.current);
    }
  }, [open]);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      if (skipTimeoutRef.current) clearTimeout(skipTimeoutRef.current);
    };
  }, []);

  return (
    <TooltipContext.Provider value={{ show, hide, open, content, position }}>
      {children}
      {open && content && createPortal(
        <div
          className="fixed z-50 px-3 py-1.5 text-xs font-medium text-white bg-navy rounded-md shadow-lg animate-in fade-in-150 zoom-in-95"
          style={{ top: position.top, left: position.left, transform: "translateX(-50%)" }}
          role="tooltip"
        >
          {content}
        </div>,
        document.body
      )}
    </TooltipContext.Provider>
  );
};

const TooltipContext = React.createContext(null);

function useTooltip() {
  const context = React.useContext(TooltipContext);
  if (!context) throw new Error("Tooltip must be used within TooltipProvider");
  return context;
}

export const Tooltip = ({ children, content, delay }) => {
  const { show, hide } = useTooltip();
  const childRef = useRef(null);

  useEffect(() => {
    const element = childRef.current;
    if (!element) return;
    const handleEnter = () => show(content, element);
    const handleLeave = hide;
    element.addEventListener("mouseenter", handleEnter);
    element.addEventListener("mouseleave", handleLeave);
    element.addEventListener("focus", handleEnter);
    element.addEventListener("blur", handleLeave);
    return () => {
      element.removeEventListener("mouseenter", handleEnter);
      element.removeEventListener("mouseleave", handleLeave);
      element.removeEventListener("focus", handleEnter);
      element.removeEventListener("blur", handleLeave);
    };
  }, [content, show, hide]);

  return (
    <span ref={childRef} className="inline-block" tabIndex={0}>
      {children}
    </span>
  );
};

Tooltip.displayName = "Tooltip";

import React from "react";