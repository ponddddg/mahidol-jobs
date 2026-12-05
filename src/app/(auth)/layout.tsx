import { CATEGORY_ICON, CATEGORY_LABEL } from "@/lib/labels";
import type { JobCategory } from "@/lib/types";

/** Full-screen split layout for the login / sign-up pages (no site nav). */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  const categories: JobCategory[] = ["volunteer", "ta", "mc", "event_staff", "research_assistant"];
  return (
    <div className="grid min-h-screen flex-1 lg:grid-cols-2">
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-brand-700 via-brand-600 to-brand-900 p-12 text-white lg:flex">
        <div className="flex items-center gap-3 text-xl font-bold">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-white/10 text-gold-400">MU</span>
          Jobs
          <span className="rounded-full bg-gold-400/20 px-2 py-0.5 text-xs font-medium text-gold-400">ศาลายา</span>
        </div>
        <div>
          <h1 className="max-w-md text-4xl font-bold leading-tight">
            หางานอาสา TA พิธีกร และงานในมหาลัย ได้ในที่เดียว
          </h1>
          <p className="mt-4 max-w-md text-brand-100">
            สำหรับนักศึกษาและบุคลากรมหาวิทยาลัยมหิดล ศาลายา — ได้ทั้งประสบการณ์ ชั่วโมงกิจกรรม และรายได้เสริม
          </p>
          <ul className="mt-8 flex max-w-md flex-wrap gap-2">
            {categories.map((c) => (
              <li key={c} className="rounded-full bg-white/10 px-3 py-1 text-sm">
                {CATEGORY_ICON[c]} {CATEGORY_LABEL[c]}
              </li>
            ))}
          </ul>
        </div>
        <p className="text-xs text-brand-100/70">โปรเจกต์นักศึกษา ไม่ใช่เว็บไซต์ทางการของมหาวิทยาลัยมหิดล</p>
        <div aria-hidden className="pointer-events-none absolute -right-24 -bottom-24 h-96 w-96 rounded-full bg-gold-400/10 blur-3xl" />
      </aside>

      <main className="flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center justify-center gap-2 text-xl font-bold text-brand-700 lg:hidden">
            <span className="grid h-9 w-9 place-items-center rounded-lg bg-brand-600 text-sm text-gold-400">MU</span>
            Jobs <span className="text-sm font-medium text-gold-500">ศาลายา</span>
          </div>
          {children}
        </div>
      </main>
    </div>
  );
}
