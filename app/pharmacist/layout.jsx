import { PharmacistProvider } from "@/components/pharmacist/pharmacist-provider";
import { PatientOrdersProvider } from "@/components/pharmacist/patient-orders-provider";

export const metadata = {
  title: "بوابة الصيدلي — MAROS",
  description: "مساحة تجريبية لإدارة توريد الأدوية من المخازن إلى الصيدلية.",
};

/**
 * The pharmacist area loads all data from a client-side demo store behind a
 * client-side guard layout. Its navigations intentionally block on local data,
 * so they cannot produce an instant UI. Opt the whole subtree out of instant
 * validation here (this is a Server Component; `instant` is invalid in Client
 * Components). See node_modules/next/dist/docs/01-app/03-api-reference/
 * 03-file-conventions/02-route-segment-config/instant.md.
 */
export const instant = false;

/** Isolated providers: pharmacist demo state never touches the patient store.
 *  Patient orders (workflow A) and warehouse purchases (workflow B) are kept
 *  in separate services and separate localStorage namespaces. */
export default function PharmacistLayout({ children }) {
  return (
    <PharmacistProvider>
      <PatientOrdersProvider>{children}</PatientOrdersProvider>
    </PharmacistProvider>
  );
}
