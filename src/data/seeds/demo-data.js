/**
 * MARO Platform - Deterministic Demo Data Seeds
 * All data is fictional and generated from stable seeds.
 * No randomness - same data every time for consistent testing.
 */

// ============================================================================
// Constants & Helpers
// ============================================================================

const EGYPT_CITIES = [
  "القاهرة", "الإسكندرية", "الجيزة", "المنصورة", "طنطا", "المحلة الكبرى",
  "الزقازيق", "بني سويف", "الفيوم", "المنيا", "أسيوط", "سوهاج", "قنا", "الأقصر", "أسوان"
];

const EGYPT_AREAS = {
  القاهرة: ["مصر الجديدة", "مدينة نصر", "الزمالك", "الدقي", "المعادي", "الهرم", "شبرا", "النزهة", "السلام", "المرج"],
  الإسكندرية: ["سيدي بشر", "العجمي", "المنشية", "الرمل", "الجمرك", "كفر عبده", "سموحة"],
  الجيزة: ["الدقي", "المهندسين", "الهرم", "فيصل", "العمرانية", "6 أكتوبر", "الشيخ زايد"],
};

function hashString(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  return Math.abs(hash);
}

function seededRandom(seed, index = 0) {
  const x = Math.sin(seed + index * 12345.6789) * 10000;
  return x - Math.floor(x);
}

function pickFromArray(arr, seed, index = 0) {
  return arr[Math.floor(seededRandom(seed, index) * arr.length)];
}

function pickWeighted(arr, weights, seed, index = 0) {
  const total = weights.reduce((a, b) => a + b, 0);
  const r = seededRandom(seed, index) * total;
  let sum = 0;
  for (let i = 0; i < arr.length; i++) {
    sum += weights[i];
    if (r < sum) return arr[i];
  }
  return arr[arr.length - 1];
}

// ============================================================================
// Medicines (Global Catalog - 60 medicines)
// ============================================================================

