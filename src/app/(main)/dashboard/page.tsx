import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { JobStatusBadge } from "@/components/badge";
import { requireProfile } from "@/lib/auth";
import { CATEGORY_LABEL, fmtDate } from "@/lib/labels";
import { createClient } from "@/lib/supabase/server";
import type { ApplicationStatus, Job } from "@/lib/types";

export const metadata: Metadata = { title: "ประกาศของฉัน" };

export default function DashboardPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">ประกาศของฉัน</h1>
        <Link href="/dashboard/jobs/new" className="btn-primary">+ ลงประกาศงานใหม่</Link>
      </div>
      <Suspense fallback={<div className="card h-48 animate-pulse" />}>
        <JobTable />
      </Suspense>
    </div>
  );
}

type Row = Job & { applications: { status: ApplicationStatus }[] };

async function JobTable() {
  const profile = await requireProfile(["poster"]);
  const supabase = await createClient();
  const { data } = await supabase
    .from("jobs")
    .select("*, applications(status)")
    .eq("poster_id", profile.id)
    .order("created_at", { ascending: false });
  const jobs = (data ?? []) as Row[];

  if (!jobs.length) {
    return <div className="card p-10 text-center text-slate-500">ยังไม่มีประกาศ เริ่มลงประกาศงานแรกได้เลย</div>;
  }
  return (
    <div className="card overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-slate-200 bg-slate-50 text-xs text-slate-500">
          <tr>
            <th className="px-4 py-3">งาน</th>
            <th className="px-4 py-3">สถานะ</th>
            <th className="px-4 py-3">ผู้สมัคร</th>
            <th className="px-4 py-3">รับแล้ว</th>
            <th className="px-4 py-3">ปิดรับ</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {jobs.map((j) => {
            const active = j.applications.filter((a) => a.status !== "withdrawn");
            const pending = active.filter((a) => a.status === "pending").length;
            const accepted = active.filter((a) => a.status === "accepted").length;
            return (
              <tr key={j.id} className="hover:bg-slate-50">
                <td className="px-4 py-3">
                  <Link href={`/dashboard/jobs/${j.id}`} className="font-medium text-brand-700 hover:underline">{j.title}</Link>
                  <p className="text-xs text-slate-500">{CATEGORY_LABEL[j.category]}</p>
                </td>
                <td className="px-4 py-3"><JobStatusBadge status={j.status} /></td>
                <td className="px-4 py-3">
                  {active.length}
                  {pending > 0 && <span className="ml-2 rounded-full bg-amber-100 px-2 text-xs text-amber-800">ใหม่ {pending}</span>}
                </td>
                <td className="px-4 py-3">{accepted}/{j.slots}</td>
                <td className="px-4 py-3">{fmtDate(j.apply_deadline)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
