"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { getAdminService } from "@/lib/admin/service-entry";
import { hasPermission } from "@/lib/admin/permissions";
import { ROLE_SCOPES, getRoleSession, logoutRole, subscribeRoleSession } from "@/lib/auth/role-session";

const AdminContext = createContext(null);

/**
 * Admin session + notification state only. Business data is fetched per screen
 * through the service so permission failures are always surfaced explicitly.
 */
export function AdminProvider({ children }) {
  const service = useMemo(() => getAdminService(), []);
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
      setNotificationsError(error?.message ?? "تعذر تحميل إشعارات الإدارة.");
      return { items: [], unread: 0 };
    }
  }, [service]);

  useEffect(() => {
    let cancelled = false;
    const timer = window.setTimeout(() => {
      if (cancelled) return;
      const initial = getRoleSession(ROLE_SCOPES.ADMIN);
      setSession(initial);
      setReady(true);
      if (initial) refreshNotifications();
    }, 0);
    const unsubscribe = subscribeRoleSession(ROLE_SCOPES.ADMIN, (next) => {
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
    await logoutRole(ROLE_SCOPES.ADMIN);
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

  const can = useCallback(
    (permission) => hasPermission(session?.adminRole, permission),
    [session],
  );

  const value = useMemo(
    () => ({
      service,
      session,
      ready,
      can,
      notifications,
      notificationsError,
      unread: notifications.filter((n) => !n.read).length,
      logout,
      markRead,
      markAllRead,
      refreshNotifications,
    }),
    [
      service,
      session,
      ready,
      can,
      notifications,
      notificationsError,
      logout,
      markRead,
      markAllRead,
      refreshNotifications,
    ],
  );

  return <AdminContext.Provider value={value}>{children}</AdminContext.Provider>;
}

export function useAdmin() {
  const ctx = useContext(AdminContext);
  if (!ctx) throw new Error("useAdmin must be used inside AdminProvider.");
  return ctx;
}
