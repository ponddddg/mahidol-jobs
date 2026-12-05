"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { ActionState } from "@/lib/types";


function safeNext(next: FormDataEntryValue | null) {
  const n = typeof next === "string" ? next : "";
  // only allow same-site relative paths
  return n.startsWith("/") && !n.startsWith("//") ? n : "/";
}

export async function signIn(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  if (!email || !password) return { error: "กรอกอีเมลและรหัสผ่าน" };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    return {
      error: error.code === "email_not_confirmed"
        ? "ยังไม่ได้ยืนยันอีเมล กรุณาเช็กกล่องจดหมาย"
        : "อีเมลหรือรหัสผ่านไม่ถูกต้อง",
    };
  }
  redirect(safeNext(formData.get("next")));
}

export async function signUp(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const fullName = String(formData.get("full_name") ?? "").trim();
  const faculty = String(formData.get("faculty") ?? "").trim();
  const role = formData.get("role") === "poster" ? "poster" : "student";

  if (!fullName) return { error: "กรอกชื่อ-นามสกุล" };
  // Which e-mails may sign up is decided by the database (allowed domains +
  // per-address exceptions in public.allowed_emails); see handle_new_user().
  if (password.length < 8) return { error: "รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร" };

  const h = await headers();
  const origin = process.env.NEXT_PUBLIC_SITE_URL ?? h.get("origin") ?? "http://localhost:3000";

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: fullName, faculty, role },
      emailRedirectTo: `${origin}/auth/callback`,
    },
  });
  if (error) {
    if (error.code === "user_already_exists") return { error: "อีเมลนี้สมัครไว้แล้ว" };
    if (error.message.includes("มหาวิทยาลัยมหิดล"))
      return { error: "ต้องใช้อีเมลมหิดล (@student.mahidol.ac.th หรือ @mahidol.ac.th)" };
    return { error: "สมัครไม่สำเร็จ: " + error.message };
  }
  if (!data.session) {
    return { ok: "สมัครสำเร็จ! กรุณายืนยันอีเมลจากลิงก์ที่ส่งไปที่ " + email };
  }
  redirect(role === "poster" ? "/dashboard" : "/jobs");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
