"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { Languages } from "lucide-react";
import { cn } from "@/lib/utils";

const LOCALE_KEY = "maros-dashboard-locale-v1";
const DashboardLocaleContext = createContext(null);

/**
 * Lightweight bilingual layer for the new portals. It changes the actual
 * writing direction of the portal subtree and provides `tr(ar, en)` for labels.
 * Business data (medicine names, notes, seeded records) remains as stored demo
 * data and is not machine-translated.
 */
export function DashboardLocaleProvider({ children, className }) {
  const [lang, setLangState] = useState("ar");

  useEffect(() => {
    let timer;
    try {
      const saved = window.localStorage.getItem(LOCALE_KEY);
      if (saved === "en" || saved === "ar") timer = window.setTimeout(() => setLangState(saved), 0);
    } catch {
      /* ignore */
    }
    return () => {
      if (timer) window.clearTimeout(timer);
    };
  }, []);

  const setLang = useCallback((next) => {
    const value = next === "en" ? "en" : "ar";
    setLangState(value);
    try {
      window.localStorage.setItem(LOCALE_KEY, value);
    } catch {
      /* ignore */
    }
  }, []);

  const tr = useCallback((ar, en) => (lang === "en" ? en : ar), [lang]);
  const value = useMemo(
    () => ({ lang, dir: lang === "ar" ? "rtl" : "ltr", setLang, tr }),
    [lang, setLang, tr],
  );

  return (
    <DashboardLocaleContext.Provider value={value}>
      <div dir={value.dir} lang={lang} className={className}>
        {children}
      </div>
    </DashboardLocaleContext.Provider>
  );
}

export function useDashboardLocale() {
  const ctx = useContext(DashboardLocaleContext);
  if (!ctx) throw new Error("useDashboardLocale must be used inside DashboardLocaleProvider.");
  return ctx;
}

export function LocaleToggle({ className }) {
  const { lang, setLang, tr } = useDashboardLocale();
  return (
    <button
      type="button"
      onClick={() => setLang(lang === "ar" ? "en" : "ar")}
      className={cn(
        "inline-flex h-9 items-center gap-1.5 rounded border px-2 text-[11px] font-semibold text-muted-foreground hover:bg-muted",
        className,
      )}
      aria-label={tr("التبديل إلى الإنجليزية", "Switch to Arabic")}
      title={tr("تغيير لغة واتجاه الواجهة", "Change interface language and direction")}
    >
      <Languages className="size-3.5" />
      {lang === "ar" ? "EN" : "AR"}
    </button>
  );
}
