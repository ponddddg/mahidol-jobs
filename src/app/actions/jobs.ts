"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { canPost, requireProfile } from "@/lib/auth";
import { CATEGORY_LABEL, COMPENSATION_LABEL } from "@/lib/labels";
import { createClient } from "@/lib/supabase/server";
import type { ActionState, CompensationType, JobCategory } from "@/lib/types";

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const optStr = (fd: FormData, k: string) => str(fd, k) || null;
const optNum = (fd: FormData, k: string) => {
  const v = str(fd, k);
  return v === "" ? null : Number(v);
};
/** <input type="datetime-local"> has no zone; the site runs on Bangkok time. */
const optDate = (fd: FormData, k: string) => {
  const v = str(fd, k);
  return v ? new Date(`${v}:00+07:00`).toISOString() : null;
};

function parseJob(fd: FormData) {
  const category = str(fd, "category") as JobCategory;
  const compensation_type = str(fd, "compensation_type") as CompensationType;

  const job = {
    title: str(fd, "title"),
    organizer: str(fd, "organizer"),
    description: str(fd, "description"),
    requirements: optStr(fd, "requirements"),
    category,
    location_detail: optStr(fd, "location_detail"),
    compensation_type,
    pay_amount: compensation_type === "paid" ? optNum(fd, "pay_amount") : null,
    pay_unit: compensation_type === "paid" ? optStr(fd, "pay_unit") : null,
    activity_hours: compensation_type === "activity_hours" ? optNum(fd, "activity_hours") : null,
    slots: optNum(fd, "slots") ?? 1,
    start_at: optDate(fd, "start_at"),
    end_at: optDate(fd, "end_at"),
    apply_deadline: optDate(fd, "apply_deadline"),
    contact: optStr(fd, "contact"),
  };

  if (job.title.length < 3) return { error: "ชื่องานต้องยาวอย่างน้อย 3 ตัวอักษร" };
  if (!job.organizer) return { error: "กรอกชื่อหน่วยงาน/ผู้จัด" };
  if (job.description.length < 10) return { error: "รายละเอียดงานต้องยาวอย่างน้อย 10 ตัวอักษร" };
  if (!(category in CATEGORY_LABEL)) return { error: "เลือกประเภทงาน" };
  if (!(compensation_type in COMPENSATION_LABEL)) return { error: "เลือกรูปแบบค่าตอบแทน" };
  if (compensation_type === "paid" && (job.pay_amount == null || !(job.pay_amount >= 0)))
    return { error: "กรอกจำนวนค่าตอบแทน" };
  if (compensation_type === "activity_hours" && (job.activity_hours == null || !(job.activity_hours >= 0)))
    return { error: "กรอกจำนวนชั่วโมงกิจกรรม" };
  if (!Number.isInteger(job.slots) || job.slots < 1) return { error: "จำนวนที่รับต้องเป็นจำนวนเต็มตั้งแต่ 1 ขึ้นไป" };
  if (job.start_at && job.end_at && job.end_at < job.start_at) return { error: "วันสิ้นสุดต้องไม่ก่อนวันเริ่ม" };
  return { job };
}

export async function createJob(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const profile = await requireProfile(["poster"]);
  if (!canPost(profile)) return { error: "บัญชีนี้ไม่มีสิทธิ์ลงประกาศ" };

  const parsed = parseJob(fd);
  if ("error" in parsed) return { error: parsed.error };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("jobs")
    .insert({ ...parsed.job, poster_id: profile.id })
    .select("id")
    .single();
  if (error) return { error: error.message };

  revalidatePath("/dashboard");
  redirect(`/dashboard/jobs/${data.id}?created=1`);
}

export async function updateJob(jobId: string, _prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireProfile(["poster"]);
  const parsed = parseJob(fd);
  if ("error" in parsed) return { error: parsed.error };

  const supabase = await createClient();
  const { data, error } = await supabase.from("jobs").update(parsed.job).eq("id", jobId).select("id");
  if (error) return { error: error.message };
  if (!data?.length) return { error: "ไม่พบประกาศ หรือไม่มีสิทธิ์แก้ไข" };

  revalidatePath(`/jobs/${jobId}`);
  redirect(`/dashboard/jobs/${jobId}`);
}

/** Owner toggles open <-> closed. */
export async function setJobOpen(jobId: string, open: boolean) {
  await requireProfile(["poster"]);
  const supabase = await createClient();
  const { error } = await supabase
    .from("jobs")
    .update({ status: open ? "open" : "closed" })
    .eq("id", jobId);
  if (error) throw new Error(error.message);
  revalidatePath(`/dashboard/jobs/${jobId}`);
  revalidatePath(`/jobs/${jobId}`);
}

export async function deleteJob(jobId: string) {
  await requireProfile(["poster"]);
  const supabase = await createClient();
  const { error } = await supabase.from("jobs").delete().eq("id", jobId);
  if (error) throw new Error(error.message);
  revalidatePath("/dashboard");
  redirect("/dashboard");
}

/** Admin approves or rejects a pending job. */
export async function reviewJob(jobId: string, fd: FormData) {
  await requireProfile(["admin"]);
  const decision = fd.get("decision") === "approve" ? "open" : "rejected";
  const reason = String(fd.get("reason") ?? "").trim() || null;

  const supabase = await createClient();
  const { error } = await supabase
    .from("jobs")
    .update({ status: decision, reject_reason: decision === "rejected" ? reason : null })
    .eq("id", jobId);
  if (error) throw new Error(error.message);
  revalidatePath("/admin");
  revalidatePath("/jobs");
}
