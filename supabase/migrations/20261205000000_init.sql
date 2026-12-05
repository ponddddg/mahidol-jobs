-- =====================================================================
-- MU Jobs — schema, row-level security and business rules
-- Every rule that matters is enforced in the database, so a client that
-- talks to Supabase directly with the anon key cannot bypass it.
-- =====================================================================

-- ---------- Enums ----------------------------------------------------
create type public.user_role as enum ('student', 'poster', 'admin');
create type public.job_category as enum ('volunteer', 'ta', 'mc', 'event_staff', 'research_assistant', 'other');
create type public.compensation_type as enum ('paid', 'activity_hours', 'none');
create type public.job_status as enum ('pending', 'open', 'closed', 'rejected');
create type public.application_status as enum ('pending', 'accepted', 'rejected', 'withdrawn');

-- ---------- Allowed sign-up e-mail domains ----------------------------
create table public.allowed_email_domains (
  domain text primary key
);
insert into public.allowed_email_domains (domain) values
  ('student.mahidol.ac.th'),
  ('student.mahidol.edu'),
  ('mahidol.ac.th'),
  ('mahidol.edu');
alter table public.allowed_email_domains enable row level security;
-- no policies: readable only by service role / security definer functions

-- ---------- Profiles -------------------------------------------------
create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  email       text not null,
  full_name   text not null check (char_length(full_name) between 1 and 120),
  role        public.user_role not null default 'student',
  faculty     text,
  student_id  text,
  phone       text,
  bio         text check (char_length(bio) <= 1000),
  created_at  timestamptz not null default now()
);

-- ---------- Jobs -----------------------------------------------------
create table public.jobs (
  id                 uuid primary key default gen_random_uuid(),
  poster_id          uuid not null references public.profiles (id) on delete cascade,
  organizer          text not null check (char_length(organizer) between 1 and 150),
  title              text not null check (char_length(title) between 3 and 150),
  description        text not null check (char_length(description) between 10 and 5000),
  requirements       text check (char_length(requirements) <= 2000),
  category           public.job_category not null,
  location_detail    text check (char_length(location_detail) <= 200),   -- อาคาร/ห้อง (Salaya campus only)
  compensation_type  public.compensation_type not null default 'none',
  pay_amount         numeric(10, 2) check (pay_amount is null or pay_amount >= 0),
  pay_unit           text check (char_length(pay_unit) <= 40),        -- e.g. "บาท/ชั่วโมง"
  activity_hours     int check (activity_hours is null or activity_hours >= 0),
  slots              int not null default 1 check (slots between 1 and 1000),
  start_at           timestamptz,
  end_at             timestamptz,
  apply_deadline     timestamptz,
  contact            text check (char_length(contact) <= 200),
  status             public.job_status not null default 'pending',
  reject_reason      text,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  check (end_at is null or start_at is null or end_at >= start_at),
  check (compensation_type <> 'paid' or pay_amount is not null),
  check (compensation_type <> 'activity_hours' or activity_hours is not null)
);
create index jobs_status_created_idx on public.jobs (status, created_at desc);
create index jobs_poster_idx on public.jobs (poster_id);

-- ---------- Applications --------------------------------------------
create table public.applications (
  id            uuid primary key default gen_random_uuid(),
  job_id        uuid not null references public.jobs (id) on delete cascade,
  applicant_id  uuid not null references public.profiles (id) on delete cascade,
  message       text check (char_length(message) <= 2000),
  status        public.application_status not null default 'pending',
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  unique (job_id, applicant_id)
);
create index applications_applicant_idx on public.applications (applicant_id);
create index applications_job_idx on public.applications (job_id);

-- =====================================================================
-- Helper functions (security definer so they can be used inside RLS
-- without recursive policy evaluation)
-- =====================================================================
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

-- Admin, service-role key, or a direct database session (migrations/seed).
create or replace function public.is_privileged()
returns boolean language sql stable security definer set search_path = '' as $$
  select public.is_admin()
      or coalesce(nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role',
                  'service_role') = 'service_role';
$$;

create or replace function public.current_role_is(r public.user_role)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = r);
$$;

create or replace function public.owns_job(j uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.jobs where id = j and poster_id = auth.uid());
$$;

