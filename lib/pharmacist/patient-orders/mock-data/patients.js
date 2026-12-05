/**
 * Fictional patient identities for the pharmacist-facing demo adapter only.
 * The patient order model in lib/store.jsx does NOT contain a patient name or
 * phone; these fields exist here solely to demonstrate the receiving workflow.
 * All contact details use reserved demo ranges — no real patient information.
 */
export const patients = [
  { id: "pat1", name: "محمد أحمد (تجريبي)", phone: "+20 100 000 0201" },
  { id: "pat2", name: "سارة عادل (تجريبي)", phone: "+20 100 000 0202" },
  { id: "pat3", name: "خالد محمود (تجريبي)", phone: "+20 100 000 0203" },
  { id: "pat4", name: "منى السيد (تجريبي)", phone: "+20 100 000 0204" },
  { id: "pat5", name: "أحمد فؤاد (تجريبي)", phone: "+20 100 000 0205" },
  { id: "pat6", name: "ليلى حسن (تجريبي)", phone: "+20 100 000 0206" },
  { id: "pat7", name: "عمر محمود (تجريبي)", phone: "+20 100 000 0207" },
  { id: "pat8", name: "فاطمة على (تجريبي)", phone: "+20 100 000 0208" },
  { id: "pat9", name: "يوسف رشاد (تجريبي)", phone: "+20 100 000 0209" },
  { id: "pat10", name: "نور الدين (تجريبي)", phone: "+20 100 000 0210" },
  { id: "pat11", name: "مريم كمال (تجريبي)", phone: "+20 100 000 0211" },
  { id: "pat12", name: "حسن الصديق (تجريبي)", phone: "+20 100 000 0212" },
  { id: "pat13", name: "هند رضا (تجريبي)", phone: "+20 100 000 0213" },
  { id: "pat14", name: "مصطفى حلمي (تجريبي)", phone: "+20 100 000 0214" },
  { id: "pat15", name: "رنا شوقي (تجريبي)", phone: "+20 100 000 0215" },
];

export function getPatient(id) {
  return patients.find((p) => p.id === id) ?? null;
}
