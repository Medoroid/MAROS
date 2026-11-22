import { AppShell } from "@/components/maros";

/** Shell for all product screens: sticky desktop header + fixed mobile bottom nav. */
export default function AppLayout({ children }) {
  return <AppShell>{children}</AppShell>;
}