const MEDICINE_TEMPLATES = [
  // Pain & Fever (10)
  { id: "m1", name: "Panadol Extra", nameAr: "بنادول إكسترا", ingredient: "Paracetamol + Caffeine", strength: "500 mg / 65 mg", form: "أقراص", pack: "علبة ٢٤ قرص", category: "pain", manufacturer: "GSK", manufacturerAr: "جي إس كي", rx: false, basePrice: 72 },
  { id: "m2", name: "Brufen", nameAr: "بروفين", ingredient: "Ibuprofen", strength: "400 mg", form: "أقراص", pack: "علبة ٣٠ قرص", category: "pain", manufacturer: "Abbott", manufacturerAr: "أبوت", rx: false, basePrice: 48 },
  { id: "m3", name: "Cataflam", nameAr: "كتافلام", ingredient: "Diclofenac Potassium", strength: "50 mg", form: "أقراص", pack: "علبة ٢٠ قرص", category: "pain", manufacturer: "Novartis", manufacturerAr: "نوفارتس", rx: false, basePrice: 66 },
  { id: "m4", name: "Voltaren Emulgel", nameAr: "فولتارين إمولجِل", ingredient: "Diclofenac Diethylamine", strength: "1%", form: "جل", pack: "أنبوبة ٥٠ جم", category: "pain", manufacturer: "Novartis", manufacturerAr: "نوفارتس", rx: false, basePrice: 68 },
  { id: "m5", name: "Fastum Gel", nameAr: "فاستوم جل", ingredient: "Ketoprofen", strength: "2.5%", form: "جل", pack: "أنبوبة ٥٠ جم", category: "pain", manufacturer: "Angelini", manufacturerAr: "أنجليني", rx: false, basePrice: 52 },
  { id: "m6", name: "Ponstan", nameAr: "بونيستان", ingredient: "Mefenamic Acid", strength: "500 mg", form: "أقراص", pack: "علبة ٢٠ قرص", category: "pain", manufacturer: "Pfizer", manufacturerAr: "فايزر", rx: false, basePrice: 85 },
  { id: "m7", name: "Mobic", nameAr: "موبيك", ingredient: "Meloxicam", strength: "15 mg", form: "أقراص", pack: "علبة ٣٠ قرص", category: "pain", manufacturer: "Boehringer Ingelheim", manufacturerAr: "بيرنجر إنجلهايم", rx: true, basePrice: 95 },
  { id: "m8", name: "Arcoxia", nameAr: "أركوكسيا", ingredient: "Etoricoxib", strength: "90 mg", form: "أقراص", pack: "علبة ٢٨ قرص", category: "pain", manufacturer: "MSD", manufacturerAr: "إم إس دي", rx: true, basePrice: 145 },
  { id: "m9", name: "Celebrex", nameAr: "سيليبريكس", ingredient: "Celecoxib", strength: "200 mg", form: "كبسولات", pack: "علبة ٣٠ كبسولة", category: "pain", manufacturer: "Pfizer", manufacturerAr: "فايزر", rx: true, basePrice: 185 },
  { id: "m10", name: "Tramadol", nameAr: "ترامادول", ingredient: "Tramadol HCl", strength: "50 mg", form: "أقراص", pack: "علبة ٢٠ قرص", category: "pain", manufacturer: "Grunenthal", manufacturerAr: "جرونثال", rx: true, basePrice: 45 },

  // Cold & Allergy (8)
  { id: "m11", name: "Zyrtec", nameAr: "زيرتك", ingredient: "Cetirizine", strength: "10 mg", form: "أقراص", pack: "علبة ٢٠ قرص", category: "cold", manufacturer: "UCB", manufacturerAr: "يو سي بي", rx: false, basePrice: 81 },
  { id: "m12", name: "Clarityne", nameAr: "كلارتين", ingredient: "Loratadine", strength: "10 mg", form: "أقراص", pack: "علبة ١٠ أقراص", category: "cold", manufacturer: "Bayer", manufacturerAr: "باير", rx: false, basePrice: 56 },
  { id: "m13", name: "Otrivin", nameAr: "أوتريفين", ingredient: "Xylometazoline", strength: "0.1%", form: "بخاخ أنف", pack: "عبوة ١٠ مل", category: "cold", manufacturer: "GSK", manufacturerAr: "جي إس كي", rx: false, basePrice: 55 },
  { id: "m14", name: "Actifed", nameAr: "أكتيفيد", ingredient: "Triprolidine + Pseudoephedrine", strength: "—", form: "أقراص", pack: "علبة ٢٠ قرص", category: "cold", manufacturer: "GSK", manufacturerAr: "جي إس كي", rx: false, basePrice: 42 },
  { id: "m15", name: "Ventolin", nameAr: "فينتورين", ingredient: "Salbutamol", strength: "100 mcg", form: "بخاخ استنشاق", pack: "عبوة ٢٠٠ جرعة", category: "cold", manufacturer: "GSK", manufacturerAr: "جي إس كي", rx: false, basePrice: 95 },
  { id: "m16", name: "Bisolvon", nameAr: "بيسولفون", ingredient: "Bromhexine", strength: "8 mg", form: "أقراص", pack: "علبة ٢٠ قرص", category: "cold", manufacturer: "Sanofi", manufacturerAr: "سانوفي", rx: false, basePrice: 38 },
  { id: "m17", name: "Fluimucil", nameAr: "فليموسيل", ingredient: "Acetylcysteine", strength: "600 mg", form: "أكياس فوارة", pack: "علبة ٢٠ كيس", category: "cold", manufacturer: "Zambon", manufacturerAr: "زامبون", rx: false, basePrice: 78 },
  { id: "m18", name: "Rhinathiol", nameAr: "ريناثيول", ingredient: "Carbocisteine", strength: "5%", form: "شراب", pack: "زجاجة ١٢٥ مل", category: "cold", manufacturer: "Sanofi", manufacturerAr: "سانوفي", rx: false, basePrice: 48 },

  // Stomach & Digestion (8)
  { id: "m19", name: "Antinal", nameAr: "أنتينال", ingredient: "Nifuroxazide", strength: "200 mg", form: "كبسولات", pack: "علبة ٢٤ كبسولة", category: "stomach", manufacturer: "Sanofi", manufacturerAr: "سانوفي", rx: false, basePrice: 39 },
  { id: "m20", name: "Gaviscon", nameAr: "جافيسكون", ingredient: "Sodium alginate", strength: "—", form: "شراب", pack: "زجاجة ٢٠٠ مل", category: "stomach", manufacturer: "Reckitt", manufacturerAr: "ري킷", rx: false, basePrice: 110 },
  { id: "m21", name: "Maalox", nameAr: "مايلوكس", ingredient: "Aluminium + Magnesium hydroxide", strength: "—", form: "شراب معلق", pack: "زجاجة ٢٠٠ مل", category: "stomach", manufacturer: "Sanofi", manufacturerAr: "سانوفي", rx: false, basePrice: 70 },
  { id: "m22", name: "Motilium", nameAr: "موتيليوم", ingredient: "Domperidone", strength: "10 mg", form: "أقراص", pack: "علبة ٣٠ قرص", category: "stomach", manufacturer: "Janssen", manufacturerAr: "janssen", rx: false, basePrice: 45 },
  { id: "m23", name: "Omez", nameAr: "أوميز", ingredient: "Omeprazole", strength: "20 mg", form: "كبسولات", pack: "علبة ٢٠ كبسولة", category: "stomach", manufacturer: "Dr. Reddy's", manufacturerAr: "د. ريديز", rx: false, basePrice: 58 },
  { id: "m24", name: "Losec", nameAr: "لوسك", ingredient: "Omeprazole", strength: "20 mg", form: "كبسولات", pack: "علبة ١٤ كبسولة", category: "stomach", manufacturer: "AstraZeneca", manufacturerAr: "أسترا زينيكا", rx: true, basePrice: 95 },
  { id: "m25", name: "Nexium", nameAr: "نيكسيوم", ingredient: "Esomeprazole", strength: "40 mg", form: "أقراص", pack: "علبة ٢٨ قرص", category: "stomach", manufacturer: "AstraZeneca", manufacturerAr: "أسترا زينيكا", rx: true, basePrice: 165 },
  { id: "m26", name: "Buscopan", nameAr: "بوسكوبان", ingredient: "Hyoscine butylbromide", strength: "10 mg", form: "أقراص", pack: "علبة ٢٠ قرص", category: "stomach", manufacturer: "Boehringer Ingelheim", manufacturerAr: "بيرنجر إنجلهايم", rx: false, basePrice: 52 },

  // Heart & Blood Pressure (8)
  { id: "m27", name: "Concor", nameAr: "كونكور", ingredient: "Bisoprolol", strength: "5 mg", form: "أقراص", pack: "علبة ٣٠ قرص", category: "heart", manufacturer: "Merck", manufacturerAr: "ميرك", rx: true, basePrice: 96 },
  { id: "m28", name: "Amlor", nameAr: "أملور", ingredient: "Amlodipine", strength: "5 mg", form: "أقراص", pack: "علبة ٣٠ قرص", category: "heart", manufacturer: "Pfizer", manufacturerAr: "فايزر", rx: true, basePrice: 110 },
  { id: "m29", name: "Lasix", nameAr: "لاسيكس", ingredient: "Furosemide", strength: "40 mg", form: "أقراص", pack: "علبة ٣٠ قرص", category: "heart", manufacturer: "Sanofi", manufacturerAr: "سانوفي", rx: true, basePrice: 65 },
  { id: "m30", name: "Plavix", nameAr: "كلافكس", ingredient: "Clopidogrel", strength: "75 mg", form: "أقراص", pack: "علبة ٢٨ قرص", category: "heart", manufacturer: "Sanofi", manufacturerAr: "سانوفي", rx: true, basePrice: 210 },
  { id: "m31", name: "Lipitor", nameAr: "ليبيتور", ingredient: "Atorvastatin", strength: "20 mg", form: "أقراص", pack: "علبة ٣٠ قرص", category: "heart", manufacturer: "Pfizer", manufacturerAr: "فايزر", rx: true, basePrice: 125 },
  { id: "m32", name: "Crestor", nameAr: "كريستور", ingredient: "Rosuvastatin", strength: "10 mg", form: "أقراص", pack: "علبة ٣٠ قرص", category: "heart", manufacturer: "AstraZeneca", manufacturerAr: "أسترا زينيكا", rx: true, basePrice: 140 },
  { id: "m33", name: "Co-Diovan", nameAr: "كو-ديوفان", ingredient: "Valsartan + HCTZ", strength: "160/12.5 mg", form: "أقراص", pack: "علبة ٢٨ قرص", category: "heart", manufacturer: "Novartis", manufacturerAr: "نوفارتس", rx: true, basePrice: 135 },
  { id: "m34", name: "Micardis", nameAr: "ميكارديس", ingredient: "Telmisartan", strength: "80 mg", form: "أقراص", pack: "علبة ٢٨ قرص", category: "heart", manufacturer: "Boehringer Ingelheim", manufacturerAr: "بيرنجر إنجلهايم", rx: true, basePrice: 155 },

  // Antibiotics (8)
  { id: "m35", name: "Augmentin", nameAr: "أوجمنتين", ingredient: "Amoxicillin + Clavulanic acid", strength: "1 g", form: "أقراص", pack: "علبة ١٤ قرص", category: "antibiotic", manufacturer: "GSK", manufacturerAr: "جي إس كي", rx: true, basePrice: 168 },
  { id: "m36", name: "Zinnat", nameAr: "زينات", ingredient: "Cefuroxime", strength: "500 mg", form: "أقراص", pack: "علبة ١٤ قرص", category: "antibiotic", manufacturer: "GSK", manufacturerAr: "جي إس كي", rx: true, basePrice: 145 },
  { id: "m37", name: "Ciproxin", nameAr: "سيبروسين", ingredient: "Ciprofloxacin", strength: "500 mg", form: "أقراص", pack: "علبة ١٤ قرص", category: "antibiotic", manufacturer: "Bayer", manufacturerAr: "باير", rx: true, basePrice: 88 },
  { id: "m38", name: "Flagyl", nameAr: "فاجيل", ingredient: "Metronidazole", strength: "500 mg", form: "أقراص", pack: "علبة ٢٠ قرص", category: "antibiotic", manufacturer: "Sanofi", manufacturerAr: "سانوفي", rx: true, basePrice: 76 },
  { id: "m39", name: "Amoxil", nameAr: "أموكسيل", ingredient: "Amoxicillin", strength: "500 mg", form: "كبسولات", pack: "علبة ٢٠ كبسولة", category: "antibiotic", manufacturer: "GSK", manufacturerAr: "جي إس كي", rx: true, basePrice: 95 },
  { id: "m40", name: "Klax", nameAr: "كلوكس", ingredient: "Clarithromycin", strength: "500 mg", form: "أقراص", pack: "علبة ١٤ قرص", category: "antibiotic", manufacturer: "Abbott", manufacturerAr: "أبوت", rx: true, basePrice: 125 },
  { id: "m41", name: "Levofloxacin", nameAr: "ليفوفلوكساسين", ingredient: "Levofloxacin", strength: "500 mg", form: "أقراص", pack: "علبة ٧ أقرص", category: "antibiotic", manufacturer: "Sanofi", manufacturerAr: "سانوفي", rx: true, basePrice: 98 },
  { id: "m42", name: "Azithromycin", nameAr: "أزيثروميسين", ingredient: "Azithromycin", strength: "500 mg", form: "أقراص", pack: "علبة ٣ أقرص", category: "antibiotic", manufacturer: "Pfizer", manufacturerAr: "فايزر", rx: true, basePrice: 65 },

  // Vitamins & Supplements (8)
  { id: "m43", name: "Vitacid C", nameAr: "فيتاسيد سي", ingredient: "Ascorbic acid", strength: "1000 mg", form: "أقراص فوارة", pack: "أنبوبة ١٥ قرص", category: "vitamins", manufacturer: "EVA Pharma", manufacturerAr: "إيفا فارما", rx: false, basePrice: 45 },
  { id: "m44", name: "Beplex", nameAr: "بيبلكس", ingredient: "Vitamin B Complex", strength: "—", form: "أقراص", pack: "علبة ٣٠ قرص", category: "vitamins", manufacturer: "EVA Pharma", manufacturerAr: "إيفا فارما", rx: false, basePrice: 60 },
  { id: "m45", name: "Ferose", nameAr: "فروز", ingredient: "Ferrous sulfate + Folic acid", strength: "—", form: "كبسولات", pack: "علبة ٣٠ كبسولة", category: "vitamins", manufacturer: "EVA Pharma", manufacturerAr: "إيفا فارما", rx: false, basePrice: 75 },
  { id: "m46", name: "Addical D3", nameAr: "أديكال دي3", ingredient: "Vitamin D3", strength: "2000 IU", form: "أقراص", pack: "علبة ٣٠ قرص", category: "vitamins", manufacturer: "EVA Pharma", manufacturerAr: "إيفا فارما", rx: false, basePrice: 52 },
  { id: "m47", name: "Centrum", nameAr: "سينتروم", ingredient: "Multivitamin + Minerals", strength: "—", form: "أقراص", pack: "علبة ٣٠ قرص", category: "vitamins", manufacturer: "GSK", manufacturerAr: "جي إس كي", rx: false, basePrice: 185 },
  { id: "m48", name: "Supradyn", nameAr: "سوبرادين", ingredient: "Multivitamin + Minerals", strength: "—", form: "أقراص فوارة", pack: "أنبوبة ٢٠ قرص", category: "vitamins", manufacturer: "Bayer", manufacturerAr: "باير", rx: false, basePrice: 145 },
  { id: "m49", name: "Omega 3", nameAr: "أوميغا 3", ingredient: "Fish Oil", strength: "1000 mg", form: "كبسولات", pack: "علبة ٣٠ كبسولة", category: "vitamins", manufacturer: "EVA Pharma", manufacturerAr: "إيفا فارما", rx: false, basePrice: 95 },
  { id: "m50", name: "Calcium D3", nameAr: "كالسيوم دي3", ingredient: "Calcium + Vitamin D3", strength: "600 mg / 400 IU", form: "أقراص", pack: "علبة ٣٠ قرص", category: "vitamins", manufacturer: "EVA Pharma", manufacturerAr: "إيفا فارما", rx: false, basePrice: 55 },

  // Mental Health (6)
  { id: "m51", name: "Zoloft", nameAr: "زولوفت", ingredient: "Sertraline", strength: "50 mg", form: "أقراص", pack: "علبة ٣٠ قرص", category: "mental", manufacturer: "Pfizer", manufacturerAr: "فايزر", rx: true, basePrice: 185 },
  { id: "m52", name: "Cipralex", nameAr: "سيبرالكس", ingredient: "Escitalopram", strength: "10 mg", form: "أقراص", pack: "علبة ٣٠ قرص", category: "mental", manufacturer: "Lundbeck", manufacturerAr: "لوندبيك", rx: true, basePrice: 165 },
  { id: "m53", name: "Xanax", nameAr: "زانيكس", ingredient: "Alprazolam", strength: "0.5 mg", form: "أقراص", pack: "علبة ٣٠ قرص", category: "mental", manufacturer: "Pfizer", manufacturerAr: "فايزر", rx: true, basePrice: 95 },
  { id: "m54", name: "Risperdal", nameAr: "رسبيردال", ingredient: "Risperidone", strength: "2 mg", form: "أقراص", pack: "علبة ٣٠ قرص", category: "mental", manufacturer: "Janssen", manufacturerAr: "janssen", rx: true, basePrice: 145 },
  { id: "m55", name: "Abilify", nameAr: "ابيليفي", ingredient: "Aripiprazole", strength: "10 mg", form: "أقراص", pack: "علبة ٢٨ قرص", category: "mental", manufacturer: "Otsuka", manufacturerAr: "أوتسكا", rx: true, basePrice: 325 },
  { id: "m56", name: "Prozac", nameAr: "بروزاك", ingredient: "Fluoxetine", strength: "20 mg", form: "كبسولات", pack: "علبة ٣٠ كبسولة", category: "mental", manufacturer: "Lilly", manufacturerAr: "ليلي", rx: true, basePrice: 125 },

  // Diabetes (6)
  { id: "m57", name: "Glucophage", nameAr: "جلوكوفاج", ingredient: "Metformin", strength: "500 mg", form: "أقراص", pack: "علبة ٦٠ قرص", category: "diabetes", manufacturer: "Merck", manufacturerAr: "ميرك", rx: true, basePrice: 45 },
  { id: "m58", name: "Actos", nameAr: "أكتوس", ingredient: "Pioglitazone", strength: "30 mg", form: "أقراص", pack: "علبة ٣٠ قرص", category: "diabetes", manufacturer: "Takeda", manufacturerAr: "تاكيدا", rx: true, basePrice: 185 },
  { id: "m59", name: "Januvia", nameAr: "جانوفيا", ingredient: "Sitagliptin", strength: "100 mg", form: "أقراص", pack: "علبة ٢٨ قرص", category: "diabetes", manufacturer: "MSD", manufacturerAr: "إم إس دي", rx: true, basePrice: 385 },
  { id: "m60", name: "Amaryl", nameAr: "أماريل", ingredient: "Glimepiride", strength: "2 mg", form: "أقراص", pack: "علبة ٣٠ قرص", category: "diabetes", manufacturer: "Sanofi", manufacturerAr: "سانوفي", rx: true, basePrice: 55 },
  { id: "m61", name: "Lantus", nameAr: "لانتوس", ingredient: "Insulin Glargine", strength: "100 IU/ml", form: "حقن", pack: "قلم ٣ مل", category: "diabetes", manufacturer: "Sanofi", manufacturerAr: "سانوفي", rx: true, basePrice: 285 },
  { id: "m62", name: "NovoRapid", nameAr: "نوفورابيد", ingredient: "Insulin Aspart", strength: "100 IU/ml", form: "حقن", pack: "قلم ٣ مل", category: "diabetes", manufacturer: "Novo Nordisk", manufacturerAr: "نوفو نورديسك", rx: true, basePrice: 310 },

  // Dermatology (4)
  { id: "m63", name: "Differin", nameAr: "ديفيرين", ingredient: "Adapalene", strength: "0.1%", form: "جل", pack: "أنبوبة ٣٠ جم", category: "dermatology", manufacturer: "Galderma", manufacturerAr: "جالديرما", rx: true, basePrice: 85 },
  { id: "m64", name: "Canesten", nameAr: "كانستين", ingredient: "Clotrimazole", strength: "1%", form: "كريم", pack: "أنبوبة ٢٠ جم", category: "dermatology", manufacturer: "Bayer", manufacturerAr: "باير", rx: false, basePrice: 45 },
  { id: "m65", name: "Fucidin", nameAr: "فوسيدين", ingredient: "Fusidic acid", strength: "2%", form: "كريم", pack: "أنبوبة ١٥ جم", category: "dermatology", manufacturer: "Leo Pharma", manufacturerAr: "ليو فارما", rx: false, basePrice: 65 },
  { id: "m66", name: "Betnovate", nameAr: "بيتنوفيت", ingredient: "Betamethasone", strength: "0.1%", form: "كريم", pack: "أنبوبة ٣٠ جم", category: "dermatology", manufacturer: "GSK", manufacturerAr: "جي إس كي", rx: true, basePrice: 38 },

  // Eye (4)
  { id: "m67", name: "Xalatan", nameAr: "كسالاتان", ingredient: "Latanoprost", strength: "0.005%", form: "قطرات عين", pack: "عبوة ٢٥ مل", category: "eye", manufacturer: "Pfizer", manufacturerAr: "فايزر", rx: true, basePrice: 185 },
  { id: "m68", name: "Systane", nameAr: "سيستان", ingredient: "Polyethylene glycol", strength: "—", form: "قطرات عين", pack: "زجاجة ١٥ مل", category: "eye", manufacturer: "Alcon", manufacturerAr: "ألكون", rx: false, basePrice: 95 },
  { id: "m69", name: "Tobradex", nameAr: "توبراديكس", ingredient: "Tobramycin + Dexamethasone", strength: "0.3% / 0.1%", form: "قطرات عين", pack: "عبوة ٥ مل", category: "eye", manufacturer: "Alcon", manufacturerAr: "ألكون", rx: true, basePrice: 75 },
  { id: "m70", name: "Refresh Tears", nameAr: "ريفريش تيرز", ingredient: "Carboxymethylcellulose", strength: "0.5%", form: "قطرات عين", pack: "زجاجة ١٥ مل", category: "eye", manufacturer: "Allergan", manufacturerAr: "أليرجان", rx: false, basePrice: 85 },

  // Respiratory (4)
  { id: "m71", name: "Becotide", nameAr: "بكوتيد", ingredient: "Beclomethasone", strength: "50 mcg", form: "بخاخ استنشاق", pack: "عبوة ٢٠٠ جرعة", category: "respiratory", manufacturer: "GSK", manufacturerAr: "جي إس كي", rx: true, basePrice: 125 },
  { id: "m72", name: "Seretide", nameAr: "سيريتيد", ingredient: "Fluticasone + Salmeterol", strength: "250/25 mcg", form: "بخاخ استنشاق", pack: "عبوة ١٢٠ جرعة", category: "respiratory", manufacturer: "GSK", manufacturerAr: "جي إس كي", rx: true, basePrice: 285 },
  { id: "m73", name: "Spiriva", nameAr: "سبيريفا", ingredient: "Tiotropium", strength: "18 mcg", form: "كبسولات استنشاق", pack: "علبة ٣٠ كبسولة", category: "respiratory", manufacturer: "Boehringer Ingelheim", manufacturerAr: "بيرنجر إنجلهايم", rx: true, basePrice: 325 },
  { id: "m74", name: "Singulair", nameAr: "سينجولير", ingredient: "Montelukast", strength: "10 mg", form: "أقراص", pack: "علبة ٣٠ قرص", category: "respiratory", manufacturer: "MSD", manufacturerAr: "إم إس دي", rx: true, basePrice: 195 },
];

