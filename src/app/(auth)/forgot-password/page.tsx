import type { Metadata } from "next";
import { Suspense } from "react";
import { ForgotPasswordForm } from "@/components/auth-forms";

export const metadata: Metadata = { title: "ลืมรหัสผ่าน" };

export default function ForgotPasswordPage({ searchParams }: PageProps<"/forgot-password">) {
  return (
    <div className="card p-8">
      <h1 className="text-2xl font-bold">ลืมรหัสผ่าน 🔑</h1>
      <p className="mb-6 mt-1 text-sm text-slate-500">กรอกอีเมลที่ใช้สมัคร เราจะส่งลิงก์สำหรับตั้งรหัสผ่านใหม่ให้</p>
      <Suspense fallback={<ForgotPasswordForm />}>
        <Form sp={searchParams} />
      </Suspense>
    </div>
  );
}

async function Form({ sp }: { sp: PageProps<"/forgot-password">["searchParams"] }) {
  const { error } = await sp;
  return (
    <ForgotPasswordForm
      notice={error === "expired" ? "ลิงก์ตั้งรหัสผ่านไม่ถูกต้องหรือหมดอายุ กรุณาขอลิงก์ใหม่ (และเปิดในเบราว์เซอร์เดียวกับที่ขอ)" : undefined}
    />
  );
}
