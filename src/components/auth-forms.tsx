"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { signIn, signUp } from "@/app/actions/auth";
import { FormMessage, SubmitButton } from "./form-bits";

export function LoginForm({ next, notice }: { next: string; notice?: string }) {
  const [state, action] = useActionState(signIn, notice ? { error: notice } : undefined);
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="next" value={next} />
      <div>
        <label htmlFor="email" className="label">อีเมลมหิดล</label>
        <input id="email" name="email" type="email" required autoComplete="email" className="input" placeholder="name@student.mahidol.ac.th" />
      </div>
      <div>
        <label htmlFor="password" className="label">รหัสผ่าน</label>
        <input id="password" name="password" type="password" required autoComplete="current-password" className="input" />
      </div>
      <FormMessage state={state} />
      <SubmitButton pendingText="กำลังเข้าสู่ระบบ..." className="btn-primary w-full">เข้าสู่ระบบ</SubmitButton>
      <p className="text-center text-sm text-slate-500">
        ยังไม่มีบัญชี? <Link href="/signup" className="font-medium text-brand-600 hover:underline">สมัครสมาชิก</Link>
      </p>
    </form>
  );
}

export function SignupForm() {
  const [state, action] = useActionState(signUp, undefined);
  const [role, setRole] = useState<"student" | "poster">("student");
  if (state?.ok) return <FormMessage state={state} />;

  return (
    <form action={action} className="space-y-4">
      <fieldset>
        <legend className="label">ฉันต้องการ...</legend>
        <div className="grid grid-cols-2 gap-2">
          {([
            ["student", "🎓 หางานทำ", "นักศึกษาที่อยากสมัครงาน"],
            ["poster", "📢 ลงประกาศงาน", "อาจารย์ คณะ ชมรม หน่วยงาน"],
          ] as const).map(([value, title, sub]) => (
            <label
              key={value}
              className={`cursor-pointer rounded-lg border p-3 text-sm ${role === value ? "border-brand-500 bg-brand-50" : "border-slate-300"}`}
            >
              <input type="radio" name="role" value={value} checked={role === value} onChange={() => setRole(value)} className="sr-only" />
              <span className="block font-semibold">{title}</span>
              <span className="text-xs text-slate-500">{sub}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <div>
        <label htmlFor="full_name" className="label">{role === "poster" ? "ชื่อผู้ติดต่อ" : "ชื่อ-นามสกุล"}</label>
        <input id="full_name" name="full_name" required maxLength={120} className="input" />
      </div>
      <div>
        <label htmlFor="faculty" className="label">คณะ / หน่วยงาน</label>
        <input id="faculty" name="faculty" maxLength={120} className="input" placeholder="เช่น คณะ ICT" />
      </div>
      <div>
        <label htmlFor="email" className="label">อีเมลมหิดล</label>
        <input id="email" name="email" type="email" required autoComplete="email" className="input" placeholder="name@student.mahidol.ac.th" />
      </div>
      <div>
        <label htmlFor="password" className="label">รหัสผ่าน (อย่างน้อย 8 ตัว)</label>
        <input id="password" name="password" type="password" required minLength={8} autoComplete="new-password" className="input" />
      </div>
      <FormMessage state={state} />
      <SubmitButton pendingText="กำลังสมัคร..." className="btn-primary w-full">สมัครสมาชิก</SubmitButton>
      <p className="text-center text-sm text-slate-500">
        มีบัญชีแล้ว? <Link href="/login" className="font-medium text-brand-600 hover:underline">เข้าสู่ระบบ</Link>
      </p>
    </form>
  );
}
