/**
 * MAROS catalog — design-time DEMO data only.
 * Ported from the reference template (src/lib/data.ts, types stripped), then
 * expanded for review/QA of the full patient journey.
 *
 * ⚠️ Every price, stock level, distance and ETA below is FICTIONAL. Nothing here
 *    is a real quote, a real pharmacy, or medical advice. No new data fields
 *    were introduced: screens consume exactly the template's shapes.
 *    Data model: medicines {id,name,nameAr,strength,form,pack,ingredient,category,rx}
 *                pharmacies {id,name,area,distanceKm,deliveryFee,etaMin,open,hours,lat,lng}
 *                offers     {id,medicineId,pharmacyId,price,stock}  stock ∈ in|low|out
 *    IDs are stable and deterministic; re-running the app never duplicates data.
 */

export const pharmacies = [
  { id: "p1", name: "صيدلية النور", area: "مصر الجديدة — الكوربة", distanceKm: 1.2, deliveryFee: 15, etaMin: [25, 40], open: true, hours: "٢٤ ساعة", lat: 30.0905, lng: 31.3244 },
  { id: "p2", name: "صيدلية الشفاء", area: "مصر الجديدة — روكسي", distanceKm: 2.4, deliveryFee: 10, etaMin: [35, 50], open: true, hours: "٩ ص – ٢ ص", lat: 30.0876, lng: 31.3315 },
  { id: "p3", name: "صيدلية د. منى", area: "مدينة نصر — عباس العقاد", distanceKm: 4.1, deliveryFee: 20, etaMin: [45, 60], open: true, hours: "١٠ ص – ١٢ م", lat: 30.0631, lng: 31.3414 },
  { id: "p4", name: "صيدلية الحياة", area: "النزهة — الميرغني", distanceKm: 3.0, deliveryFee: 15, etaMin: [40, 55], open: false, hours: "١٠ ص – ١١ م", lat: 30.1041, lng: 31.3447 },
  { id: "p5", name: "صيدلية الرواد", area: "المعادي — شارع النيل", distanceKm: 5.6, deliveryFee: 18, etaMin: [40, 60], open: true, hours: "٩ ص – ١ م", lat: 30.0245, lng: 31.2482 },
  { id: "p6", name: "صيدلية النيل", area: "الزمالك — ٢٦ يوليو", distanceKm: 7.2, deliveryFee: 25, etaMin: [50, 70], open: true, hours: "٢٤ ساعة", lat: 30.0580, lng: 31.2160 },
  { id: "p7", name: "صيدلية الجزيرة", area: "الدقي — شارع التحرير", distanceKm: 6.4, deliveryFee: 20, etaMin: [45, 65], open: true, hours: "٨ ص – ١٢ م", lat: 30.0260, lng: 31.2080 },
  { id: "p8", name: "صيدلية الشروق", area: "شبرا — شارع شبرا", distanceKm: 8.1, deliveryFee: 22, etaMin: [55, 75], open: true, hours: "٩ ص – ١١ م", lat: 30.1260, lng: 31.2500 },
  { id: "p9", name: "صيدلية الواحة", area: "إمبابة — شارع إمبابة", distanceKm: 9.3, deliveryFee: 28, etaMin: [60, 85], open: false, hours: "١٠ ص – ١٠ م", lat: 30.1220, lng: 31.2020 },
  { id: "p10", name: "صيدلية الأهرام", area: "الهرم — شارع الهرم", distanceKm: 10.5, deliveryFee: 30, etaMin: [65, 90], open: true, hours: "٩ ص – ٢ ص", lat: 30.0100, lng: 31.1700 },
];

export const categories = [
  { id: "pain", label: "مسكنات وخافض حرارة" },
  { id: "cold", label: "برد وحساسية" },
  { id: "stomach", label: "معدة وهضم" },
  { id: "heart", label: "قلب وضغط" },
  { id: "antibiotic", label: "مضادات حيوية" },
  { id: "vitamins", label: "فيتامينات ومكملات" },
];

