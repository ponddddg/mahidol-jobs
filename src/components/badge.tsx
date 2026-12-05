import { APP_STATUS_LABEL, JOB_STATUS_LABEL, STATUS_TONE } from "@/lib/labels";
import type { ApplicationStatus, JobStatus } from "@/lib/types";

export function JobStatusBadge({ status }: { status: JobStatus }) {
  return <Pill tone={STATUS_TONE[status]}>{JOB_STATUS_LABEL[status]}</Pill>;
}
export function AppStatusBadge({ status }: { status: ApplicationStatus }) {
  return <Pill tone={STATUS_TONE[status]}>{APP_STATUS_LABEL[status]}</Pill>;
}
export function Pill({ tone = "bg-slate-100 text-slate-700", children }: { tone?: string; children: React.ReactNode }) {
  return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${tone}`}>{children}</span>;
}
