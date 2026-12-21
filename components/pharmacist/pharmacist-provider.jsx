"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getPharmacistService } from "@/lib/pharmacist/services/pharmacist-service";
import { isHttpMode, routeForRole } from "@/lib/auth/http-session";

const PharmacistContext = createContext(null);

/** Auth, cart and notification state for the pharmacist demo only. Completely
 *  separate from the patient StoreProvider. */
export function PharmacistProvider({ children }) {
  const service = getPharmacistService();
  const router = useRouter();
  const [session, setSession] = useState(null);
  const [ready, setReady] = useState(false);
  const [cart, setCart] = useState({ warehouseId: null, rows: [], subtotal: 0, discountTotal: 0, total: 0 });
  const [notifications, setNotifications] = useState([]);

  const refreshCart = useCallback(async () => {
    setCart(await service.getCart());
  }, [service]);

  const refreshNotifications = useCallback(async () => {
    setNotifications(await service.getNotifications());
  }, [service]);

  useEffect(() => {
    let cancelled = false;
    Promise.all([service.getSession(), service.getCart(), service.getNotifications()])
      .then(([s, c, n]) => {
        if (cancelled) return;
        // Backend role decides: a signed-in user of another role is routed to
        // their own portal instead of seeing pharmacist content.
        if (s && isHttpMode() && s.role !== "pharmacist") {
          router.replace(routeForRole(s.role));
          return;
        }
        setSession(s);
        setCart(c);
        setNotifications(n);
      })
      .catch(() => {
        /* provider stays in a safe empty state */
      })
      .finally(() => {
        if (!cancelled) setReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, [service, router]);

  const login = useCallback(
    async (email, password) => {
      const result = await service.login(email, password);
      setSession(result);
      await Promise.all([refreshCart(), refreshNotifications()]);
      return result;
    },
    [service, refreshCart, refreshNotifications],
  );

  const logout = useCallback(async () => {
    await service.logout();
    setSession(null);
  }, [service]);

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

  const resetDemo = useCallback(async () => {
    await service.resetDemo();
    setSession(null);
    await Promise.all([refreshCart(), refreshNotifications()]);
  }, [service, refreshCart, refreshNotifications]);

  const value = {
    service,
    session,
    ready,
    cart,
    notifications,
    unread: notifications.filter((n) => !n.read).length,
    cartCount: cart.rows.reduce((sum, r) => sum + r.quantity, 0),
    login,
    logout,
    markRead,
    markAllRead,
    resetDemo,
    refreshCart,
    refreshNotifications,
  };

  return <PharmacistContext.Provider value={value}>{children}</PharmacistContext.Provider>;
}

export function usePharmacist() {
  const ctx = useContext(PharmacistContext);
  if (!ctx) throw new Error("usePharmacist must be used inside PharmacistProvider.");
  return ctx;
}