/** 30 demo medicines. Brand names are common real-market names used purely as
 *  sample labels; strengths/ingredients are the printed identity of those
 *  products — no dosage instructions, indications or warnings are invented. */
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
  { id: "m11", name: "Voltaren Emulgel", nameAr: "فولتارين إمولجِل", strength: "1%", form: "جل", pack: "أنبوبة ٥٠ جم", ingredient: "Diclofenac Diethylamine", category: "pain", rx: false },
  { id: "m12", name: "Fastum Gel", nameAr: "فاستوم جل", strength: "2.5%", form: "جل", pack: "أنبوبة ٥٠ جم", ingredient: "Ketoprofen", category: "pain", rx: false },
  { id: "m13", name: "Ponstan", nameAr: "بونيستان", strength: "500 mg", form: "أقراص", pack: "علبة ٢٠ قرص", ingredient: "Mefenamic Acid", category: "pain", rx: false },
  { id: "m14", name: "Clarityne", nameAr: "كلارتين", strength: "10 mg", form: "أقراص", pack: "علبة ١٠ أقراص", ingredient: "Loratadine", category: "cold", rx: false },
  { id: "m15", name: "Actifed", nameAr: "أكتيفيد", strength: "—", form: "أقراص", pack: "علبة ٢٠ قرص", ingredient: "Triprolidine + Pseudoephedrine", category: "cold", rx: false },
  { id: "m16", name: "Ventolin", nameAr: "فينتورين", strength: "100 mcg", form: "بخاخ استنشاق", pack: "عبوة ٢٠٠ جرعة", ingredient: "Salbutamol", category: "cold", rx: false },
  { id: "m17", name: "Bisolvon", nameAr: "بيسولفون", strength: "8 mg", form: "أقراص", pack: "علبة ٢٠ قرص", ingredient: "Bromhexine", category: "cold", rx: false },
  { id: "m18", name: "Maalox", nameAr: "مايلوكس", strength: "—", form: "شراب معلق", pack: "زجاجة ٢٠٠ مل", ingredient: "Aluminium + Magnesium hydroxide", category: "stomach", rx: false },
  { id: "m19", name: "Motilium", nameAr: "موتيليوم", strength: "10 mg", form: "أقراص", pack: "علبة ٣٠ قرص", ingredient: "Domperidone", category: "stomach", rx: false },
  { id: "m20", name: "Omez", nameAr: "أوميز", strength: "20 mg", form: "كبسولات", pack: "علبة ٢٠ كبسولة", ingredient: "Omeprazole", category: "stomach", rx: false },
  { id: "m21", name: "Amlor", nameAr: "أملور", strength: "5 mg", form: "أقراص", pack: "علبة ٣٠ قرص", ingredient: "Amlodipine", category: "heart", rx: true },
  { id: "m22", name: "Lasix", nameAr: "لاسيكس", strength: "40 mg", form: "أقراص", pack: "علبة ٣٠ قرص", ingredient: "Furosemide", category: "heart", rx: true },
  { id: "m23", name: "Plavix", nameAr: "كلافكس", strength: "75 mg", form: "أقراص", pack: "علبة ٢٨ قرص", ingredient: "Clopidogrel", category: "heart", rx: true },
  { id: "m24", name: "Zinnat", nameAr: "زينات", strength: "500 mg", form: "أقراص", pack: "علبة ١٤ قرص", ingredient: "Cefuroxime", category: "antibiotic", rx: true },
  { id: "m25", name: "Ciproxin", nameAr: "سيبروسين", strength: "500 mg", form: "أقراص", pack: "علبة ١٤ قرص", ingredient: "Ciprofloxacin", category: "antibiotic", rx: true },
  { id: "m26", name: "Flagyl", nameAr: "فاجيل", strength: "500 mg", form: "أقراص", pack: "علبة ٢٠ قرص", ingredient: "Metronidazole", category: "antibiotic", rx: true },
  { id: "m27", name: "Amoxil", nameAr: "أموكسيل", strength: "500 mg", form: "كبسولات", pack: "علبة ٢٠ كبسولة", ingredient: "Amoxicillin", category: "antibiotic", rx: true },
  { id: "m28", name: "Beplex", nameAr: "بيبلكس", strength: "—", form: "أقراص", pack: "علبة ٣٠ قرص", ingredient: "Vitamin B Complex", category: "vitamins", rx: false },
  { id: "m29", name: "Ferose", nameAr: "فروز", strength: "—", form: "كبسولات", pack: "علبة ٣٠ كبسولة", ingredient: "Ferrous sulfate + Folic acid", category: "vitamins", rx: false },
  { id: "m30", name: "Addical D3", nameAr: "أديكال دي3", strength: "2000 IU", form: "أقراص", pack: "علبة ٣٠ قرص", ingredient: "Vitamin D3", category: "vitamins", rx: false },
];

/** Fictional demo prices only (EGP) — NEVER a real quote. */
const base = {
  m1: 72, m2: 48, m3: 66, m4: 168, m5: 96, m6: 39, m7: 55, m8: 81, m9: 45, m10: 110,
  m11: 68, m12: 52, m13: 85, m14: 56, m15: 42, m16: 95, m17: 38, m18: 70, m19: 45, m20: 58,
  m21: 110, m22: 65, m23: 210, m24: 145, m25: 88, m26: 76, m27: 95, m28: 60, m29: 75, m30: 52,
};
/** Fictional demo per-pharmacy price adjustment. */
const delta = { p1: 0, p2: -3, p3: 4, p4: -1, p5: 2, p6: -5, p7: 1, p8: -2, p9: 3, p10: -4 };

/* Demo inventory rules — deterministic, documented, no randomness:
 * - m12/m19/m26: stocked in ONE pharmacy only (m26's pharmacy is closed →
 *   demonstrates "temporarily unavailable" without inventing a stock state).
 * - m23: an offer in every pharmacy but stock "out" everywhere.
 * - m30: NO offer at all → exercises the empty-offers state in medicine details.
 * - all others: offered everywhere; stock cycles deterministically in/low/out. */
const SINGLE_PHARMACY = new Set([12, 19, 26]);
const ALL_OUT = new Set([23]);
const NO_OFFERS = new Set([30]);

const demoStock = (pIdx, mIdx) => {
  if (ALL_OUT.has(mIdx)) return "out";
  if (mIdx === 7 && pIdx === 1) return "out"; // preserves the original Otrivin@p1 case
  if ((pIdx * 7 + mIdx * 3) % 13 === 0) return "out";
  if ((pIdx + mIdx) % 5 === 0) return "low";
  return "in";
};

export const offers = pharmacies.flatMap((p, pi) =>
  medicines.flatMap((m, mi) => {
    const mIdx = mi + 1;
    const pIdx = pi + 1;
    if (NO_OFFERS.has(mIdx)) return [];
    if (SINGLE_PHARMACY.has(mIdx) && pIdx !== ((mIdx * 3) % pharmacies.length) + 1) return [];
    return [
      {
        id: `${p.id}-${m.id}`,
        medicineId: m.id,
        pharmacyId: p.id,
        price: (base[m.id] ?? 0) + (delta[p.id] ?? 0),
        stock: demoStock(pIdx, mIdx),
      },
    ];
  }),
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

/** Search by brand name (Latin/Arabic) or active ingredient (the model's
 *  "generic name" equivalent). Empty query returns nothing by design. */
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
