import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { setJobOpen } from "@/app/actions/jobs";
import { AppStatusBadge, JobStatusBadge } from "@/components/badge";
import { requireProfile } from "@/lib/auth";
import { CATEGORY_LABEL, locationText, compensationText, dateRangeText, fmtDateTime } from "@/lib/labels";
import { createClient } from "@/lib/supabase/server";
import type { Application, Job, Profile } from "@/lib/types";
import { ApplicantActions, DeleteJobButton } from "./controls";

export default function ManageJobPage({ params, searchParams }: PageProps<"/dashboard/jobs/[id]">) {
  return (
    <Suspense fallback={<div className="card h-96 animate-pulse" />}>
      <Manage params={params} searchParams={searchParams} />
    </Suspense>
  );
}

type AppRow = Application & { applicant: Profile | null };

async function Manage({ params, searchParams }: Pick<PageProps<"/dashboard/jobs/[id]">, "params" | "searchParams">) {
  const [{ id }, sp, profile] = await Promise.all([params, searchParams, requireProfile(["poster"])]);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();

  const supabase = await createClient();
  const { data: job } = await supabase.from("jobs").select("*").eq("id", id).maybeSingle<Job>();
  if (!job || job.poster_id !== profile.id) notFound();

  const { data } = await supabase
    .from("applications")
    .select("*, applicant:profiles(*)")
    .eq("job_id", id)
    .order("created_at", { ascending: true });
  const apps = (data ?? []) as AppRow[];
  const active = apps.filter((a) => a.status !== "withdrawn");
  const accepted = active.filter((a) => a.status === "accepted").length;

  return (
    <div className="space-y-6">
      {sp.created && (
        <p className="rounded-lg bg-emerald-50 p-4 text-sm text-emerald-800">
          ✅ ส่งประกาศแล้ว! ประกาศจะแสดงบนเว็บหลังผู้ดูแลระบบอนุมัติ
        </p>
      )}
      {job.status === "rejected" && (
        <div className="rounded-lg bg-rose-50 p-4 text-sm text-rose-800">
          ❌ ประกาศนี้ไม่ผ่านการอนุมัติ{job.reject_reason ? `: ${job.reject_reason}` : ""} — แก้ไขแล้วบันทึก เพื่อส่งให้พิจารณาอีกครั้ง
        </div>
      )}

      <div className="card flex flex-wrap items-start gap-4 p-6">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2"><JobStatusBadge status={job.status} /></div>
          <h1 className="mt-2 text-2xl font-bold">{job.title}</h1>
          <p className="text-sm text-slate-500">
            {job.organizer} · {CATEGORY_LABEL[job.category]} · {locationText(job)} · {compensationText(job)}
          </p>
          <p className="text-sm text-slate-500">
            🗓 {dateRangeText(job.start_at, job.end_at)} · ⏳ ปิดรับ {fmtDateTime(job.apply_deadline)}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {(job.status === "open" || job.status === "closed") && (
            <Link href={`/jobs/${job.id}`} className="btn-outline">ดูหน้าประกาศ</Link>
          )}
          <Link href={`/dashboard/jobs/${job.id}/edit`} className="btn-outline">แก้ไข</Link>
          {job.status === "open" && (
            <form action={setJobOpen.bind(null, job.id, false)}><button className="btn-outline">ปิดรับสมัคร</button></form>
          )}
          {job.status === "closed" && (
            <form action={setJobOpen.bind(null, job.id, true)}><button className="btn-outline">เปิดรับสมัครอีกครั้ง</button></form>
          )}
          <DeleteJobButton jobId={job.id} />
        </div>
      </div>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">
          ผู้สมัคร ({active.length}) · รับแล้ว {accepted}/{job.slots}
        </h2>
        {!apps.length && <div className="card p-8 text-center text-sm text-slate-500">ยังไม่มีผู้สมัคร</div>}
        <ul className="space-y-3">
          {apps.map((a) => (
            <li key={a.id} className={`card p-5 ${a.status === "withdrawn" ? "opacity-60" : ""}`}>
              <div className="flex flex-wrap items-start gap-4">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold">{a.applicant?.full_name ?? "ผู้ใช้"}</span>
                    <AppStatusBadge status={a.status} />
                  </div>
                  <p className="text-sm text-slate-500">
                    {[a.applicant?.faculty, a.applicant?.student_id && `รหัส ${a.applicant.student_id}`].filter(Boolean).join(" · ") || "—"}
                  </p>
                  <p className="text-sm text-slate-500">
                    ✉️ {a.applicant?.email}{a.applicant?.phone ? ` · 📞 ${a.applicant.phone}` : ""}
                  </p>
                  {a.message && <p className="mt-2 whitespace-pre-line rounded-lg bg-slate-50 p-3 text-sm">“{a.message}”</p>}
                  {a.applicant?.bio && <p className="mt-2 text-xs text-slate-500">เกี่ยวกับผู้สมัคร: {a.applicant.bio}</p>}
                  <p className="mt-2 text-xs text-slate-400">สมัครเมื่อ {fmtDateTime(a.created_at)}</p>
                </div>
                {a.status !== "withdrawn" && <ApplicantActions applicationId={a.id} status={a.status} />}
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
