"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { getMedicine, getOffer, getPharmacy } from "@/lib/data";

/**
 * Client-side store (cart / addresses / orders / favorites / notification-read
 * state) persisted in localStorage. Ported from the reference template
 * (src/lib/store.tsx) and hardened per PRD §10. No backend involved — this is
 * UI state, not a business logic or transaction service.
 */

const KEY = "maros-state-v1";

/** Prototype limit: max packages of the same medicine per cart line (PRD §5A4). */
export const MAX_QTY = 3;

/* ------------------------------------------------------------------ */
/* Demo seed — review-only data so every screen renders populated.     */
/* Applied ONLY when nothing is stored yet. resetDemo() in /account     */
/* restores this exact dataset by removing just `maros-state-v1`.       */
/* Prices are computed from the demo catalog at load time so historical */
/* order snapshots can never disagree with the current offers.         */
/* ------------------------------------------------------------------ */

const demoAddresses = [
  { id: "a1", label: "المنزل", street: "شارع النيل — المعادي", building: "12", floor: "3", apt: "8", notes: "الباب الأزرق يمين الشقة", phone: "01001234567" },
  { id: "a2", label: "الشغل", street: "شارع عباس العقاد — مدينة نصر", building: "7", floor: "2", apt: "11", notes: "استلام عند البواب", phone: "01111111112" },
  { id: "a3", label: "تاني", street: "شارع التحرير — الدقي", building: "21", floor: "5", apt: "4", notes: "", phone: "01222222223" },
  { id: "a4", label: "المنزل", street: "شارع الهرم — الهرم", building: "3", floor: "1", apt: "6", notes: "الشقة المقابلة للمسجد", phone: "01555555554" },
];

/** Build a seed order from catalog offers — no invented totals. */
const seedOrder = ({ id, createdAt, pharmacyId, lines, address, status, rxUploaded = false, payment = "cash" }) => {
  const prices = {};
  for (const [offerId] of lines) prices[offerId] = getOffer(offerId)?.price ?? 0;
  const subtotal = lines.reduce((sum, [offerId, qty]) => sum + (getOffer(offerId)?.price ?? 0) * qty, 0);
  const fee = getPharmacy(pharmacyId)?.deliveryFee ?? 0;
  return {
    id,
    createdAt,
    pharmacyId,
    lines: lines.map(([offerId, qty]) => ({ offerId, qty })),
    prices,
    subtotal,
    fee,
    total: subtotal + fee,
    address,
    payment,
    status,
    rxUploaded,
  };
};

/** 6 demo orders covering every status the model supports (no new statuses). */
const seedOrders = [
  seedOrder({ id: "MR-482915", createdAt: "2026-10-18T13:45:00.000Z", pharmacyId: "p1", lines: [["p1-m1", 2], ["p1-m6", 1]], address: demoAddresses[0], status: "out" }),
  seedOrder({ id: "MR-482916", createdAt: "2026-10-20T09:10:00.000Z", pharmacyId: "p3", lines: [["p3-m4", 1]], address: demoAddresses[1], status: "awaiting_rx" }),
  seedOrder({ id: "MR-482917", createdAt: "2026-10-21T14:30:00.000Z", pharmacyId: "p1", lines: [["p1-m2", 1], ["p1-m9", 2]], address: demoAddresses[0], status: "received" }),
  seedOrder({ id: "MR-482918", createdAt: "2026-10-22T11:05:00.000Z", pharmacyId: "p5", lines: [["p5-m24", 1]], address: demoAddresses[2], status: "preparing", rxUploaded: true }),
  seedOrder({ id: "MR-482919", createdAt: "2026-11-01T17:20:00.000Z", pharmacyId: "p2", lines: [["p2-m8", 1]], address: demoAddresses[0], status: "delivered", payment: "card_on_delivery" }),
  seedOrder({ id: "MR-482920", createdAt: "2026-11-10T20:15:00.000Z", pharmacyId: "p1", lines: [["p1-m7", 1], ["p1-m10", 1]], address: demoAddresses[3], status: "delivered" }),
];

/** Demo favorites — spread across categories, all with stable catalog ids. */
const seedFavorites = ["m1", "m3", "m8", "m28"];

const initial = {
  cart: [],
  addresses: demoAddresses,
  selectedAddressId: demoAddresses[0].id,
  orders: seedOrders,
  favorites: seedFavorites,
  seen: {},
  ready: false,
};

/* ------------------------------------------------------------------ */
/* Hydration validator — localStorage is untrusted input: drop or      */
/* clamp invalid values instead of rendering them or crashing (§10).   */
/* ------------------------------------------------------------------ */

