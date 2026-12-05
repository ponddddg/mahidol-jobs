import type { Metadata } from "next";
import { SignupForm } from "@/components/auth-forms";

export const metadata: Metadata = { title: "สมัครสมาชิก" };

export default function SignupPage() {
  return (
    <div className="card p-8">
      <h1 className="text-2xl font-bold">สมัครสมาชิก</h1>
      <p className="mb-6 mt-1 text-sm text-slate-500">ใช้ได้เฉพาะอีเมล @student.mahidol.ac.th และ @mahidol.ac.th</p>
      <SignupForm />
    </div>
  );
}
