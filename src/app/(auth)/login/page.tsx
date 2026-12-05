import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "@/components/auth-forms";

export const metadata: Metadata = { title: "เข้าสู่ระบบ" };

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <div className="card p-8">
      <h1 className="text-2xl font-bold">ยินดีต้อนรับ 👋</h1>
      <p className="mb-6 mt-1 text-sm text-slate-500">เข้าสู่ระบบด้วยอีเมลมหิดลเพื่อเริ่มใช้งาน</p>
      <Suspense>
        <Form sp={searchParams} />
      </Suspense>
    </div>
  );
}

async function Form({ sp }: { sp: PageProps<"/login">["searchParams"] }) {
  const { next, error } = await sp;
  const n = typeof next === "string" && next.startsWith("/") && !next.startsWith("//") ? next : "/";
  return (
    <>
      {n !== "/" && (
        <p className="mb-4 rounded-lg bg-brand-50 px-3 py-2 text-sm text-brand-700">กรุณาเข้าสู่ระบบก่อนใช้งาน</p>
      )}
      <LoginForm next={n} notice={error === "confirm" ? "ลิงก์ยืนยันไม่ถูกต้องหรือหมดอายุ" : undefined} />
    </>
  );
}
