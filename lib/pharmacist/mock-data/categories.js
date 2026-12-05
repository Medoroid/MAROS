/**
 * Pharmacist-side categories. The first six reuse the patient catalog ids so
 * the two interfaces stay consistent; the remaining five extend the demo
 * dataset used for warehouse purchasing. All labels are fictional demo data.
 */
export const categories = [
  { id: "pain", label: "مسكنات وخافض حرارة" },
  { id: "cold", label: "برد وحساسية" },
  { id: "stomach", label: "معدة وهضم" },
  { id: "heart", label: "قلب وضغط" },
  { id: "antibiotic", label: "مضادات حيوية" },
  { id: "vitamins", label: "فيتامينات ومكملات" },
  { id: "diabetes", label: "السكري" },
  { id: "mental", label: "الصحة النفسية" },
  { id: "dermatology", label: "الأمراض الجلدية" },
  { id: "eye", label: "العين" },
  { id: "respiratory", label: "الجهاز التنفسي" },
];

export function categoryLabel(id) {
  return categories.find((c) => c.id === id)?.label ?? "غير مصنف";
}
