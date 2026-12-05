"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { getPatientOrdersService } from "@/lib/pharmacist/patient-orders/services/patient-orders-service";

const PatientOrdersContext = createContext(null);

/** Demo state for Workflow A (patient → pharmacy). Separate from warehouse purchases. */
export function PatientOrdersProvider({ children }) {
  const service = getPatientOrdersService();
  const [notifications, setNotifications] = useState([]);
  const [summary, setSummary] = useState(null);
  const [ready, setReady] = useState(false);

  const refreshNotifications = useCallback(async () => {
    setNotifications(await service.getPatientOrderNotifications());
  }, [service]);

  const refreshSummary = useCallback(async () => {
    setSummary(await service.getPatientOrderSummary());
  }, [service]);

  useEffect(() => {
    let cancelled = false;
    Promise.all([service.getPatientOrderNotifications(), service.getPatientOrderSummary()])
      .then(([n, s]) => {
        if (cancelled) return;
        setNotifications(n);
        setSummary(s);
      })
      .catch(() => {
        /* safe empty state */
      })
      .finally(() => {
        if (!cancelled) setReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, [service]);

  const markRead = useCallback(
    async (id) => {
      await service.markPatientNotificationAsRead(id);
      await refreshNotifications();
    },
    [service, refreshNotifications],
  );

  const markAllRead = useCallback(async () => {
    await service.markAllPatientNotificationsAsRead();
    await refreshNotifications();
  }, [service, refreshNotifications]);

  const resetDemo = useCallback(async () => {
    await service.resetPatientOrdersDemo();
    await Promise.all([refreshNotifications(), refreshSummary()]);
  }, [service, refreshNotifications, refreshSummary]);

  const refreshAll = useCallback(async () => {
    await Promise.all([refreshNotifications(), refreshSummary()]);
  }, [refreshNotifications, refreshSummary]);

  const value = {
    service,
    ready,
    notifications,
    summary,
    unread: notifications.filter((n) => !n.read).length,
    markRead,
    markAllRead,
    resetDemo,
    refreshNotifications,
    refreshSummary,
    refreshAll,
  };

  return <PatientOrdersContext.Provider value={value}>{children}</PatientOrdersContext.Provider>;
}

export function usePatientOrders() {
  const ctx = useContext(PatientOrdersContext);
  if (!ctx) throw new Error("usePatientOrders must be used inside PatientOrdersProvider.");
  return ctx;
}
