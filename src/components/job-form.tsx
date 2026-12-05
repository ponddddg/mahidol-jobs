"use client";

import { useActionState, useState } from "react";
import { CAMPUS_NAME, CATEGORY_LABEL, COMPENSATION_LABEL } from "@/lib/labels";
import type { ActionState, CompensationType, Job } from "@/lib/types";
import { FormMessage, SubmitButton } from "./form-bits";

/** ISO timestamp -> value for <input type="datetime-local"> in Bangkok time. */
function toLocalInput(iso: string | null | undefined) {
  if (!iso) return "";
  return new Date(new Date(iso).getTime() + 7 * 3_600_000).toISOString().slice(0, 16);
}

export function JobForm({
  action,
  job,
  submitLabel,
}: {
  action: (prev: ActionState, fd: FormData) => Promise<ActionState>;
  job?: Job;
  submitLabel: string;
}) {
  const [state, formAction] = useActionState(action, undefined);
  const [comp, setComp] = useState<CompensationType>(job?.compensation_type ?? "none");

  const options = (m: Record<string, string>) =>
    Object.entries(m).map(([v, l]) => <option key={v} value={v}>{l}</option>);

  return (
    <form action={formAction} className="space-y-6">
      <Group title="ข้อมูลงาน">
        <Field label="ชื่องาน *" full>
          <input name="title" required minLength={3} maxLength={150} defaultValue={job?.title} className="input" placeholder="เช่น TA วิชา Calculus I" />
        </Field>
        <Field label="หน่วยงาน / ผู้จัด *" full>
          <input name="organizer" required maxLength={150} defaultValue={job?.organizer} className="input" placeholder="เช่น คณะวิทยาศาสตร์ / ชมรมอาสา" />
        </Field>
        <Field label="ประเภทงาน *">
          <select name="category" required defaultValue={job?.category ?? ""} className="input">
            <option value="" disabled>เลือก...</option>
            {options(CATEGORY_LABEL)}
          </select>
        </Field>
        <Field label="จำนวนที่รับ (คน) *">
          <input name="slots" type="number" min={1} max={1000} required defaultValue={job?.slots ?? 1} className="input" />
        </Field>
        <Field label="รายละเอียดงาน *" full>
          <textarea name="description" required minLength={10} maxLength={5000} rows={6} defaultValue={job?.description} className="input" placeholder="ทำอะไรบ้าง ช่วงเวลา สิ่งที่จะได้รับ" />
        </Field>
        <Field label="คุณสมบัติ" full>
          <textarea name="requirements" maxLength={2000} rows={3} defaultValue={job?.requirements ?? ""} className="input" />
        </Field>
      </Group>

      <Group title="สถานที่และเวลา">
        <Field label={`สถานที่ (อาคาร/ห้อง ใน${CAMPUS_NAME})`} full>
          <input name="location_detail" maxLength={200} defaultValue={job?.location_detail ?? ""} className="input" placeholder="เช่น อาคาร ICT ห้อง IT 105" />
        </Field>
        <Field label="วันเริ่มงาน">
          <input name="start_at" type="datetime-local" defaultValue={toLocalInput(job?.start_at)} className="input" />
        </Field>
        <Field label="วันสิ้นสุด">
          <input name="end_at" type="datetime-local" defaultValue={toLocalInput(job?.end_at)} className="input" />
        </Field>
        <Field label="ปิดรับสมัคร">
          <input name="apply_deadline" type="datetime-local" defaultValue={toLocalInput(job?.apply_deadline)} className="input" />
        </Field>
        <Field label="ช่องทางติดต่อ">
          <input name="contact" maxLength={200} defaultValue={job?.contact ?? ""} className="input" placeholder="อีเมล / LINE / เบอร์โทร" />
        </Field>
      </Group>

      <Group title="ค่าตอบแทน">
        <Field label="รูปแบบ *" full group>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(COMPENSATION_LABEL) as CompensationType[]).map((c) => (
              <label key={c} className={`cursor-pointer rounded-lg border px-4 py-2 text-sm ${comp === c ? "border-brand-500 bg-brand-50 font-medium" : "border-slate-300"}`}>
                <input type="radio" name="compensation_type" value={c} checked={comp === c} onChange={() => setComp(c)} className="sr-only" />
                {COMPENSATION_LABEL[c]}
              </label>
            ))}
          </div>
        </Field>
        {comp === "paid" && (
          <>
            <Field label="จำนวนเงิน (บาท) *">
              <input name="pay_amount" type="number" min={0} step="0.01" required defaultValue={job?.pay_amount ?? ""} className="input" />
            </Field>
            <Field label="หน่วย">
              <input name="pay_unit" maxLength={40} defaultValue={job?.pay_unit ?? "บาท/ชั่วโมง"} className="input" list="pay-units" />
              <datalist id="pay-units">
                <option value="บาท/ชั่วโมง" /><option value="บาท/วัน" /><option value="บาท/งาน" /><option value="บาท/เดือน" />
              </datalist>
            </Field>
          </>
        )}
        {comp === "activity_hours" && (
          <Field label="จำนวนชั่วโมงกิจกรรม *">
            <input name="activity_hours" type="number" min={0} required defaultValue={job?.activity_hours ?? ""} className="input" />
          </Field>
        )}
      </Group>

      <FormMessage state={state} />
      <div className="flex justify-end gap-2">
        <SubmitButton>{submitLabel}</SubmitButton>
      </div>
    </form>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="card grid gap-4 p-6 sm:grid-cols-2">
      <legend className="sr-only">{title}</legend>
      <h2 className="font-semibold sm:col-span-2">{title}</h2>
      {children}
    </fieldset>
  );
}

function Field({ label, full, group, children }: { label: string; full?: boolean; group?: boolean; children: React.ReactNode }) {
  const Tag = group ? "div" : "label";
  return (
    <Tag className={full ? "block sm:col-span-2" : "block"}>
      <span className="label">{label}</span>
      {children}
    </Tag>
  );
}
