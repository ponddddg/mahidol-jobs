import Link from "next/link";
import { Suspense } from "react";
import { JobCard, JobCardSkeleton } from "@/components/job-card";
import { CATEGORY_ICON, CATEGORY_LABEL } from "@/lib/labels";
import { searchOpenJobs } from "@/lib/queries";
import type { JobCategory } from "@/lib/types";

export default function Home() {
  return (
    <div className="space-y-12">
      <section className="overflow-hidden rounded-2xl bg-gradient-to-br from-brand-700 via-brand-600 to-brand-900 px-8 py-14 text-white">
        <p className="text-sm font-medium text-gold-400">สำหรับนักศึกษาและบุคลากรมหาวิทยาลัยมหิดล ศาลายา</p>
        <h1 className="mt-2 max-w-2xl text-3xl font-bold leading-tight sm:text-4xl">
          หางานอาสา TA พิธีกร และงานในมหาลัย ได้ในที่เดียว
        </h1>
        <p className="mt-3 max-w-xl text-brand-100">
          ได้ทั้งประสบการณ์ ชั่วโมงกิจกรรม และรายได้เสริม — สมัครง่ายด้วยอีเมลมหิดล
        </p>
        <form action="/jobs" className="mt-8 flex max-w-xl gap-2">
          <input name="q" placeholder="ค้นหา เช่น TA, ค่ายอาสา, พิธีกร..." className="input flex-1 border-0 py-3 text-slate-900" />
          <button className="btn bg-gold-400 px-6 text-brand-900 hover:bg-gold-500">ค้นหา</button>
        </form>
      </section>

      <section>
        <h2 className="mb-4 text-lg font-semibold">เลือกตามประเภทงาน</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {(Object.keys(CATEGORY_LABEL) as JobCategory[]).map((c) => (
            <Link key={c} href={`/jobs?category=${c}`} className="card flex flex-col items-center gap-2 p-4 text-center text-sm font-medium hover:border-brand-500">
              <span className="text-2xl">{CATEGORY_ICON[c]}</span>
              {CATEGORY_LABEL[c]}
            </Link>
          ))}
        </div>
      </section>

      <section>
        <div className="mb-4 flex items-baseline justify-between">
          <h2 className="text-lg font-semibold">งานล่าสุด</h2>
          <Link href="/jobs" className="text-sm font-medium text-brand-600 hover:underline">ดูทั้งหมด →</Link>
        </div>
        <Suspense fallback={<Grid>{Array.from({ length: 6 }, (_, i) => <JobCardSkeleton key={i} />)}</Grid>}>
          <LatestJobs />
        </Suspense>
      </section>
    </div>
  );
}

async function LatestJobs() {
  const jobs = await searchOpenJobs({}, 6);
  if (!jobs.length) return <p className="text-sm text-slate-500">ยังไม่มีประกาศงานในขณะนี้</p>;
  return <Grid>{jobs.map((j) => <JobCard key={j.id} job={j} />)}</Grid>;
}

function Grid({ children }: { children: React.ReactNode }) {
  return <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{children}</div>;
}