function sanitizeStored(raw) {
  const next = { ...initial, ready: true };
  if (!raw || typeof raw !== "object") return next;

  if (Array.isArray(raw.cart)) {
    next.cart = raw.cart
      .filter(
        (l) =>
          l &&
          typeof l.offerId === "string" &&
          getOffer(l.offerId) &&
          Number.isInteger(l.qty) &&
          l.qty >= 1,
      )
      .map((l) => ({ offerId: l.offerId, qty: Math.min(l.qty, MAX_QTY) }))
      .slice(0, 40);
  }

  if (Array.isArray(raw.addresses)) {
    const usedIds = new Set();
    next.addresses = raw.addresses
      .filter(
        (a) =>
          a &&
          typeof a.id === "string" &&
          !usedIds.has(a.id) &&
          ["label", "street", "building", "floor", "apt", "notes", "phone"].every((k) => typeof a[k] === "string"),
      )
      .map((a) => ({
        id: a.id,
        label: a.label,
        street: a.street,
        building: a.building,
        floor: a.floor,
        apt: a.apt,
        notes: a.notes,
        phone: a.phone,
      }));
  }
  next.selectedAddressId =
    typeof raw.selectedAddressId === "string" && next.addresses.some((a) => a.id === raw.selectedAddressId)
      ? raw.selectedAddressId
      : (next.addresses[0]?.id ?? null);

  if (Array.isArray(raw.orders)) {
    // Dedupe by id: malformed/duplicated storage can never double an order.
    next.orders = [
      ...new Map(
        raw.orders
          .filter(
            (o) =>
              o &&
              typeof o.id === "string" &&
              typeof o.pharmacyId === "string" &&
              getPharmacy(o.pharmacyId) &&
              Array.isArray(o.lines) &&
              o.lines.length > 0 &&
              o.lines.every((l) => l && typeof l.offerId === "string" && Number.isInteger(l.qty) && l.qty >= 1) &&
              o.prices &&
              typeof o.prices === "object" &&
              typeof o.subtotal === "number" &&
              typeof o.fee === "number" &&
              typeof o.total === "number" &&
              o.address &&
              typeof o.address.label === "string" &&
              (o.payment === "cash" || o.payment === "card_on_delivery") &&
              typeof o.status === "string" &&
              Boolean(statusLabel[o.status]),
          )
          .map((o) => [o.id, o]),
      ).values(),
    ];
  }

  if (Array.isArray(raw.favorites)) {
    next.favorites = [...new Set(raw.favorites.filter((id) => typeof id === "string" && getMedicine(id)))];
  }

  if (raw.seen && typeof raw.seen === "object" && !Array.isArray(raw.seen)) {
    const seen = {};
    for (const [id, st] of Object.entries(raw.seen)) {
      if (typeof st === "string") seen[id] = st;
    }
    next.seen = seen;
  }

  return next;
}

/* ------------------------------------------------------------------ */

const StoreCtx = createContext(null);

