/** Pure pricing helpers shared by the mock service and the UI. No state, no I/O. */

export function formatMoney(value) {
  return new Intl.NumberFormat("ar-EG", { style: "currency", currency: "EGP" }).format(Number(value) || 0);
}

export function formatCount(value) {
  return new Intl.NumberFormat("ar-EG").format(Number(value) || 0);
}

export function formatDate(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("ar-EG", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

export function effectivePrice(offer) {
  if (!offer) return 0;
  const discount = offer.discountPercentage ?? 0;
  return Math.round(offer.price * (1 - discount / 100) * 100) / 100;
}

export function lineTotals(offer, quantity) {
  const qty = Math.max(0, Number(quantity) || 0);
  const unitPrice = offer?.price ?? 0;
  const discount = offer?.discountPercentage ?? 0;
  const gross = unitPrice * qty;
  const discountAmount = Math.round((gross * discount) / 100);
  return {
    gross,
    discount: discountAmount,
    lineTotal: gross - discountAmount,
    unitPrice,
    quantity: qty,
  };
}

/** Aggregates a list of {offer, quantity} rows into consistent order totals. */
export function calculateTotals(rows) {
  const lines = rows.map((row) => lineTotals(row.offer, row.quantity));
  const subtotal = lines.reduce((s, l) => s + l.gross, 0);
  const discountTotal = lines.reduce((s, l) => s + l.discount, 0);
  const total = lines.reduce((s, l) => s + l.lineTotal, 0);
  return { lines, subtotal, discountTotal, total };
}
