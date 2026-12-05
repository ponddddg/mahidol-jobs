import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { JobCard, JobCardSkeleton } from "@/components/job-card";
import { CATEGORY_LABEL, COMPENSATION_LABEL } from "@/lib/labels";
import { searchOpenJobs, type JobFilters } from "@/lib/queries";

export const metadata: Metadata = { title: "ค้นหางาน" };

export default function JobsPage({ searchParams }: PageProps<"/jobs">) {
  const filters = searchParams.then((sp) => {
    const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || undefined;
    return { q: one(sp.q), category: one(sp.category), comp: one(sp.comp), sort: one(sp.sort) };
  });
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">ค้นหางาน</h1>
      <Suspense fallback={<div className="card h-32 animate-pulse" />}>
        <FilterForm filters={filters} />
      </Suspense>
      <Suspense
        fallback={
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }, (_, i) => <JobCardSkeleton key={i} />)}
          </div>
        }
      >
        <Results filters={filters} />
      </Suspense>
    </div>
  );
}

async function FilterForm({ filters }: { filters: Promise<JobFilters> }) {
  const f = await filters;
  const select = (name: keyof JobFilters, placeholder: string, options: Record<string, string>) => (
    <select name={name} defaultValue={f[name] ?? ""} className="input">
      <option value="">{placeholder}</option>
      {Object.entries(options).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
    </select>
  );
  return (
    <form className="card grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-5">
      <input name="q" defaultValue={f.q} placeholder="ค้นหาชื่องาน / หน่วยงาน" className="input lg:col-span-2" />
      {select("category", "ทุกประเภท", CATEGORY_LABEL)}
      {select("comp", "ค่าตอบแทนทุกแบบ", COMPENSATION_LABEL)}
      {select("sort", "ใหม่ล่าสุด", { deadline: "ใกล้ปิดรับก่อน" })}
      <div className="flex gap-2 sm:col-span-2 lg:col-span-5 lg:justify-end">
        <Link href="/jobs" className="btn-outline">ล้างตัวกรอง</Link>
        <button className="btn-primary">ค้นหา</button>
      </div>
    </form>
  );
}

async function Results({ filters }: { filters: Promise<JobFilters> }) {
  const jobs = await searchOpenJobs(await filters);
  if (!jobs.length) {
    return (
      <div className="card p-10 text-center text-slate-500">
        <p className="text-3xl">🔍</p>
        <p className="mt-2">ไม่พบงานที่ตรงกับเงื่อนไข ลองเปลี่ยนตัวกรองดูนะ</p>
      </div>
    );
  }
  return (
    <>
      <p className="text-sm text-slate-500">พบ {jobs.length} งาน</p>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {jobs.map((j) => <JobCard key={j.id} job={j} />)}
      </div>
    </>
  );
}
