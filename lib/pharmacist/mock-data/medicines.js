/**
 * 40 demo medicines for the pharmacist (pharmacy → warehouse) workflow.
 *
 * Provenance: the first 30 are the patient catalog identities (m1..m30) mapped
 * into the pharmacist model — they are NOT duplicated by hand. Ten additional
 * fictional demo products extend the dataset to 40. Brand names are sample
 * labels only; no dosage instructions, indications or medical claims are made.
 */
import { medicines as patientMedicines } from "@/lib/data";
import { categoryLabel } from "./categories";

const extra = [
  ["m31", "Zoloft", "زولوفت", "Sertraline", "50 mg", "أقراص", "علبة ٣٠ قرص", "mental", true],
  ["m32", "Cipralex", "سيبرالكس", "Escitalopram", "10 mg", "أقراص", "علبة ٣٠ قرص", "mental", true],
  ["m33", "Actos", "أكتوس", "Pioglitazone", "30 mg", "أقراص", "علبة ٣٠ قرص", "diabetes", true],
  ["m34", "Glucophage", "جلوكوفاج", "Metformin", "500 mg", "أقراص", "علبة ٦٠ قرص", "diabetes", true],
  ["m35", "Differin", "ديفيرين", "Adapalene", "0.1%", "جل", "أنبوبة ٣٠ جم", "dermatology", true],
  ["m36", "Canesten", "كانستين", "Clotrimazole", "1%", "كريم", "أنبوبة ٢٠ جم", "dermatology", false],
  ["m37", "Xalatan", "كسالاتان", "Latanoprost", "0.005%", "قطرات عين", "عبوة ٢٥ مل", "eye", true],
  ["m38", "Systane", "سيستان", "Polyethylene glycol", "—", "قطرات عين", "زجاجة ١٥ مل", "eye", false],
  ["m39", "Becotide", "بكوتيد", "Beclomethasone", "50 mcg", "بخاخ استنشاق", "عبوة ٢٠٠ جرعة", "respiratory", true],
  ["m40", "Fluimucil", "فليموسيل", "Acetylcysteine", "600 mg", "أكياس فوارة", "علبة ٢٠ كيس", "respiratory", false],
].map(([id, name, nameAr, activeIngredient, strength, form, packSize, category, requiresPrescription]) => ({
  id,
  name,
  nameAr,
  activeIngredient,
  strength,
  form,
  packSize,
  category,
  requiresPrescription,
}));

export const medicines = [
  ...patientMedicines.map((m) => ({
    id: m.id,
    name: m.name,
    nameAr: m.nameAr,
    activeIngredient: m.ingredient,
    strength: m.strength,
    form: m.form,
    packSize: m.pack,
    category: m.category,
    requiresPrescription: m.rx,
  })),
  ...extra,
].map((m) => ({ ...m, categoryLabel: categoryLabel(m.category) }));

export function getMedicine(id) {
  return medicines.find((m) => m.id === id) ?? null;
}

export const dosageForms = [...new Set(medicines.map((m) => m.form))].sort((a, b) => a.localeCompare(b, "ar"));