-- Accepted-applicant counter used by the UI ("รับแล้ว 3/5")
create or replace function public.job_accepted_count(j uuid)
returns int language sql stable security definer set search_path = '' as $$
  select count(*)::int from public.applications where job_id = j and status = 'accepted';
$$;

-- =====================================================================
-- New user → profile (with domain check)
-- =====================================================================
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_domain text := lower(split_part(new.email, '@', 2));
  v_role   public.user_role;
begin
  if not exists (select 1 from public.allowed_email_domains where domain = v_domain) then
    raise exception 'ต้องใช้อีเมลของมหาวิทยาลัยมหิดลเท่านั้น (%)', v_domain
      using errcode = 'check_violation';
  end if;

  -- Only 'student' or 'poster' can be self-selected. Admins are promoted manually.
  v_role := case when new.raw_user_meta_data ->> 'role' = 'poster'
                 then 'poster'::public.user_role
                 else 'student'::public.user_role end;

  insert into public.profiles (id, email, full_name, role, faculty)
  values (
    new.id,
    new.email,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), split_part(new.email, '@', 1)),
    v_role,
    nullif(trim(new.raw_user_meta_data ->> 'faculty'), '')
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- =====================================================================
-- Guard triggers
-- =====================================================================

-- Profiles: users may not change their own role or e-mail.
create or replace function public.guard_profile_update()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (new.role is distinct from old.role or new.email is distinct from old.email)
     and not public.is_privileged() then
    raise exception 'ไม่สามารถเปลี่ยนบทบาทหรืออีเมลได้' using errcode = 'insufficient_privilege';
  end if;
  return new;
end;
$$;
create trigger guard_profile_update before update on public.profiles
  for each row execute function public.guard_profile_update();

-- Jobs: new jobs always start as pending; only admins approve/reject;
-- the owner may only toggle open <-> closed.
create or replace function public.guard_job_write()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    if not public.is_privileged() then
      new.status := 'pending';
      new.reject_reason := null;
    end if;
    return new;
  end if;

  new.updated_at := now();
  if new.poster_id is distinct from old.poster_id then
    raise exception 'ไม่สามารถเปลี่ยนเจ้าของประกาศได้' using errcode = 'insufficient_privilege';
  end if;

  if new.status is distinct from old.status and not public.is_privileged() then
    if not ((old.status = 'open' and new.status = 'closed')
         or (old.status = 'closed' and new.status = 'open')) then
      raise exception 'เปลี่ยนสถานะประกาศจาก % เป็น % ไม่ได้', old.status, new.status
        using errcode = 'insufficient_privilege';
    end if;
  end if;

  -- A rejected job that the owner edits goes back into the review queue.
  if old.status = 'rejected' and not public.is_privileged() then
    new.status := 'pending';
    new.reject_reason := null;
  end if;
  if new.reject_reason is distinct from old.reject_reason and not public.is_privileged() then
    new.reject_reason := old.reject_reason;
  end if;
  return new;
end;
$$;
create trigger guard_job_write before insert or update on public.jobs
  for each row execute function public.guard_job_write();

-- Applications: enforce who may apply and the status state machine.
create or replace function public.guard_application_write()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_job public.jobs%rowtype;
  v_is_owner boolean;
