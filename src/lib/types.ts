export type UserRole = "student" | "poster" | "admin";
export type JobCategory = "volunteer" | "ta" | "mc" | "event_staff" | "research_assistant" | "other";
export type CompensationType = "paid" | "activity_hours" | "none";
export type JobStatus = "pending" | "open" | "closed" | "rejected";
export type ApplicationStatus = "pending" | "accepted" | "rejected" | "withdrawn";

export type Profile = {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  faculty: string | null;
  student_id: string | null;
  phone: string | null;
  bio: string | null;
  created_at: string;
};

export type Job = {
  id: string;
  poster_id: string;
  organizer: string;
  title: string;
  description: string;
  requirements: string | null;
  category: JobCategory;
  location_detail: string | null;
  compensation_type: CompensationType;
  pay_amount: number | null;
  pay_unit: string | null;
  activity_hours: number | null;
  slots: number;
  start_at: string | null;
  end_at: string | null;
  apply_deadline: string | null;
  contact: string | null;
  status: JobStatus;
  reject_reason: string | null;
  created_at: string;
  updated_at: string;
};

export type Application = {
  id: string;
  job_id: string;
  applicant_id: string;
  message: string | null;
  status: ApplicationStatus;
  created_at: string;
  updated_at: string;
};

/** Shape returned by server actions used with useActionState. */
export type ActionState = { error?: string; ok?: string } | undefined;
