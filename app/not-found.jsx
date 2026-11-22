import Link from "next/link";
import { Home, Search } from "lucide-react";
import { Logo } from "@/components/maros";

/** Designed 404 page (PRD §4A) — branded, Arabic, RTL, rendered by the root layout. */
export default function NotFound() {
  return (
    <div className="grid min-h-screen place-items-center bg-background px-4 py-10">
      <div className="surface w-full max-w-md p-8 text-center">
        <Logo className="justify-center" />
        <p dir="ltr" className="mt-6 font-brand text-5xl font-bold text-navy">
          404
        </p>
        <h1 className="mt-2 text-lg font-bold text-navy md:text-xl">الصفحة دي مش موجودة</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          يمكن الرابط غلط أو الصفحة اتشالت. جرّب تدوّر على الدواء اللي محتاجه، أو ارجع للرئيسية.
        </p>
        <div className="mt-6 grid grid-cols-2 gap-2">
          <Link
            href="/"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-md bg-navy px-4 text-sm font-bold text-primary-foreground transition-colors hover:bg-navy/90"
          >
            <Home className="size-4" /> الرئيسية
          </Link>
          <Link
            href="/search"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-md border bg-card px-4 text-sm font-bold text-navy transition-colors hover:bg-muted"
          >
            <Search className="size-4" /> ابحث عن دواء
          </Link>
        </div>
      </div>
    </div>
  );
}
