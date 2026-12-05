import type { Metadata } from "next";
import { Suspense } from "react";
import { reviewJob } from "@/app/actions/jobs";
import { requireProfile } from "@/lib/auth";
import { CATEGORY_LABEL, locationText, compensationText, dateRangeText, fmtDateTime } from "@/lib/labels";
import { createClient } from "@/lib/supabase/server";
import type { Job, Profile } from "@/lib/types";
import { ReviewForm } from "./review-form";

export const metadata: Metadata = { title: "อนุมัติประกาศ" };

export default function AdminPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">ประกาศรออนุมัติ</h1>
      <Suspense fallback={<div className="card h-48 animate-pulse" />}>
        <Queue />
      </Suspense>
    </div>
  );
}

async function Queue() {
  await requireProfile(["admin"]);
  const supabase = await createClient();
  const { data } = await supabase
    .from("jobs")
    .select("*, poster:profiles(full_name, email, faculty)")
    .eq("status", "pending")
    .order("created_at", { ascending: true });
  const jobs = (data ?? []) as (Job & { poster: Pick<Profile, "full_name" | "email" | "faculty"> | null })[];

  if (!jobs.length) return <div className="card p-10 text-center text-slate-500">ไม่มีประกาศรออนุมัติ 🎉</div>;

  return (
    <ul className="space-y-4">
      {jobs.map((j) => (
        <li key={j.id} className="card space-y-3 p-6">
          <div>
            <h2 className="text-lg font-semibold">{j.title}</h2>
            <p className="text-sm text-slate-500">
              {j.organizer} · {CATEGORY_LABEL[j.category]} · {locationText(j)} · {compensationText(j)} · รับ {j.slots} คน
            </p>
            <p className="text-sm text-slate-500">🗓 {dateRangeText(j.start_at, j.end_at)} · ส่งเมื่อ {fmtDateTime(j.created_at)}</p>
            <p className="text-sm text-slate-500">
              ผู้ประกาศ: {j.poster?.full_name} ({j.poster?.email}){j.poster?.faculty ? ` · ${j.poster.faculty}` : ""}
            </p>
          </div>
          <p className="whitespace-pre-line rounded-lg bg-slate-50 p-3 text-sm">{j.description}</p>
          <ReviewForm action={reviewJob.bind(null, j.id)} title={j.title} />
        </li>
      ))}
    </ul>
  );
}
