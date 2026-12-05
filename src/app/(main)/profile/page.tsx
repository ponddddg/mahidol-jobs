import type { Metadata } from "next";
import { Suspense } from "react";
import { requireProfile } from "@/lib/auth";
import { ProfileForm } from "./profile-form";

export const metadata: Metadata = { title: "โปรไฟล์" };

export default function ProfilePage() {
  return (
    <div className="card mx-auto max-w-xl p-8">
      <h1 className="mb-6 text-2xl font-bold">โปรไฟล์ของฉัน</h1>
      <Suspense fallback={<div className="h-80 animate-pulse rounded-lg bg-slate-100" />}>
        <Loader />
      </Suspense>
    </div>
  );
}

async function Loader() {
  const profile = await requireProfile();
  return <ProfileForm profile={profile} />;
}
