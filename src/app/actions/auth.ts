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

  const origin = await siteOrigin();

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

async function siteOrigin() {
  const h = await headers();
  return process.env.NEXT_PUBLIC_SITE_URL ?? h.get("origin") ?? "http://localhost:3000";
}

/** Sends a password-reset link. Always answers the same way so the form
 *  cannot be used to find out which e-mails have accounts. */
export async function requestPasswordReset(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "กรอกอีเมลให้ถูกต้อง" };

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${await siteOrigin()}/auth/reset`,
  });
  if (error?.code === "over_email_send_rate_limit" || error?.status === 429) {
    return { error: "ส่งอีเมลบ่อยเกินไป กรุณารอสักครู่แล้วลองใหม่" };
  }
  return {
    ok: `ถ้า ${email} มีบัญชีอยู่ในระบบ เราได้ส่งลิงก์ตั้งรหัสผ่านใหม่ไปแล้ว กรุณาเช็กกล่องจดหมาย (รวมถึง Spam) และเปิดลิงก์ในเบราว์เซอร์นี้`,
  };
}

/** Sets a new password for the user signed in through the reset link. */
export async function updatePassword(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");
  if (password.length < 8) return { error: "รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร" };
  if (password !== confirm) return { error: "รหัสผ่านทั้งสองช่องไม่ตรงกัน" };

  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims) return { error: "ลิงก์หมดอายุแล้ว กรุณาขอลิงก์ตั้งรหัสผ่านใหม่อีกครั้ง" };

  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    if (error.code === "same_password") return { error: "รหัสผ่านใหม่ต้องไม่ซ้ำกับรหัสเดิม" };
    if (error.code === "weak_password") return { error: "รหัสผ่านง่ายเกินไป ลองใช้รหัสที่ยาวขึ้นหรือผสมตัวเลข/สัญลักษณ์" };
    return { error: "ตั้งรหัสผ่านไม่สำเร็จ: " + error.message };
  }
  redirect("/"); // the proxy forwards each role to its own home
}
