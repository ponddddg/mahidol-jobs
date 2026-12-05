"use server";

import { revalidatePath } from "next/cache";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { ActionState, ApplicationStatus } from "@/lib/types";

export async function applyToJob(jobId: string, _prev: ActionState, fd: FormData): Promise<ActionState> {
  const profile = await requireProfile(["student"]);
  const message = String(fd.get("message") ?? "").trim().slice(0, 2000) || null;

  const supabase = await createClient();
  // If the user withdrew earlier, re-open that application instead of inserting a duplicate.
  const { data: existing } = await supabase
    .from("applications")
    .select("id, status")
    .eq("job_id", jobId)
    .eq("applicant_id", profile.id)
    .maybeSingle();

  const { error } = existing
    ? await supabase.from("applications").update({ status: "pending", message }).eq("id", existing.id)
    : await supabase.from("applications").insert({ job_id: jobId, applicant_id: profile.id, message });

  if (error) {
    if (error.code === "23505") return { error: "คุณสมัครงานนี้ไปแล้ว" };
    return { error: error.message };
  }
  revalidatePath(`/jobs/${jobId}`);
  revalidatePath("/me/applications");
  return { ok: "ส่งใบสมัครเรียบร้อย! ติดตามสถานะได้ที่หน้า “ใบสมัครของฉัน”" };
}

export async function withdrawApplication(applicationId: string) {
  await requireProfile(["student"]);
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("applications")
    .update({ status: "withdrawn" })
    .eq("id", applicationId)
    .select("job_id")
    .single();
  if (error) throw new Error(error.message);
  revalidatePath("/me/applications");
  revalidatePath(`/jobs/${data.job_id}`);
}

/** Job owner accepts / rejects / resets an applicant. */
export async function setApplicationStatus(
  applicationId: string,
  status: Extract<ApplicationStatus, "accepted" | "rejected" | "pending">,
): Promise<ActionState> {
  await requireProfile(["poster"]);
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("applications")
    .update({ status })
    .eq("id", applicationId)
    .select("job_id")
    .single();
  if (error) return { error: error.message };
  revalidatePath(`/dashboard/jobs/${data.job_id}`);
  return { ok: "บันทึกแล้ว" };
}