export const medicines = MEDICINE_TEMPLATES.map((m) => ({
  ...m,
  categoryLabel: getCategoryLabel(m.category),
}));

function getCategoryLabel(cat) {
  const labels = {
    pain: "مسكنات وخافض حرارة",
    cold: "برد وحساسية",
    stomach: "معدة وهضم",
    heart: "قلب وضغط",
    antibiotic: "مضادات حيوية",
    vitamins: "فيتامينات ومكملات",
    mental: "صحة نفسية",
    diabetes: "سكري",
    dermatology: "جلدية",
    eye: "عيون",
    respiratory: "تنفسي",
    other: "أخرى",
  };
  return labels[cat] || cat;
}

// ============================================================================
// Pharmacies (15)
// ============================================================================

const PHARMACY_TEMPLATES = [
  { name: "صيدلية النور", area: "مصر الجديدة — الكوربة", city: "القاهرة", baseDelivery: 15, baseEta: [25, 40] },
  { name: "صيدلية الشفاء", area: "مصر الجديدة — روكسي", city: "القاهرة", baseDelivery: 10, baseEta: [35, 50] },
  { name: "صيدلية د. منى", area: "مدينة نصر — عباس العقاد", city: "القاهرة", baseDelivery: 20, baseEta: [45, 60] },
  { name: "صيدلية الحياة", area: "النزهة — الميرغني", city: "القاهرة", baseDelivery: 15, baseEta: [40, 55] },
  { name: "صيدلية الرواد", area: "المعادي — شارع النيل", city: "القاهرة", baseDelivery: 18, baseEta: [40, 60] },
  { name: "صيدلية النيل", area: "الزمالك — ٢٦ يوليو", city: "القاهرة", baseDelivery: 25, baseEta: [50, 70] },
  { name: "صيدلية الجزيرة", area: "الدقي — شارع التحرير", city: "القاهرة", baseDelivery: 20, baseEta: [45, 65] },
  { name: "صيدلية الشروق", area: "شبرا — شارع شبرا", city: "القاهرة", baseDelivery: 22, baseEta: [55, 75] },
  { name: "صيدلية الواحة", area: "إمبابة — شارع إمبابة", city: "القاهرة", baseDelivery: 28, baseEta: [60, 85] },
  { name: "صيدلية الأهرام", area: "الهرم — شارع الهرم", city: "الجيزة", baseDelivery: 30, baseEta: [65, 90] },
  { name: "صيدلية الإسكندرية", area: "سموحة", city: "الإسكندرية", baseDelivery: 20, baseEta: [40, 60] },
  { name: "صيدلية المنصورة", area: "وسط البلد", city: "المنصورة", baseDelivery: 15, baseEta: [30, 50] },
  { name: "صيدلية طنطا", area: "الاستاد", city: "طنطا", baseDelivery: 12, baseEta: [25, 45] },
  { name: "صيدلية الزقازيق", area: "شارع الزراعة", city: "الزقازيق", baseDelivery: 18, baseEta: [35, 55] },
  { name: "صيدلية أسيوط", area: "المحطة", city: "أسيوط", baseDelivery: 25, baseEta: [50, 70] },
];

