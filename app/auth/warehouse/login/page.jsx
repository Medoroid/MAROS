import { redirect } from "next/navigation";

/** Legacy warehouse auth URL → the scoped warehouse portal login. */
export default function LegacyWarehouseLoginPage() {
  redirect("/warehouse/login");
}