export function StoreProvider({ children }) {
  const [s, setS] = useState(initial);

  useEffect(() => {
    // Deferred read: hydrate one tick after mount so the server-rendered
    // markup is preserved, and the effect body never calls setState
    // synchronously (react-hooks/set-state-in-effect).
    const timer = window.setTimeout(() => {
      try {
        const raw = localStorage.getItem(KEY);
        setS(raw ? sanitizeStored(JSON.parse(raw)) : { ...initial, ready: true });
      } catch {
        setS({ ...initial, ready: true });
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!s.ready) return;
    const { ready: _r, ...rest } = s;
    localStorage.setItem(KEY, JSON.stringify(rest));
  }, [s]);

  const cartPharmacyId = s.cart[0] ? (getOffer(s.cart[0].offerId)?.pharmacyId ?? null) : null;

  const cartTotals = () => {
    const subtotal = s.cart.reduce((t, l) => t + (getOffer(l.offerId)?.price ?? 0) * l.qty, 0);
    const fee = cartPharmacyId ? getPharmacy(cartPharmacyId).deliveryFee : 0;
    const count = s.cart.reduce((t, l) => t + l.qty, 0);
    return { subtotal, fee, total: subtotal + fee, count };
  };

  const markNotificationsSeen = useCallback(() => {
    setS((p) => {
      const seen = { ...p.seen };
      p.orders.forEach((o) => (seen[o.id] = o.status));
      return { ...p, seen };
    });
  }, []);

  /**
   * Explicit demo reset (only called after a two-step confirmation in /account):
   * removes this app's single localStorage key and reloads into the exact seed
   * dataset. No other origin/domain key is touched.
   */
  const resetDemo = useCallback(() => {
    try {
      localStorage.removeItem(KEY);
    } catch {
      // Storage may be blocked — a reload still rebuilds the in-memory seeds.
    }
    window.location.reload();
  }, []);

  const ctx = {
    ...s,
    cartPharmacyId,
    cartTotals,
    /** Prototype "unread" definition: an order whose status changed since the
     *  last time the notifications screen was opened. There is no push model. */
    unreadCount: () => s.orders.filter((o) => s.seen[o.id] !== o.status).length,
    markNotificationsSeen,
    resetDemo,
    add: (offerId) => {
      const o = getOffer(offerId);
      if (!o) return "missing";
      if (cartPharmacyId && cartPharmacyId !== o.pharmacyId) return "conflict";
      if (s.cart.find((l) => l.offerId === offerId && l.qty >= MAX_QTY)) return "limit";
      setS((p) => {
        const cur = p.cart.find((l) => l.offerId === offerId);
        if (cur && cur.qty >= MAX_QTY) return p; // race-safe re-check inside the update
        return {
          ...p,
          cart: cur
            ? p.cart.map((l) => (l.offerId === offerId ? { ...l, qty: l.qty + 1 } : l))
            : [...p.cart, { offerId, qty: 1 }],
        };
      });
      return "added";
    },
    replaceCartWith: (offerId) =>
      getOffer(offerId) ? setS((p) => ({ ...p, cart: [{ offerId, qty: 1 }] })) : undefined,
    setQty: (offerId, qty) =>
      setS((p) => {
        if (!Number.isInteger(qty)) return p; // ignore invalid numeric input
        if (qty < 1) return { ...p, cart: p.cart.filter((l) => l.offerId !== offerId) };
        return {
          ...p,
          cart: p.cart.map((l) => (l.offerId === offerId ? { ...l, qty: Math.min(qty, MAX_QTY) } : l)),
        };
      }),
    saveAddress: (a) =>
      setS((p) => {
        const exists = p.addresses.some((x) => x.id === a.id);
        return {
          ...p,
          addresses: exists ? p.addresses.map((x) => (x.id === a.id ? a : x)) : [...p.addresses, a],
          selectedAddressId: p.selectedAddressId ?? a.id,
        };
      }),
    removeAddress: (id) =>
      setS((p) => ({
        ...p,
        addresses: p.addresses.filter((a) => a.id !== id),
        selectedAddressId: p.selectedAddressId === id ? null : p.selectedAddressId,
      })),
    selectAddress: (id) => setS((p) => ({ ...p, selectedAddressId: id })),
    toggleFavorite: (id) =>
      setS((p) => ({
        ...p,
        favorites: p.favorites.includes(id) ? p.favorites.filter((f) => f !== id) : [...p.favorites, id],
      })),
    advanceStatus: (id) =>
      setS((p) => ({
        ...p,
        orders: p.orders.map((o) => {
          if (o.id !== id) return o;
          const flow = ["awaiting_rx", "received", "preparing", "out", "delivered"];
          const i = flow.indexOf(o.status);
          return { ...o, status: flow[Math.min(i + 1, flow.length - 1)] ?? o.status };
        }),
      })),
    markRxUploaded: (id) =>
      setS((p) => ({ ...p, orders: p.orders.map((o) => (o.id === id ? { ...o, rxUploaded: true } : o)) })),
    placeOrder: async (payment, rxUploaded) => {
      // Validate against the current catalog before creating anything — an
      // order is only built from known offers, valid quantities and a real
      // saved address. Prices are snapshotted so history stays stable (§10).
      if (!s.cart.length) throw new Error("empty-cart");
      if (payment !== "cash" && payment !== "card_on_delivery") throw new Error("unsupported-payment");
      // Use the value derived from THIS render's state — `s` is the raw state
      // object; `cartPharmacyId` lives on the context wrapper, not on `s`.
      if (!cartPharmacyId) throw new Error("no-pharmacy");
      if (!s.addresses.length) throw new Error("no-address");
      if (s.cart.some((l) => !getOffer(l.offerId) || !Number.isInteger(l.qty) || l.qty < 1 || l.qty > MAX_QTY))
        throw new Error("invalid-line");
      // Simulated round-trip — no backend, the order exists once this resolves.
      await new Promise((r) => setTimeout(r, 1200));
      const t = cartTotals();
      const address = s.addresses.find((a) => a.id === s.selectedAddressId) ?? s.addresses[0];
      const prices = {};
      s.cart.forEach((l) => (prices[l.offerId] = getOffer(l.offerId).price));
      const needsRx = s.cart.some((l) => getMedicine(getOffer(l.offerId).medicineId).rx);
      let id;
      do {
        id = `MR-${Math.floor(100000 + Math.random() * 900000)}`;
      } while (s.orders.some((o) => o.id === id));
      const order = {
        id,
        createdAt: new Date().toISOString(),
        pharmacyId: cartPharmacyId,
        lines: s.cart.map((l) => ({ offerId: l.offerId, qty: l.qty })),
        prices,
        subtotal: t.subtotal,
        fee: t.fee,
        total: t.total,
        address,
        payment,
        status: needsRx ? "awaiting_rx" : "received",
        rxUploaded,
      };
      setS((p) => ({ ...p, cart: [], orders: [order, ...p.orders] }));
      return order;
    },
  };

  return <StoreCtx.Provider value={ctx}>{children}</StoreCtx.Provider>;
}

export function useStore() {
  const c = useContext(StoreCtx);
  if (!c) throw new Error("useStore outside provider");
  return c;
}

export const statusSteps = [
  { key: "received", label: "تم استلام الطلب" },
  { key: "preparing", label: "الصيدلية بتجهز الطلب" },
  { key: "out", label: "الطلب خرج للتوصيل" },
  { key: "delivered", label: "تم تسليم الطلب" },
];

export const statusLabel = {
  awaiting_rx: "في انتظار مراجعة الروشتة",
  received: "تم استلام الطلب",
  preparing: "الصيدلية بتجهز الطلب",
  out: "الطلب خرج للتوصيل",
  delivered: "تم تسليم الطلب",
};
