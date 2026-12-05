import type { Metadata } from "next";
import { createJob } from "@/app/actions/jobs";
import { JobForm } from "@/components/job-form";

export const metadata: Metadata = { title: "ลงประกาศงาน" };

export default function NewJobPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <h1 className="text-2xl font-bold">ลงประกาศงานใหม่</h1>
      <p className="text-sm text-slate-500">ประกาศจะแสดงต่อสาธารณะหลังผู้ดูแลระบบอนุมัติ</p>
      <JobForm action={createJob} submitLabel="ส่งประกาศเพื่อรออนุมัติ" />
    </div>
  );
}
