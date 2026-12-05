import Link from "next/link";
import { signOut } from "@/app/actions/auth";
import { getCurrentProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/lib/types";

const plainLink = "rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-brand-700";

export async function NavUser() {
  const profile = await getCurrentProfile();
  if (!profile) return null; // the proxy only lets signed-in users reach the app shell

  const supabase = await createClient();
  let links: React.ReactNode;

  if (profile.role === "student") {
    // RLS limits this to the student's own applications
    const { count } = await supabase
      .from("applications")
      .select("id", { count: "exact", head: true })
      .in("status", ["pending", "accepted"]);
    links = (
      <>
        <Link href="/jobs" className={plainLink}>ค้นหางาน</Link>
        <PrimaryLink href="/me/applications" icon="📄" label="ใบสมัครของฉัน" count={count} />
      </>
    );
  } else if (profile.role === "poster") {
    // RLS limits this to applications on the poster's own jobs
    const { count } = await supabase
      .from("applications")
      .select("id", { count: "exact", head: true })
      .eq("status", "pending");
    links = (
      <>
        <Link href="/dashboard/jobs/new" className="btn-outline">+ ลงประกาศใหม่</Link>
        <PrimaryLink href="/dashboard" icon="📋" label="ประกาศของฉัน" count={count} countTitle="ผู้สมัครรอพิจารณา" />
      </>
    );
  } else {
    const { count } = await supabase
      .from("jobs")
      .select("id", { count: "exact", head: true })
      .eq("status", "pending");
    links = <PrimaryLink href="/admin" icon="🛡️" label="อนุมัติประกาศ" count={count} countTitle="รออนุมัติ" />;
  }

  return (
    <div className="flex items-center gap-3">
      {links}
      <Avatar profile={profile} />
      <form action={signOut}>
        <button className="btn bg-rose-600 text-white hover:bg-rose-700">ออกจากระบบ</button>
      </form>
    </div>
  );
}

function PrimaryLink({
  href, icon, label, count, countTitle,
}: { href: string; icon: string; label: string; count: number | null; countTitle?: string }) {
  return (
    <Link href={href} className="btn-primary relative shadow-sm">
      <span aria-hidden>{icon}</span>
      {label}
      {!!count && (
        <span
          title={countTitle}
          className="ml-1 grid h-5 min-w-5 place-items-center rounded-full bg-gold-400 px-1.5 text-xs font-bold text-brand-900"
        >
          {count}
        </span>
      )}
    </Link>
  );
}

const ROLE_LABEL: Record<Profile["role"], string> = { student: "นักศึกษา", poster: "ผู้ประกาศงาน", admin: "ผู้ดูแลระบบ" };

function Avatar({ profile }: { profile: Profile }) {
  return (
    <Link href="/profile" title="แก้ไขโปรไฟล์" className="flex items-center gap-2 rounded-lg px-2 py-1 hover:bg-slate-100">
      <span className="grid h-8 w-8 place-items-center rounded-full bg-brand-100 text-sm font-bold text-brand-700">
        {profile.full_name.slice(0, 1)}
      </span>
      <span className="hidden text-left leading-tight lg:block">
        <span className="block max-w-32 truncate text-sm font-medium">{profile.full_name}</span>
        <span className="block text-xs text-slate-500">{ROLE_LABEL[profile.role]}</span>
      </span>
    </Link>
  );
}
