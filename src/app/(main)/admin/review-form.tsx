"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";

type Decision = "approve" | "reject";

/** Approve / reject controls. Both decisions ask for a second confirmation. */
export function ReviewForm({ action, title }: { action: (fd: FormData) => Promise<void>; title: string }) {
  const [confirming, setConfirming] = useState<Decision | null>(null);
  const [reason, setReason] = useState("");

  const reasonInput = (
    <input
      name="reason"
      value={reason}
      onChange={(e) => setReason(e.target.value)}
      placeholder="เหตุผล (กรณีไม่อนุมัติ)"
      maxLength={300}
      className="input max-w-sm flex-1"
    />
  );

  return (
    <form action={action}>
      {confirming === "approve" && (
        <div role="alertdialog" aria-label="ยืนยันการอนุมัติ" className="rounded-lg border border-emerald-200 bg-emerald-50 p-4">
          <p className="text-sm text-emerald-900">
            ยืนยันอนุมัติประกาศ <span className="font-semibold">“{title}”</span> ?
          </p>
          <p className="mt-1 text-xs text-emerald-800">เมื่ออนุมัติแล้ว ประกาศจะแสดงบนหน้าเว็บและนักศึกษาสมัครได้ทันที</p>
          <div className="mt-3 flex gap-2">
            <ConfirmButton decision="approve" />
            <button type="button" onClick={() => setConfirming(null)} className="btn-outline">ยกเลิก</button>
          </div>
        </div>
      )}

      {confirming === "reject" && (
        <div role="alertdialog" aria-label="ยืนยันการไม่อนุมัติ" className="rounded-lg border border-rose-200 bg-rose-50 p-4">
          <p className="text-sm text-rose-900">
            ยืนยัน<span className="font-semibold">ไม่อนุมัติ</span>ประกาศ <span className="font-semibold">“{title}”</span> ?
          </p>
          <p className="mt-1 text-xs text-rose-800">
            ผู้ประกาศจะเห็นเหตุผลนี้ และแก้ไขประกาศเพื่อส่งให้พิจารณาใหม่ได้
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {reasonInput}
            <ConfirmButton decision="reject" />
            <button type="button" onClick={() => setConfirming(null)} className="btn-outline">ยกเลิก</button>
          </div>
          {!reason.trim() && <p className="mt-2 text-xs text-rose-700">ยังไม่ได้ใส่เหตุผล แนะนำให้ระบุเพื่อให้ผู้ประกาศแก้ไขได้ถูกจุด</p>}
        </div>
      )}

      {confirming === null && (
        <div className="flex flex-wrap items-center gap-2">
          {reasonInput}
          <button type="button" onClick={() => setConfirming("reject")} className="btn-danger">ไม่อนุมัติ</button>
          <button type="button" onClick={() => setConfirming("approve")} className="btn bg-emerald-600 text-white hover:bg-emerald-700">
            อนุมัติ
          </button>
        </div>
      )}
    </form>
  );
}

function ConfirmButton({ decision }: { decision: Decision }) {
  const { pending } = useFormStatus();
  const approve = decision === "approve";
  return (
    <button
      name="decision"
      value={decision}
      disabled={pending}
      autoFocus
      className={`btn text-white ${approve ? "bg-emerald-600 hover:bg-emerald-700" : "bg-rose-600 hover:bg-rose-700"}`}
    >
      {pending ? "กำลังบันทึก..." : approve ? "ยืนยันอนุมัติ" : "ยืนยันไม่อนุมัติ"}
    </button>
  );
}
