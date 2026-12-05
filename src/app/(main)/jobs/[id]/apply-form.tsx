"use client";

import { useActionState } from "react";
import { applyToJob } from "@/app/actions/applications";
import { FormMessage, SubmitButton } from "@/components/form-bits";

export function ApplyForm({ jobId, reapply }: { jobId: string; reapply: boolean }) {
  const [state, action] = useActionState(applyToJob.bind(null, jobId), undefined);
  return (
    <form action={action} className="space-y-3">
      <h2 className="font-semibold">{reapply ? "สมัครอีกครั้ง" : "สมัครงานนี้"}</h2>
      <div>
        <label htmlFor="message" className="label">ข้อความถึงผู้ประกาศ (ไม่บังคับ)</label>
        <textarea
          id="message"
          name="message"
          rows={4}
          maxLength={2000}
          className="input"
          placeholder="แนะนำตัว ประสบการณ์ หรือช่วงเวลาที่สะดวก"
        />
      </div>
      <p className="text-xs text-slate-500">ผู้ประกาศจะเห็นชื่อ คณะ รหัสนักศึกษา เบอร์โทร และอีเมลในโปรไฟล์ของคุณ</p>
      <FormMessage state={state} />
      <SubmitButton pendingText="กำลังส่ง..." className="btn-primary w-full">ส่งใบสมัคร</SubmitButton>
    </form>
  );
}
