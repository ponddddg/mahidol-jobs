import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { withdrawApplication } from "@/app/actions/applications";
import { AppStatusBadge } from "@/components/badge";
import { requireProfile } from "@/lib/auth";
import { CATEGORY_LABEL, dateRangeText, fmtDate, locationText } from "@/lib/labels";
import { createClient } from "@/lib/supabase/server";
import type { Application, Job } from "@/lib/types";

export const metadata: Metadata = { title: "ใบสมัครของฉัน" };

export default function MyApplicationsPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">ใบสมัครของฉัน</h1>
      <Suspense fallback={<div className="card h-48 animate-pulse" />}>
        <List />
      </Suspense>
    </div>
  );
}

type Row = Application & { job: Pick<Job, "id" | "title" | "organizer" | "category" | "location_detail" | "start_at" | "end_at" | "contact"> | null };

async function List() {
  const profile = await requireProfile(["student"]);
  const supabase = await createClient();
  const { data } = await supabase
    .from("applications")
    .select("*, job:jobs(id, title, organizer, category, location_detail, start_at, end_at, contact)")
    .eq("applicant_id", profile.id)
    .order("created_at", { ascending: false });
  const apps = (data ?? []) as Row[];

  if (!apps.length) {
    return (
      <div className="card p-10 text-center text-slate-500">
        ยังไม่ได้สมัครงานไหนเลย{" "}
        <Link href="/jobs" className="font-medium text-brand-600 hover:underline">ไปหางานกัน →</Link>
      </div>
    );
  }

  return (
    <ul className="space-y-3">
      {apps.map((a) => (
        <li key={a.id} className="card flex flex-wrap items-center gap-4 p-5">
          <div className="min-w-0 flex-1">
            {a.job ? (
              <Link href={`/jobs/${a.job.id}`} className="font-semibold hover:text-brand-700">{a.job.title}</Link>
            ) : (
              <span className="font-semibold text-slate-400">(ประกาศถูกลบแล้ว)</span>
            )}
            {a.job && (
              <p className="text-sm text-slate-500">
                {a.job.organizer} · {CATEGORY_LABEL[a.job.category]} · {locationText(a.job)} · {dateRangeText(a.job.start_at, a.job.end_at)}
              </p>
            )}
            <p className="mt-1 text-xs text-slate-400">สมัครเมื่อ {fmtDate(a.created_at)}</p>
            {a.status === "accepted" && a.job?.contact && (
              <p className="mt-2 text-sm text-emerald-700">🎉 ได้รับคัดเลือก! ติดต่อ: {a.job.contact}</p>
            )}
          </div>
          <AppStatusBadge status={a.status} />
          {(a.status === "pending" || a.status === "accepted") && (
            <form action={withdrawApplication.bind(null, a.id)}>
              <button className="btn-danger">ยกเลิก</button>
            </form>
          )}
        </li>
      ))}
    </ul>
  );
}
