import type {
  ApplicationStatus,
  CompensationType,
  Job,
  JobCategory,
  JobStatus,
} from "./types";

export const CATEGORY_LABEL: Record<JobCategory, string> = {
  volunteer: "อาสาสมัคร",
  ta: "TA / ผู้ช่วยสอน",
  mc: "พิธีกร",
  event_staff: "Staff งานอีเวนต์",
  research_assistant: "ผู้ช่วยวิจัย",
  other: "อื่น ๆ",
};

export const CATEGORY_ICON: Record<JobCategory, string> = {
  volunteer: "🤝",
  ta: "📚",
  mc: "🎤",
  event_staff: "🎪",
  research_assistant: "🔬",
  other: "✨",
};

/** The site serves Mahidol University, Salaya campus only. */
export const CAMPUS_NAME = "ม.มหิดล ศาลายา";
export const locationText = (job: Pick<Job, "location_detail">) => job.location_detail || CAMPUS_NAME;

export const COMPENSATION_LABEL: Record<CompensationType, string> = {
  paid: "มีค่าตอบแทน",
  activity_hours: "ชั่วโมงกิจกรรม",
  none: "ไม่มีค่าตอบแทน",
};

export const JOB_STATUS_LABEL: Record<JobStatus, string> = {
  pending: "รออนุมัติ",
  open: "เปิดรับสมัคร",
  closed: "ปิดรับสมัคร",
  rejected: "ไม่อนุมัติ",
};

export const APP_STATUS_LABEL: Record<ApplicationStatus, string> = {
  pending: "รอพิจารณา",
  accepted: "ได้รับคัดเลือก",
  rejected: "ไม่ผ่านการคัดเลือก",
  withdrawn: "ยกเลิกแล้ว",
};

export const STATUS_TONE: Record<JobStatus | ApplicationStatus, string> = {
  pending: "bg-amber-100 text-amber-800",
  open: "bg-emerald-100 text-emerald-800",
  accepted: "bg-emerald-100 text-emerald-800",
  closed: "bg-slate-200 text-slate-700",
  withdrawn: "bg-slate-200 text-slate-700",
  rejected: "bg-rose-100 text-rose-800",
};

export function compensationText(job: Pick<Job, "compensation_type" | "pay_amount" | "pay_unit" | "activity_hours">) {
  switch (job.compensation_type) {
    case "paid":
      return `${Number(job.pay_amount ?? 0).toLocaleString("th-TH")} ${job.pay_unit || "บาท"}`;
    case "activity_hours":
      return `${job.activity_hours ?? 0} ชั่วโมงกิจกรรม`;
    default:
      return "ไม่มีค่าตอบแทน";
  }
}

const dateFmt = new Intl.DateTimeFormat("th-TH", {
  day: "numeric",
  month: "short",
  year: "2-digit",
  timeZone: "Asia/Bangkok",
});
const dateTimeFmt = new Intl.DateTimeFormat("th-TH", {
  day: "numeric",
  month: "short",
  year: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Bangkok",
});

export const fmtDate = (iso: string | null) => (iso ? dateFmt.format(new Date(iso)) : "-");
export const fmtDateTime = (iso: string | null) => (iso ? dateTimeFmt.format(new Date(iso)) : "-");

export function dateRangeText(start: string | null, end: string | null) {
  if (!start) return "ยังไม่ระบุ";
  if (!end || fmtDate(start) === fmtDate(end)) return fmtDateTime(start);
  return `${fmtDate(start)} – ${fmtDate(end)}`;
}
