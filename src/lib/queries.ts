import "server-only";
import { createClient } from "./supabase/server";
import type { Job } from "./types";

export type JobFilters = {
  q?: string;
  category?: string;
  comp?: string;
  sort?: string;
};

/** Open jobs whose application deadline has not passed. */
export type JobListItem = Job & { closingSoon: boolean };

export async function searchOpenJobs(f: JobFilters, limit = 60): Promise<JobListItem[]> {
  const supabase = await createClient(); // request-time from here on (see createClient)
  const now = Date.now();
  let query = supabase
    .from("jobs")
    .select("*")
    .eq("status", "open")
    .or(`apply_deadline.is.null,apply_deadline.gte.${new Date(now).toISOString()}`);

  if (f.category) query = query.eq("category", f.category);
  if (f.comp) query = query.eq("compensation_type", f.comp);
  if (f.q) {
    // strip characters that have meaning in PostgREST filter syntax
    const q = f.q.replace(/[%,()*\\.:"]/g, " ").trim();
    if (q) query = query.or(`title.ilike.%${q}%,organizer.ilike.%${q}%,description.ilike.%${q}%`);
  }
  query =
    f.sort === "deadline"
      ? query.order("apply_deadline", { ascending: true, nullsFirst: false })
      : query.order("created_at", { ascending: false });

  const { data, error } = await query.limit(limit);
  if (error) throw new Error(error.message);
  return ((data ?? []) as Job[]).map((j) => ({
    ...j,
    closingSoon: !!j.apply_deadline && new Date(j.apply_deadline).getTime() - now < 3 * 86_400_000,
  }));
}