export const pharmacies = PHARMACY_TEMPLATES.map((p, i) => {
  const id = `p${i + 1}`;
  const seed = hashString(id);
  return {
    id,
    name: p.name,
    nameAr: p.name,
    ownerName: `د. صاحب ${i + 1}`,
    ownerEmail: `owner${i + 1}@pharmacy.demo`,
    ownerPhone: `010${String(10000000 + i).padStart(8, '0')}`,
    licenseNumber: `PH-${String(10000 + i).padStart(5, '0')}`,
    licenseExpiry: "2027-12-31",
    address: `${pickFromArray(EGYPT_AREAS[p.city] || ["منطقة تجريبية"], seed, 1)}، ${p.city}`,
    area: p.area,
    city: p.city,
    lat: 30.0 + seededRandom(seed, 2) * 0.5,
    lng: 31.0 + seededRandom(seed, 3) * 0.5,
    phone: `+20 2 ${String(2000000 + i * 100).padStart(7, '0')}`,
    email: `info@pharmacy${i + 1}.demo`,
    workingHours: pickWeighted(["٢٤ ساعة", "٩ ص – ١١ م", "٩ ص – ١ م", "٨ ص – ١٠ م"], [1, 3, 2, 1], seed, 4),
    deliveryFee: p.baseDelivery + Math.floor(seededRandom(seed, 5) * 10),
    etaMin: [p.baseEta[0] + Math.floor(seededRandom(seed, 6) * 10), p.baseEta[1] + Math.floor(seededRandom(seed, 7) * 10)],
    isOpen: seededRandom(seed, 8) > 0.2,
    isActive: true,
    status: "active",
    rating: 3.5 + seededRandom(seed, 9) * 1.5,
    totalOrders: Math.floor(seededRandom(seed, 10) * 500) + 50,
    createdAt: "2025-01-15T10:00:00.000Z",
    updatedAt: "2026-10-01T10:00:00.000Z",
  };
});