begin
  select * into v_job from public.jobs where id = new.job_id;

  if tg_op = 'INSERT' then
    if v_job.status <> 'open' then
      raise exception 'ประกาศนี้ปิดรับสมัครแล้ว' using errcode = 'check_violation';
    end if;
    if v_job.apply_deadline is not null and v_job.apply_deadline < now() then
      raise exception 'เลยกำหนดรับสมัครแล้ว' using errcode = 'check_violation';
    end if;
    if v_job.poster_id = new.applicant_id then
      raise exception 'ไม่สามารถสมัครงานที่ตัวเองประกาศได้' using errcode = 'check_violation';
    end if;
    new.status := 'pending';
    return new;
  end if;

  -- UPDATE
  if new.job_id <> old.job_id or new.applicant_id <> old.applicant_id then
    raise exception 'แก้ไขข้อมูลนี้ไม่ได้' using errcode = 'insufficient_privilege';
  end if;
  new.updated_at := now();
  if new.status = old.status then
    return new;
  end if;

  v_is_owner := v_job.poster_id = auth.uid() or public.is_privileged();

  if auth.uid() = old.applicant_id and not v_is_owner then
    -- Applicant: may withdraw a pending/accepted application, or re-apply after withdrawing.
    if new.status = 'withdrawn' and old.status in ('pending', 'accepted') then
      return new;
    elsif new.status = 'pending' and old.status = 'withdrawn' and v_job.status = 'open'
          and (v_job.apply_deadline is null or v_job.apply_deadline >= now()) then
      return new;
    end if;
    raise exception 'เปลี่ยนสถานะใบสมัครเป็น % ไม่ได้', new.status using errcode = 'insufficient_privilege';
  end if;

  if v_is_owner then
    if new.status not in ('accepted', 'rejected', 'pending') or old.status = 'withdrawn' then
      raise exception 'เปลี่ยนสถานะใบสมัครเป็น % ไม่ได้', new.status using errcode = 'insufficient_privilege';
    end if;
    if new.status = 'accepted'
       and (select count(*) from public.applications
            where job_id = new.job_id and status = 'accepted' and id <> new.id) >= v_job.slots then
      raise exception 'รับครบจำนวน % ตำแหน่งแล้ว', v_job.slots using errcode = 'check_violation';
    end if;
    return new;
  end if;

  raise exception 'ไม่มีสิทธิ์' using errcode = 'insufficient_privilege';
end;
$$;
create trigger guard_application_write before insert or update on public.applications
  for each row execute function public.guard_application_write();

-- Serialize accept decisions per job so two concurrent "accept" clicks
-- cannot both pass the slot check.
create or replace function public.lock_job_for_accept()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.status = 'accepted' then
    perform 1 from public.jobs where id = new.job_id for update;
  end if;
  return new;
end;
$$;
create trigger a_lock_job_for_accept before update on public.applications
  for each row execute function public.lock_job_for_accept();

-- =====================================================================
-- Row-level security
-- =====================================================================
alter table public.profiles     enable row level security;
alter table public.jobs         enable row level security;
alter table public.applications enable row level security;

-- Profiles: yourself, admins, and posters looking at people who applied to their jobs.
create policy profiles_select on public.profiles for select to authenticated using (
  id = auth.uid()
  or public.is_admin()
  or exists (
    select 1 from public.applications a
    join public.jobs j on j.id = a.job_id
    where a.applicant_id = profiles.id and j.poster_id = auth.uid()
  )
);
create policy profiles_update on public.profiles for update to authenticated
  using (id = auth.uid() or public.is_admin())
  with check (id = auth.uid() or public.is_admin());

-- Jobs: the site requires login, so nothing is readable by anon.
-- Students see open/closed jobs. Posters only ever see their own jobs
-- (via jobs_select_owner); admins see everything.
create policy jobs_select_public on public.jobs for select to authenticated
  using (status in ('open', 'closed') and not public.current_role_is('poster'));
create policy jobs_select_owner on public.jobs for select to authenticated
  using (poster_id = auth.uid() or public.is_admin());
create policy jobs_insert on public.jobs for insert to authenticated
  with check (
    poster_id = auth.uid()
    and (public.current_role_is('poster') or public.is_admin())
  );
create policy jobs_update on public.jobs for update to authenticated
  using (poster_id = auth.uid() or public.is_admin())
  with check (poster_id = auth.uid() or public.is_admin());
create policy jobs_delete on public.jobs for delete to authenticated
  using (poster_id = auth.uid() or public.is_admin());

-- Applications: the applicant, the job's owner, and admins.
create policy applications_select on public.applications for select to authenticated
  using (applicant_id = auth.uid() or public.owns_job(job_id) or public.is_admin());
create policy applications_insert on public.applications for insert to authenticated
  with check (applicant_id = auth.uid() and public.current_role_is('student'));
create policy applications_update on public.applications for update to authenticated
  using (applicant_id = auth.uid() or public.owns_job(job_id) or public.is_admin())
  with check (applicant_id = auth.uid() or public.owns_job(job_id) or public.is_admin());

revoke execute on function public.job_accepted_count(uuid) from public, anon;
grant execute on function public.job_accepted_count(uuid) to authenticated;
