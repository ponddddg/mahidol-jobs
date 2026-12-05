"use client";

import { useActionState } from "react";
import { updateProfile } from "@/app/actions/profile";
import { FormMessage, SubmitButton } from "@/components/form-bits";
import type { Profile } from "@/lib/types";

const ROLE: Record<Profile["role"], string> = { student: "นักศึกษา", poster: "ผู้ประกาศงาน", admin: "ผู้ดูแลระบบ" };

export function ProfileForm({ profile }: { profile: Profile }) {
  const [state, action] = useActionState(updateProfile, undefined);
  const field = (name: keyof Profile, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div>
      <label htmlFor={name} className="label">{label}</label>
      <input id={name} name={name} defaultValue={(profile[name] as string) ?? ""} className="input" {...props} />
    </div>
  );
  return (
    <form action={action} className="space-y-4">
      <p className="text-sm text-slate-500">
        {profile.email} · <span className="font-medium text-brand-700">{ROLE[profile.role]}</span>
      </p>
      {field("full_name", "ชื่อ-นามสกุล", { required: true, maxLength: 120 })}
      {field("faculty", "คณะ / หน่วยงาน", { maxLength: 120 })}
      <div className="grid gap-4 sm:grid-cols-2">
        {field("student_id", "รหัสนักศึกษา", { maxLength: 20 })}
        {field("phone", "เบอร์โทร", { maxLength: 30, type: "tel" })}
      </div>
      <div>
        <label htmlFor="bio" className="label">แนะนำตัว / ประสบการณ์</label>
        <textarea id="bio" name="bio" rows={4} maxLength={1000} defaultValue={profile.bio ?? ""} className="input" />
      </div>
      <p className="text-xs text-slate-500">ข้อมูลนี้จะแสดงให้ผู้ประกาศเห็นเฉพาะงานที่คุณสมัครเท่านั้น</p>
      <FormMessage state={state} />
      <SubmitButton>บันทึก</SubmitButton>
    </form>
  );
}