// ============================================================================
// Warehouses (12)
// ============================================================================

const WAREHOUSE_TEMPLATES = [
  { name: "Al Noor Pharmaceutical Supply", nameAr: "مخزن النور للتوريد الدوائي", area: "القاهرة الجديدة", city: "القاهرة" },
  { name: "El Shifa Medical Depot", nameAr: "مخزن الشفاء الطبي", area: "مدينة نصر", city: "القاهرة" },
  { name: "Delta Pharma Warehouse", nameAr: "مخزن الدلتا الدوائي", area: "الجيزة", city: "الجيزة" },
  { name: "Alexandria Medical Store", nameAr: "مخزن الإسكندرية الطبي", area: "الإسكندرية", city: "الإسكندرية" },
  { name: "Nile Valley Supplies", nameAr: "مخزن وادي النيل للتوريد", area: "المنصورة", city: "المنصورة" },
  { name: "Cairo Central Depot", nameAr: "مخزن القاهرة المركزي", area: "القاهرة", city: "القاهرة" },
  { name: "Giza Pharma Hub", nameAr: "مخزن الجيزة الدوائي", area: "أكتوبر", city: "الجيزة" },
  { name: "Sunrise Medical Warehouse", nameAr: "مخزن الشروق الطبي", area: "الشرقية", city: "الشرقية" },
  { name: "Upper Egypt Pharma", nameAr: "مخزن صعيد مصر الدوائي", area: "أسيوط", city: "أسيوط" },
  { name: "Red Sea Medical Depot", nameAr: "مخزن البحر الأحمر الطبي", area: "الغردقة", city: "الغردقة" },
  { name: "Delta Medical Distribution", nameAr: "توزيع الدلتا الطبي", area: "طنطا", city: "طنطا" },
  { name: "Sinai Pharma Supply", nameAr: "مخزن سيناء للتوريد", area: "العريش", city: "شمال سيناء" },
];

