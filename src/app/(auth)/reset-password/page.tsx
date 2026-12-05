import type { Metadata } from "next";
import { Suspense } from "react";
import { ResetPasswordForm } from "@/components/auth-forms";
import { requireProfile } from "@/lib/auth";

export const metadata: Metadata = { title: "ตั้งรหัสผ่านใหม่" };

/** Reached from the reset e-mail via /auth/reset, which signs the user in. */
export default function ResetPasswordPage() {
  return (
    <div className="card p-8">
      <h1 className="text-2xl font-bold">ตั้งรหัสผ่านใหม่</h1>
      <Suspense fallback={<div className="mt-6 h-48 animate-pulse rounded-lg bg-slate-100" />}>
        <Loader />
      </Suspense>
    </div>
  );
}

async function Loader() {
  const profile = await requireProfile();
  return (
    <>
      <p className="mb-6 mt-1 text-sm text-slate-500">สำหรับบัญชี {profile.email}</p>
      <ResetPasswordForm email={profile.email} />
    </>
  );
}
