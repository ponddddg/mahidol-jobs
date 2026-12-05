"use server";

import { revalidatePath } from "next/cache";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { ActionState } from "@/lib/types";

export async function updateProfile(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const profile = await requireProfile();
  const s = (k: string, max: number) => String(fd.get(k) ?? "").trim().slice(0, max) || null;
  const full_name = s("full_name", 120);
  if (!full_name) return { error: "กรอกชื่อ-นามสกุล" };

  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({
      full_name,
      faculty: s("faculty", 120),
      student_id: s("student_id", 20),
      phone: s("phone", 30),
      bio: s("bio", 1000),
    })
    .eq("id", profile.id);
  if (error) return { error: error.message };
  revalidatePath("/", "layout");
  return { ok: "บันทึกโปรไฟล์แล้ว" };
}