export const warehouses = WAREHOUSE_TEMPLATES.map((w, i) => {
  const id = `w${i + 1}`;
  const seed = hashString(id);
  return {
    id,
    name: w.name,
    nameAr: w.nameAr,
    ownerName: `أ. مدير ${i + 1}`,
    ownerEmail: `manager${i + 1}@warehouse.demo`,
    ownerPhone: `010${String(20000000 + i).padStart(8, '0')}`,
    licenseNumber: `WH-${String(20000 + i).padStart(5, '0')}`,
    licenseExpiry: "2027-12-31",
    address: `${pickFromArray(EGYPT_AREAS[w.city] || ["منطقة صناعية"], seed, 1)}، قطعة ${10 + i}`,
    area: w.area,
    city: w.city,
    lat: 30.0 + seededRandom(seed, 2) * 0.5,
    lng: 31.0 + seededRandom(seed, 3) * 0.5,
    phone: `+20 2 ${String(3000000 + i * 100).padStart(7, '0')}`,
    email: `info@warehouse${i + 1}.demo`,
    workingHours: pickWeighted(["٩ ص – ٥ م", "٨ ص – ٤ م", "٧ ص – ٧ م", "٩ ص – ٦ م"], [3, 2, 1, 2], seed, 4),
    contactPerson: `أ. مسؤول ${i + 1}`,
    isActive: i < 11, // Last one inactive
    status: i < 11 ? "active" : "suspended",
    rating: 4.0 + seededRandom(seed, 5) * 1.0,
    totalPharmacies: Math.floor(seededRandom(seed, 6) * 50) + 20,
    totalOrders: Math.floor(seededRandom(seed, 7) * 2000) + 500,
    createdAt: "2025-01-15T10:00:00.000Z",
    updatedAt: "2026-10-01T10:00:00.000Z",
  };
});

// ============================================================================
// Medicine Offers (Warehouse → Pharmacy)
// ============================================================================

function calculateEffectivePrice(basePrice, discountPercentage, discountFlat) {
  let price = basePrice;
  if (discountPercentage) price = price * (1 - discountPercentage / 100);
  if (discountFlat) price = price - discountFlat;
  return Math.max(0, Math.round(price * 100) / 100);
}

function determineAvailability(qty) {
  if (qty === 0) return "out_of_stock";
  if (qty < 10) return "low_stock";
  return "in_stock";
}

export const offers = [];

warehouses.forEach((warehouse, wi) => {
  if (!warehouse.isActive) return;
  medicines.forEach((medicine, mi) => {
    const seed = hashString(`${warehouse.id}-${medicine.id}`);
    const basePrice = medicine.basePrice + Math.floor(seededRandom(seed, 1) * 20) - 10;
    const discountPct = seededRandom(seed, 2) > 0.7 ? Math.floor(seededRandom(seed, 3) * 20) + 5 : 0;
    const discountFlat = discountPct > 0 && seededRandom(seed, 4) > 0.8 ? Math.floor(seededRandom(seed, 5) * 10) + 5 : 0;
    const quantity = Math.floor(seededRandom(seed, 6) * 200) + 5;
    const availability = determineAvailability(quantity);

    offers.push({
      id: `offer-${warehouse.id}-${medicine.id}`,
      medicineId: medicine.id,
      warehouseId: warehouse.id,
      price: Math.max(1, basePrice),
      discountPercentage: discountPct,
      discountFlat: discountFlat || 0,
      availability,
      availableQuantity: quantity,
      minOrderQuantity: 1,
      maxOrderQuantity: 100,
      validFrom: "2026-01-01",
      validTo: "2026-12-31",
      isActive: true,
      effectivePrice: calculateEffectivePrice(basePrice, discountPct, discountFlat),
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
    });
  });
});

// ============================================================================
// Pharmacy Offers (Patient-facing)
// ============================================================================

const pharmacyPriceDeltas = { p1: 0, p2: -3, p3: 4, p4: -1, p5: 2, p6: -5, p7: 1, p8: -2, p9: 3, p10: -4, p11: 2, p12: -2, p13: 1, p14: -3, p15: 0 };

export const pharmacyOffers = [];

