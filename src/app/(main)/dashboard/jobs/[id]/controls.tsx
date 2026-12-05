"use client";

import { useState, useTransition } from "react";
import { setApplicationStatus } from "@/app/actions/applications";
import { deleteJob } from "@/app/actions/jobs";
import type { ActionState, ApplicationStatus } from "@/lib/types";

export function ApplicantActions({ applicationId, status }: { applicationId: string; status: ApplicationStatus }) {
  const [pending, start] = useTransition();
  const [result, setResult] = useState<ActionState>();
  const set = (s: "accepted" | "rejected" | "pending") =>
    start(async () => setResult(await setApplicationStatus(applicationId, s)));

  return (
    <div className="flex flex-col items-end gap-2">
      <div className="flex gap-2">
        {status !== "accepted" && (
          <button disabled={pending} onClick={() => set("accepted")} className="btn bg-emerald-600 text-white hover:bg-emerald-700">
            รับ
          </button>
        )}
        {status !== "rejected" && (
          <button disabled={pending} onClick={() => set("rejected")} className="btn-danger">
            ไม่รับ
          </button>
        )}
        {status !== "pending" && (
          <button disabled={pending} onClick={() => set("pending")} className="btn-outline">
            ย้อนกลับ
          </button>
        )}
      </div>
      {result?.error && <p className="max-w-56 text-right text-xs text-rose-600">{result.error}</p>}
    </div>
  );
}

export function DeleteJobButton({ jobId }: { jobId: string }) {
  const [confirming, setConfirming] = useState(false);
  const [pending, start] = useTransition();
  if (!confirming) {
    return <button onClick={() => setConfirming(true)} className="btn-danger">ลบ</button>;
  }
  return (
    <span className="flex gap-2">
      <button disabled={pending} onClick={() => start(() => deleteJob(jobId))} className="btn bg-rose-600 text-white hover:bg-rose-700">
        {pending ? "กำลังลบ..." : "ยืนยันลบ (ใบสมัครจะหายด้วย)"}
      </button>
      <button onClick={() => setConfirming(false)} className="btn-outline">ยกเลิก</button>
    </span>
  );
}
