import Link from "next/link";
import { CATEGORY_ICON, CATEGORY_LABEL, compensationText, dateRangeText, fmtDate, locationText } from "@/lib/labels";
import type { JobListItem } from "@/lib/queries";
import { Pill } from "./badge";

export function JobCard({ job }: { job: JobListItem }) {
  return (
    <Link href={`/jobs/${job.id}`} className="card group flex flex-col gap-3 p-5 transition hover:border-brand-500 hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <Pill tone="bg-brand-50 text-brand-700">
          {CATEGORY_ICON[job.category]} {CATEGORY_LABEL[job.category]}
        </Pill>
        {job.status === "closed" ? (
          <Pill tone="bg-slate-200 text-slate-600">ปิดรับแล้ว</Pill>
        ) : job.closingSoon ? (
          <Pill tone="bg-rose-100 text-rose-700">ใกล้ปิดรับ</Pill>
        ) : null}
      </div>
      <div>
        <h3 className="font-semibold text-slate-900 group-hover:text-brand-700">{job.title}</h3>
        <p className="mt-0.5 text-sm text-slate-500">{job.organizer}</p>
      </div>
      <dl className="mt-auto grid grid-cols-2 gap-x-3 gap-y-1 text-xs text-slate-600">
        <dt className="sr-only">สถานที่</dt><dd className="truncate">📍 {locationText(job)}</dd>
        <dt className="sr-only">ค่าตอบแทน</dt><dd className="font-medium text-emerald-700">💰 {compensationText(job)}</dd>
        <dt className="sr-only">วันที่</dt><dd>🗓 {dateRangeText(job.start_at, job.end_at)}</dd>
        <dt className="sr-only">ปิดรับ</dt><dd>⏳ ปิดรับ {fmtDate(job.apply_deadline)}</dd>
      </dl>
    </Link>
  );
}

export function JobCardSkeleton() {
  return <div className="card h-44 animate-pulse bg-slate-100" />;
}