pharmacies.forEach((pharmacy, pi) => {
  if (!pharmacy.isActive) return;
  medicines.slice(0, 30).forEach((medicine, mi) => { // First 30 for patient catalog
    const seed = hashString(`${pharmacy.id}-${medicine.id}`);
    const basePrice = medicine.basePrice;
    const delta = pharmacyPriceDeltas[pharmacy.id] || 0;
    const price = basePrice + delta + Math.floor(seededRandom(seed, 1) * 6) - 3;
    const stockState = (pi * 7 + mi * 3) % 13 === 0 ? "out" : (pi + mi) % 5 === 0 ? "low" : "in";
    const availability = stockState === "out" ? "out_of_stock" : stockState === "low" ? "low_stock" : "in_stock";
    const quantity = stockState === "out" ? 0 : stockState === "low" ? Math.floor(seededRandom(seed, 2) * 5) + 1 : Math.floor(seededRandom(seed, 3) * 30) + 10;

    pharmacyOffers.push({
      id: `pharm-offer-${pharmacy.id}-${medicine.id}`,
      medicineId: medicine.id,
      pharmacyId: pharmacy.id,
      price: Math.max(1, price),
      discountPercentage: 0,
      discountFlat: 0,
      availability,
      availableQuantity: quantity,
      minOrderQuantity: 1,
      maxOrderQuantity: 10,
      validFrom: "2026-01-01",
      validTo: "2026-12-31",
      isActive: true,
      effectivePrice: Math.max(1, price),
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
    });
  });
});

// ============================================================================
// Inventory (Pharmacy & Warehouse)
// ============================================================================

export const pharmacyInventory = [];
export const warehouseInventory = [];

function generateBatchNumber(medicineId, index) {
  const prefix = medicineId.toUpperCase().slice(0, 3);
  const date = new Date();
  const year = date.getFullYear().toString().slice(-2);
  const month = String(date.getMonth() + 1).padStart(2, '0');
  return `${prefix}${year}${month}${String(index + 1).padStart(3, '0')}`;
}

pharmacies.forEach((pharmacy, pi) => {
  if (!pharmacy.isActive) return;
  medicines.slice(0, 30).forEach((medicine, mi) => {
    const seed = hashString(`${pharmacy.id}-inv-${medicine.id}`);
    const totalQty = Math.floor(seededRandom(seed, 1) * 100) + 20;
    const reserved = Math.floor(seededRandom(seed, 2) * 10);
    const damaged = Math.floor(seededRandom(seed, 3) * 2);
    const batches = Math.min(3, Math.floor(seededRandom(seed, 4) * 3) + 1);

    for (let b = 0; b < batches; b++) {
      const batchQty = Math.floor(totalQty / batches) + (b < totalQty % batches ? 1 : 0);
      const mfgDate = new Date();
      mfgDate.setMonth(mfgDate.getMonth() - Math.floor(seededRandom(seed, 5 + b) * 12) - 6);
      const expDate = new Date(mfgDate);
      expDate.setFullYear(expDate.getFullYear() + Math.floor(seededRandom(seed, 6 + b) * 3) + 1);

      pharmacyInventory.push({
        id: `inv-${pharmacy.id}-${medicine.id}-b${b}`,
        medicineId: medicine.id,
        pharmacyId: pharmacy.id,
        batchNumber: generateBatchNumber(medicine.id, b),
        manufactureDate: mfgDate.toISOString().split('T')[0],
        expiryDate: expDate.toISOString().split('T')[0],
        quantity: batchQty,
        reservedQuantity: Math.floor(reserved / batches),
        availableQuantity: batchQty - Math.floor(reserved / batches),
        damagedQuantity: Math.floor(damaged / batches),
        minStockLevel: 10,
        costPrice: Math.round(medicine.basePrice * 0.7),
        sellPrice: medicine.basePrice + (pharmacyPriceDeltas[pharmacy.id] || 0),
        location: `رف ${String.fromCharCode(65 + (pi % 5))}-${b + 1}`,
        isLowStock: batchQty - Math.floor(reserved / batches) < 10,
        isExpiringSoon: (new Date(expDate) - new Date()) / (1000 * 60 * 60 * 24) < 30,
        daysToExpiry: Math.floor((new Date(expDate) - new Date()) / (1000 * 60 * 60 * 24)),
        createdAt: "2026-01-01T00:00:00.000Z",
        updatedAt: "2026-10-01T00:00:00.000Z",
      });
    }
  });
});

warehouses.forEach((warehouse, wi) => {
  if (!warehouse.isActive) return;
  medicines.forEach((medicine, mi) => {
    const seed = hashString(`${warehouse.id}-inv-${medicine.id}`);
    const totalQty = Math.floor(seededRandom(seed, 1) * 500) + 100;
    const reserved = Math.floor(seededRandom(seed, 2) * 50);
    const damaged = Math.floor(seededRandom(seed, 3) * 5);
    const batches = Math.min(5, Math.floor(seededRandom(seed, 4) * 4) + 1);

    for (let b = 0; b < batches; b++) {
      const batchQty = Math.floor(totalQty / batches) + (b < totalQty % batches ? 1 : 0);
      const mfgDate = new Date();
      mfgDate.setMonth(mfgDate.getMonth() - Math.floor(seededRandom(seed, 5 + b) * 6) - 3);
      const expDate = new Date(mfgDate);
      expDate.setFullYear(expDate.getFullYear() + Math.floor(seededRandom(seed, 6 + b) * 4) + 2);

      warehouseInventory.push({
        id: `inv-${warehouse.id}-${medicine.id}-b${b}`,
        medicineId: medicine.id,
        warehouseId: warehouse.id,
        batchNumber: generateBatchNumber(medicine.id, b + 100),
        manufactureDate: mfgDate.toISOString().split('T')[0],
        expiryDate: expDate.toISOString().split('T')[0],
        quantity: batchQty,
        reservedQuantity: Math.floor(reserved / batches),
        availableQuantity: batchQty - Math.floor(reserved / batches),
        damagedQuantity: Math.floor(damaged / batches),
        minStockLevel: 20,
        costPrice: Math.round(medicine.basePrice * 0.6),
        sellPrice: Math.round(medicine.basePrice * 0.85),
        location: `مخزن ${String.fromCharCode(65 + (wi % 8))}-رف ${b + 1}`,
        isLowStock: batchQty - Math.floor(reserved / batches) < 20,
        isExpiringSoon: (new Date(expDate) - new Date()) / (1000 * 60 * 60 * 24) < 30,
        daysToExpiry: Math.floor((new Date(expDate) - new Date()) / (1000 * 60 * 60 * 24)),
        createdAt: "2026-01-01T00:00:00.000Z",
        updatedAt: "2026-10-01T00:00:00.000Z",
      });
    }
  });
});

