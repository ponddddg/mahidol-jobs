import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { withdrawApplication } from "@/app/actions/applications";
import { AppStatusBadge, JobStatusBadge, Pill } from "@/components/badge";
import { getCurrentProfile } from "@/lib/auth";
import {
  CAMPUS_NAME, CATEGORY_ICON, CATEGORY_LABEL, compensationText, dateRangeText, fmtDateTime,
} from "@/lib/labels";
import { createClient } from "@/lib/supabase/server";
import type { Application, Job } from "@/lib/types";
import { ApplyForm } from "./apply-form";

export default function JobPage({ params }: PageProps<"/jobs/[id]">) {
  return (
    <Suspense fallback={<div className="card h-96 animate-pulse" />}>
      <JobDetail id={params.then((p) => p.id)} />
    </Suspense>
  );
}

async function JobDetail({ id: idPromise }: { id: Promise<string> }) {
  const id = await idPromise;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();

  const supabase = await createClient();
  const [{ data: job }, { data: accepted }, profile] = await Promise.all([
    supabase.from("jobs").select("*").eq("id", id).maybeSingle<Job>(),
    supabase.rpc("job_accepted_count", { j: id }),
    getCurrentProfile(),
  ]);
  if (!job) notFound();

  const rows: [string, React.ReactNode][] = [
    ["หน่วยงาน/ผู้จัด", job.organizer],
    ["ประเภท", `${CATEGORY_ICON[job.category]} ${CATEGORY_LABEL[job.category]}`],
    ["สถานที่", job.location_detail ? `${job.location_detail} · ${CAMPUS_NAME}` : CAMPUS_NAME],
    ["ค่าตอบแทน", <span key="c" className="font-semibold text-emerald-700">{compensationText(job)}</span>],
    ["วันที่ทำงาน", dateRangeText(job.start_at, job.end_at)],
    ["ปิดรับสมัคร", fmtDateTime(job.apply_deadline)],
    ["จำนวนที่รับ", `${job.slots} คน (รับแล้ว ${accepted ?? 0})`],
    ["ติดต่อ", job.contact ?? "-"],
  ];

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <article className="card space-y-6 p-6 lg:col-span-2">
        <header>
          <div className="flex flex-wrap gap-2">
            <Pill tone="bg-brand-50 text-brand-700">{CATEGORY_LABEL[job.category]}</Pill>
            {job.status !== "open" && <JobStatusBadge status={job.status} />}
          </div>
          <h1 className="mt-3 text-2xl font-bold">{job.title}</h1>
          <p className="text-slate-500">{job.organizer}</p>
        </header>
        <Section title="รายละเอียดงาน">{job.description}</Section>
        {job.requirements && <Section title="คุณสมบัติ">{job.requirements}</Section>}
      </article>

      <aside className="space-y-4">
        <div className="card p-5">
          <dl className="space-y-3 text-sm">
            {rows.map(([k, v]) => (
              <div key={k}>
                <dt className="text-xs text-slate-500">{k}</dt>
                <dd className="mt-0.5">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
        {profile?.role !== "admin" && <ApplyPanel job={job} profileId={profile?.id ?? null} />}
      </aside>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="mb-2 font-semibold">{title}</h2>
      <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700">{children}</p>
    </section>
  );
}

async function ApplyPanel({ job, profileId }: { job: Job; profileId: string | null }) {
  const box = (children: React.ReactNode) => <div className="card space-y-3 p-5">{children}</div>;

  if (!profileId) {
    return box(
      <>
        <p className="text-sm text-slate-600">เข้าสู่ระบบด้วยอีเมลมหิดลเพื่อสมัครงานนี้</p>
        <Link href={`/login?next=/jobs/${job.id}`} className="btn-primary w-full">เข้าสู่ระบบเพื่อสมัคร</Link>
      </>,
    );
  }
  if (job.poster_id === profileId) {
    return box(
      <>
        <p className="text-sm text-slate-600">นี่คือประกาศของคุณ</p>
        <Link href={`/dashboard/jobs/${job.id}`} className="btn-primary w-full">จัดการผู้สมัคร</Link>
      </>,
    );
  }

  const supabase = await createClient();
  const { data: app } = await supabase
    .from("applications")
    .select("*")
    .eq("job_id", job.id)
    .eq("applicant_id", profileId)
    .maybeSingle<Application>();

  if (app && app.status !== "withdrawn") {
    return box(
      <>
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium">สถานะใบสมัคร</span>
          <AppStatusBadge status={app.status} />
        </div>
        <p className="text-xs text-slate-500">สมัครเมื่อ {fmtDateTime(app.created_at)}</p>
        {app.status === "accepted" && (
          <p className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">
            🎉 ยินดีด้วย! ผู้ประกาศจะติดต่อกลับทาง {job.contact ?? "อีเมล"}
          </p>
        )}
        {(app.status === "pending" || app.status === "accepted") && (
          <form action={withdrawApplication.bind(null, app.id)}>
            <button className="btn-danger w-full">ยกเลิกใบสมัคร</button>
          </form>
        )}
      </>,
    );
  }

  const deadlinePassed = job.apply_deadline && new Date(job.apply_deadline) < new Date();
  if (job.status !== "open" || deadlinePassed) {
    return box(<p className="text-center text-sm text-slate-500">ประกาศนี้ปิดรับสมัครแล้ว</p>);
  }
  return box(<ApplyForm jobId={job.id} reapply={app?.status === "withdrawn"} />);
}
