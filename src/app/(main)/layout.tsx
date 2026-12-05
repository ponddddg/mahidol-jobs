import Link from "next/link";
import { Suspense } from "react";
import { NavUser } from "@/components/nav-user";

/** App shell for signed-in pages (the proxy guarantees a session here). */
export default function MainLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur">
        <nav className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-4">
          <Link href="/" className="flex items-center gap-2 text-lg font-bold text-brand-700">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand-600 text-sm text-gold-400">MU</span>
            Jobs
          </Link>
          <span className="hidden rounded-full bg-gold-400/20 px-2 py-0.5 text-xs font-medium text-gold-500 sm:inline">ศาลายา</span>
          <div className="ml-auto">
            <Suspense fallback={<div className="h-9 w-40 animate-pulse rounded-lg bg-slate-100" />}>
              <NavUser />
            </Suspense>
          </div>
        </nav>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">{children}</main>
      <footer className="border-t border-slate-200 py-6 text-center text-xs text-slate-500">
        MU Jobs · โปรเจกต์นักศึกษา ไม่ใช่เว็บไซต์ทางการของมหาวิทยาลัยมหิดล
      </footer>
    </>
  );
}