// ============================================================================
// Price Records (Warehouse)
// ============================================================================

export const priceRecords = [];

warehouses.forEach((warehouse, wi) => {
  if (!warehouse.isActive) return;
  medicines.forEach((medicine, mi) => {
    const seed = hashString(`${warehouse.id}-price-${medicine.id}`);
    const costPrice = Math.round(medicine.basePrice * 0.6);
    const sellPrice = Math.round(medicine.basePrice * 0.85);
    const margin = Math.round(((sellPrice - costPrice) / costPrice) * 100);

    priceRecords.push({
      id: `price-${warehouse.id}-${medicine.id}`,
      medicineId: medicine.id,
      warehouseId: warehouse.id,
      costPrice,
      sellPrice,
      previousSellPrice: sellPrice - Math.floor(seededRandom(seed, 1) * 10),
      margin,
      effectiveFrom: "2026-01-01",
      effectiveTo: null,
      changedBy: warehouse.ownerName,
      changeReason: "تسعير أولي",
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
    });
  });
});

// ============================================================================
// Demo Accounts
// ============================================================================

export const demoAccounts = {
  patient: { email: "patient@demo.maro", password: "demo1234", name: "أحمد محمد", role: "patient" },
  pharmacist: { email: "pharmacist@demo.maro", password: "demo1234", name: "د. محمود صيدلي", role: "pharmacist", pharmacyId: "p1" },
  warehouse: { email: "warehouse@demo.maro", password: "demo1234", name: "أ. خالد مدير المخزن", role: "warehouse", warehouseId: "w1" },
  admin: { email: "admin@demo.maro", password: "demo1234", name: "مدير النظام", role: "admin" },
};

// ============================================================================
// Categories & Forms
// ============================================================================

export const categories = [
  { id: "pain", label: "مسكنات وخافض حرارة", labelEn: "Pain & Fever" },
  { id: "cold", label: "برد وحساسية", labelEn: "Cold & Allergy" },
  { id: "stomach", label: "معدة وهضم", labelEn: "Stomach & Digestion" },
  { id: "heart", label: "قلب وضغط", labelEn: "Heart & Blood Pressure" },
  { id: "antibiotic", label: "مضادات حيوية", labelEn: "Antibiotics" },
  { id: "vitamins", label: "فيتامينات ومكملات", labelEn: "Vitamins & Supplements" },
  { id: "mental", label: "صحة نفسية", labelEn: "Mental Health" },
  { id: "diabetes", label: "سكري", labelEn: "Diabetes" },
  { id: "dermatology", label: "جلدية", labelEn: "Dermatology" },
  { id: "eye", label: "عيون", labelEn: "Eye Care" },
  { id: "respiratory", label: "تنفسي", labelEn: "Respiratory" },
  { id: "other", label: "أخرى", labelEn: "Other" },
];

export const dosageForms = [
  "أقراص", "كبسولات", "شراب", "شراب معلق", "بخاخ أنف", "بخاخ استنشاق",
  "قطرات عين", "جل", "كريم", "مرهم", "أقراص فوارة", "أكياس فوارة",
  "حقن", "أقراص مهبلية", "تحاميل"
];

export const manufacturers = [
  "GSK", "Abbott", "Novartis", "Pfizer", "Sanofi", "Bayer", "Merck",
  "AstraZeneca", "MSD", "Boehringer Ingelheim", "EVA Pharma", "UCB",
  "Janssen", "Leo Pharma", "Galderma", "Alcon", "Allergan", "Takeda",
  "Lundbeck", "Otsuka", "Lilly", "Novo Nordisk", "Zambon"
].sort();

export const strengths = [
  "500 mg", "400 mg", "200 mg", "100 mg", "50 mg", "25 mg", "10 mg", "5 mg", "2 mg", "1 mg",
  "1 g", "500 mg/5ml", "250 mg/5ml", "125 mg/5ml", "0.1%", "0.5%", "1%", "2%",
  "100 mcg", "50 mcg", "2000 IU", "1000 IU", "400 IU"
].sort();

// ============================================================================
// Helper Functions
// ============================================================================

export function getMedicine(id) {
  return medicines.find((m) => m.id === id) || null;
}

export function getPharmacy(id) {
  return pharmacies.find((p) => p.id === id) || null;
}

export function getWarehouse(id) {
  return warehouses.find((w) => w.id === id) || null;
}

export function getOffer(id) {
  return offers.find((o) => o.id === id) || null;
}

export function getPharmacyOffer(id) {
  return pharmacyOffers.find((o) => o.id === id) || null;
}

export function getOffersForMedicine(medicineId, warehouseId = null) {
  return offers.filter((o) => o.medicineId === medicineId && (!warehouseId || o.warehouseId === warehouseId) && o.isActive);
}

export function getPharmacyOffersForMedicine(medicineId, pharmacyId = null) {
  return pharmacyOffers.filter((o) => o.medicineId === medicineId && (!pharmacyId || o.pharmacyId === pharmacyId) && o.isActive);
}

export function searchMedicines(query, filters = {}) {
  const q = (query || "").trim().toLowerCase();
  if (!q && !Object.keys(filters).length) return [];

  return medicines.filter((m) => {
    if (q) {
      const match = m.name.toLowerCase().includes(q) ||
        m.nameAr.includes(q) ||
        m.ingredient.toLowerCase().includes(q) ||
        m.manufacturer.toLowerCase().includes(q);
      if (!match) return false;
    }
    if (filters.category && m.category !== filters.category) return false;
    if (filters.form && m.form !== filters.form) return false;
    if (filters.manufacturer && m.manufacturer !== filters.manufacturer) return false;
    if (filters.requiresPrescription !== undefined && m.requiresPrescription !== filters.requiresPrescription) return false;
    return true;
  });
}

// ============================================================================
// Default Export
// ============================================================================

const demoData = {
  medicines,
  pharmacies,
  warehouses,
  offers,
  pharmacyOffers,
  pharmacyInventory,
  warehouseInventory,
  priceRecords,
  demoAccounts,
  categories,
  dosageForms,
  manufacturers,
  strengths,
  getMedicine,
  getPharmacy,
  getWarehouse,
  getOffer,
  getPharmacyOffer,
  getOffersForMedicine,
  getPharmacyOffersForMedicine,
  searchMedicines,
};

export default demoData;