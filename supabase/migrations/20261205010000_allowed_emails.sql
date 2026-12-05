-- =====================================================================
-- Per-address sign-up exceptions (e.g. the site owner, who has no Mahidol
-- e-mail). Only the service role / SQL editor can write this table, so a
-- listed role (including 'admin') is trusted.
-- Example (run in the SQL editor, not committed):
--   insert into public.allowed_emails (email, role) values ('someone@gmail.com', 'admin');
-- =====================================================================
create table public.allowed_emails (
  email      text primary key check (email = lower(email)),
  role       public.user_role not null default 'student',
  note       text,
  created_at timestamptz not null default now()
);
alter table public.allowed_emails enable row level security;
-- no policies: not readable or writable through the API

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_email  text := lower(new.email);
  v_domain text := split_part(v_email, '@', 2);
  v_listed public.user_role;
  v_role   public.user_role;
begin
  select role into v_listed from public.allowed_emails where email = v_email;

  if v_listed is null
     and not exists (select 1 from public.allowed_email_domains where domain = v_domain) then
    raise exception 'ต้องใช้อีเมลของมหาวิทยาลัยมหิดลเท่านั้น (%)', v_domain
      using errcode = 'check_violation';
  end if;

  -- A listed address gets its listed role. Otherwise only 'student' or
  -- 'poster' can be self-selected; admins are never self-assigned.
  v_role := coalesce(
    v_listed,
    case when new.raw_user_meta_data ->> 'role' = 'poster'
         then 'poster'::public.user_role
         else 'student'::public.user_role end
  );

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
