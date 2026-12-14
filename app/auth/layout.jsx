
import { DemoBadge } from "@/components/maros";
import { cn } from "@/lib/utils";

export default function AuthLayout({ children }) {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <DemoBadge />
      <div className="w-full max-w-[440px]">{children}</div>
    </div>
  );
}