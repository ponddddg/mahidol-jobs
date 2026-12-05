import { notFound } from "next/navigation";
import { Suspense } from "react";
import { updateJob } from "@/app/actions/jobs";
import { JobForm } from "@/components/job-form";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { Job } from "@/lib/types";

export default function EditJobPage({ params }: PageProps<"/dashboard/jobs/[id]/edit">) {
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <h1 className="text-2xl font-bold">แก้ไขประกาศ</h1>
      <Suspense fallback={<div className="card h-96 animate-pulse" />}>
        <Loader params={params} />
      </Suspense>
    </div>
  );
}

async function Loader({ params }: Pick<PageProps<"/dashboard/jobs/[id]/edit">, "params">) {
  const [{ id }, profile] = await Promise.all([params, requireProfile(["poster"])]);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createClient();
  const { data: job } = await supabase.from("jobs").select("*").eq("id", id).maybeSingle<Job>();
  if (!job || job.poster_id !== profile.id) notFound();
  return <JobForm action={updateJob.bind(null, job.id)} job={job} submitLabel="บันทึกการแก้ไข" />;
}
