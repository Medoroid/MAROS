"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { getWarehouseService } from "@/lib/warehouse/service";
import { ROLE_SCOPES, getRoleSession, logoutRole, subscribeRoleSession } from "@/lib/auth/role-session";

const WarehouseContext = createContext(null);

/** Warehouse session + notification state only. Never reads pharmacist or admin state. */
export function WarehouseProvider({ children }) {
  const service = getWarehouseService();
  const [session, setSession] = useState(null);
  const [ready, setReady] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [notificationsError, setNotificationsError] = useState(null);

  const refreshNotifications = useCallback(async () => {
    try {
      const data = await service.getNotifications();
      setNotifications(data.items);
      setNotificationsError(null);
      return data;
    } catch (error) {
      if (error?.message?.includes("جلسة")) {
        setNotifications([]);
        return { items: [], unread: 0 };
      }
      setNotificationsError(error?.message ?? "تعذر تحميل الإشعارات.");
      return { items: [], unread: 0 };
    }
  }, [service]);

  useEffect(() => {
    let cancelled = false;
    const timer = window.setTimeout(() => {
      if (cancelled) return;
      const initial = getRoleSession(ROLE_SCOPES.WAREHOUSE);
      setSession(initial);
      setReady(true);
      if (initial) refreshNotifications();
    }, 0);
    const unsubscribe = subscribeRoleSession(ROLE_SCOPES.WAREHOUSE, (next) => {
      if (cancelled) return;
      setSession(next);
      if (next) refreshNotifications();
      else setNotifications([]);
    });
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      unsubscribe();
    };
  }, [refreshNotifications]);

  const logout = useCallback(async () => {
    await logoutRole(ROLE_SCOPES.WAREHOUSE);
    setSession(null);
    setNotifications([]);
  }, []);

  const markRead = useCallback(
    async (id) => {
      await service.markNotificationAsRead(id);
      await refreshNotifications();
    },
    [service, refreshNotifications],
  );

  const markAllRead = useCallback(async () => {
    await service.markAllNotificationsAsRead();
    await refreshNotifications();
  }, [service, refreshNotifications]);

  const value = useMemo(
    () => ({
      service,
      session,
      ready,
      notifications,
      notificationsError,
      unread: notifications.filter((n) => !n.read).length,
      logout,
      markRead,
      markAllRead,
      refreshNotifications,
    }),
    [service, session, ready, notifications, notificationsError, logout, markRead, markAllRead, refreshNotifications],
  );

  return <WarehouseContext.Provider value={value}>{children}</WarehouseContext.Provider>;
}

export function useWarehouse() {
  const ctx = useContext(WarehouseContext);
  if (!ctx) throw new Error("useWarehouse must be used inside WarehouseProvider.");
  return ctx;
}
