/**
 * MAROS catalog — design-time mock data.
 * Ported 1:1 from the reference template (src/lib/data.ts, types stripped).
 * Never invent data shapes in screens: consume these instead.
 */

export const pharmacies = [
  { id: "p1", name: "صيدلية النور", area: "مصر الجديدة — الكوربة", distanceKm: 1.2, deliveryFee: 15, etaMin: [25, 40], open: true, hours: "٢٤ ساعة", lat: 30.0905, lng: 31.3244 },
  { id: "p2", name: "صيدلية الشفاء", area: "مصر الجديدة — روكسي", distanceKm: 2.4, deliveryFee: 10, etaMin: [35, 50], open: true, hours: "٩ ص – ٢ ص", lat: 30.0876, lng: 31.3315 },
  { id: "p3", name: "صيدلية د. منى", area: "مدينة نصر — عباس العقاد", distanceKm: 4.1, deliveryFee: 20, etaMin: [45, 60], open: true, hours: "١٠ ص – ١٢ م", lat: 30.0631, lng: 31.3414 },
  { id: "p4", name: "صيدلية الحياة", area: "النزهة — الميرغني", distanceKm: 3.0, deliveryFee: 15, etaMin: [40, 55], open: false, hours: "١٠ ص – ١١ م", lat: 30.1041, lng: 31.3447 },
];

export const categories = [
  { id: "pain", label: "مسكنات وخافض حرارة" },
  { id: "cold", label: "برد وحساسية" },
  { id: "stomach", label: "معدة وهضم" },
  { id: "heart", label: "قلب وضغط" },
  { id: "antibiotic", label: "مضادات حيوية" },
  { id: "vitamins", label: "فيتامينات ومكملات" },
];

export const medicines = [
  { id: "m1", name: "Panadol Extra", nameAr: "بنادول إكسترا", strength: "500 mg / 65 mg", form: "أقراص", pack: "علبة ٢٤ قرص", ingredient: "Paracetamol + Caffeine", category: "pain", rx: false },
  { id: "m2", name: "Brufen", nameAr: "بروفين", strength: "400 mg", form: "أقراص", pack: "علبة ٣٠ قرص", ingredient: "Ibuprofen", category: "pain", rx: false },
  { id: "m3", name: "Cataflam", nameAr: "كتافلام", strength: "50 mg", form: "أقراص", pack: "علبة ٢٠ قرص", ingredient: "Diclofenac Potassium", category: "pain", rx: false },
  { id: "m4", name: "Augmentin", nameAr: "أوجمنتين", strength: "1 g", form: "أقراص", pack: "علبة ١٤ قرص", ingredient: "Amoxicillin + Clavulanic acid", category: "antibiotic", rx: true },
  { id: "m5", name: "Concor", nameAr: "كونكور", strength: "5 mg", form: "أقراص", pack: "علبة ٣٠ قرص", ingredient: "Bisoprolol", category: "heart", rx: true },
  { id: "m6", name: "Antinal", nameAr: "أنتينال", strength: "200 mg", form: "كبسولات", pack: "علبة ٢٤ كبسولة", ingredient: "Nifuroxazide", category: "stomach", rx: false },
  { id: "m7", name: "Otrivin", nameAr: "أوتريفين", strength: "0.1%", form: "بخاخ أنف", pack: "عبوة ١٠ مل", ingredient: "Xylometazoline", category: "cold", rx: false },
  { id: "m8", name: "Zyrtec", nameAr: "زيرتك", strength: "10 mg", form: "أقراص", pack: "علبة ٢٠ قرص", ingredient: "Cetirizine", category: "cold", rx: false },
  { id: "m9", name: "Vitacid C", nameAr: "فيتاسيد سي", strength: "1000 mg", form: "أقراص فوارة", pack: "أنبوبة ١٥ قرص", ingredient: "Ascorbic acid", category: "vitamins", rx: false },
  { id: "m10", name: "Gaviscon", nameAr: "جافيسكون", strength: "—", form: "شراب", pack: "زجاجة ٢٠٠ مل", ingredient: "Sodium alginate", category: "stomach", rx: false },
];

const base = { m1: 72, m2: 48, m3: 66, m4: 168, m5: 96, m6: 39, m7: 55, m8: 81, m9: 45, m10: 110 };
const pattern = {
  p1: ["in", "in", "low", "in", "in", "in", "out", "in", "in", "in"],
  p2: ["in", "out", "in", "low", "in", "in", "in", "in", "out", "in"],
  p3: ["low", "in", "in", "in", "out", "in", "in", "low", "in", "out"],
  p4: ["in", "in", "in", "in", "in", "in", "in", "in", "in", "in"],
};
const delta = { p1: 0, p2: -3, p3: 4, p4: -1 };

export const offers = pharmacies.flatMap((p) =>
  medicines.map((m, i) => ({
    id: `${p.id}-${m.id}`,
    medicineId: m.id,
    pharmacyId: p.id,
    price: (base[m.id] ?? 0) + (delta[p.id] ?? 0),
    stock: pattern[p.id]?.[i] ?? "out",
  })),
);

export const getMedicine = (id) => medicines.find((m) => m.id === id);
export const getPharmacy = (id) => pharmacies.find((p) => p.id === id);
export const getOffer = (id) => offers.find((o) => o.id === id);
export const offersFor = (medicineId) => offers.filter((o) => o.medicineId === medicineId);

/** Best currently-addable offer for a medicine: open pharmacy, not out of
 *  stock, fastest estimated delivery first. Illustrative catalog data only. */
export function bestOfferFor(medicineId) {
  return offers
    .filter((o) => o.medicineId === medicineId && o.stock !== "out" && getPharmacy(o.pharmacyId)?.open)
    .sort((a, b) => getPharmacy(a.pharmacyId).etaMin[0] - getPharmacy(b.pharmacyId).etaMin[0])[0];
}

export function searchMedicines(q) {
  const s = q.trim().toLowerCase();
  if (!s) return [];
  return medicines.filter(
    (m) =>
      m.name.toLowerCase().includes(s) ||
      m.nameAr.includes(s) ||
      m.ingredient.toLowerCase().includes(s),
  );
}

const ar = new Intl.NumberFormat("ar-EG");
export const n = (v) => ar.format(v);
export const egp = (v) => `${ar.format(v)} ج.م`;
