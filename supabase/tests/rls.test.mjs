// Runs the real migration + seed on PGlite with a minimal Supabase auth stub,
// then exercises RLS policies and guard triggers as different users.
import { PGlite } from "@electric-sql/pglite";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";
import { fileURLToPath } from "node:url";
import fs from "node:fs";

const root = fileURLToPath(new URL("../..", import.meta.url));
const migrationDir = `${root}/supabase/migrations`;
const migrations = fs.readdirSync(migrationDir).filter((f) => f.endsWith(".sql")).sort()
  .map((f) => fs.readFileSync(`${migrationDir}/${f}`, "utf8"));
const seed = fs.readFileSync(`${root}/supabase/seed.sql`, "utf8");

const db = new PGlite({ extensions: { pgcrypto } });

await db.exec(`
  create schema auth; create schema extensions;
  create extension pgcrypto schema extensions;
  create role anon nologin; create role authenticated nologin; create role service_role nologin;
  create table auth.users (instance_id uuid, id uuid primary key, aud text, role text, email text,
    encrypted_password text, email_confirmed_at timestamptz, raw_app_meta_data jsonb, raw_user_meta_data jsonb,
    created_at timestamptz, updated_at timestamptz, confirmation_token text, email_change text,
    email_change_token_new text, recovery_token text);
  create table auth.identities (id uuid, user_id uuid, provider_id text, identity_data jsonb, provider text,
    last_sign_in_at timestamptz, created_at timestamptz, updated_at timestamptz);
  create function auth.uid() returns uuid language sql stable as $$
    select (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub')::uuid $$;
`);
// Supabase's default privileges: set BEFORE migrations, like the real platform,
// so a `revoke` inside the migration still wins.
await db.exec(`
  grant usage on schema public, auth, extensions to anon, authenticated, service_role;
  grant execute on all functions in schema auth to anon, authenticated, service_role;
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
`);
for (const m of migrations) await db.exec(m);
await db.exec(seed);

const U = {
  admin: "00000000-0000-0000-0000-00000000a001",
  staff: "00000000-0000-0000-0000-00000000b001",
  club: "00000000-0000-0000-0000-00000000b002",
  nida: "00000000-0000-0000-0000-00000000c001",
  krit: "00000000-0000-0000-0000-00000000c002",
  mint: "00000000-0000-0000-0000-00000000c003",
};

let pass = 0, fail = 0;
async function as(who, sql, params = []) {
  await db.exec("reset role");
  if (who === "anon") {
    await db.query(`select set_config('request.jwt.claims', '{"role":"anon"}', false)`);
    await db.exec("set role anon");
  } else if (who === "db") {
    await db.query(`select set_config('request.jwt.claims', '', false)`);
  } else {
    await db.query(`select set_config('request.jwt.claims', $1, false)`, [JSON.stringify({ sub: U[who], role: "authenticated" })]);
    await db.exec("set role authenticated");
  }
  try {
    return await db.query(sql, params);
  } finally {
    await db.exec("reset role");
  }
}
async function expectOk(name, fn, check) {
  try {
    const r = await fn();
    const msg = check ? check(r) : true;
    if (msg === true) { pass++; console.log("  ✓", name); }
    else { fail++; console.log("  ✗", name, "→", msg); }
  } catch (e) { fail++; console.log("  ✗", name, "→ threw:", e.message); }
}
async function expectErr(name, fn, re) {
  try {
    const r = await fn();
    fail++; console.log("  ✗", name, "→ expected error, got", r.rows ?? r);
  } catch (e) {
    if (!re || re.test(e.message)) { pass++; console.log("  ✓", name, `(${e.message})`); }
    else { fail++; console.log("  ✗", name, "→ wrong error:", e.message); }
  }
}
const n = (r) => r.rows.length;

console.log("Seed");
await expectOk("5 profiles, admin promoted", () => as("db", "select role from profiles order by email"),
  (r) => n(r) === 5 && r.rows.filter((x) => x.role === "admin").length === 1 || JSON.stringify(r.rows));
await expectOk("seeded 'open' jobs kept status (direct DB session is privileged)", () => as("db", "select status from jobs"),
  (r) => r.rows.filter((x) => x.status === "open").length === 4 || JSON.stringify(r.rows));

console.log("Sign-up rules");
const newUser = (email, meta) => as("db", `insert into auth.users (id, email, raw_user_meta_data) values (gen_random_uuid(), $1, $2) returning id`, [email, meta]);
await expectErr("gmail rejected", () => newUser("x@gmail.com", { full_name: "x" }), /มหิดล/);
await expectErr("look-alike domain rejected", () => newUser("x@fakemahidol.ac.th", {}), /มหิดล/);
await expectOk("self-chosen 'admin' role downgraded to student",
  async () => { await newUser("sneaky@student.mahidol.ac.th", { full_name: "S", role: "admin" }); return as("db", "select role from profiles where email='sneaky@student.mahidol.ac.th'"); },
  (r) => r.rows[0].role === "student" || r.rows[0].role);

await as("db", `insert into auth.users (id, email, raw_user_meta_data) values ('${U.mint}', 'mint@student.mahidol.ac.th', '{"full_name":"Mint"}')`);

console.log("Per-address exceptions (allowed_emails)");
await as("db", "insert into allowed_emails (email, role) values ('owner.test@gmail.com', 'admin'), ('guest.test@gmail.com', 'student')");
await expectOk("listed gmail can sign up and gets its listed admin role",
  async () => { await newUser("Owner.Test@gmail.com", { full_name: "Owner", role: "poster" }); return as("db", "select role from profiles where email ilike 'owner.test@gmail.com'"); },
  (r) => r.rows[0]?.role === "admin" || JSON.stringify(r.rows));
await expectOk("listed student-role gmail gets student even if it asks for poster",
  async () => { await newUser("guest.test@gmail.com", { role: "poster" }); return as("db", "select role from profiles where email = 'guest.test@gmail.com'"); },
  (r) => r.rows[0]?.role === "student" || JSON.stringify(r.rows));
await expectErr("other gmail addresses are still rejected", () => newUser("someone.else@gmail.com", {}), /มหิดล/);
await expectOk("allowed_emails returns nothing to logged-in users", async () => {
  try { return await as("krit", "select * from allowed_emails"); } catch { return { rows: [] }; }
}, (r) => n(r) === 0 || n(r));
await expectErr("logged-in users cannot add themselves to allowed_emails", () => as("krit", "insert into allowed_emails (email, role) values ('x@gmail.com','admin')"), /row-level|permission/);

console.log("Visibility (RLS)");
await expectOk("staff sees ONLY their own jobs (not club's open jobs)", () => as("staff", "select poster_id from jobs"),
  (r) => (n(r) === 3 && r.rows.every((x) => x.poster_id === U.staff)) || JSON.stringify(r.rows));
await expectOk("club sees only its own 2 jobs", () => as("club", "select poster_id from jobs"),
  (r) => (n(r) === 2 && r.rows.every((x) => x.poster_id === U.club)) || n(r));
await expectOk("student sees all 4 public jobs", () => as("nida", "select * from jobs"), (r) => n(r) === 4 || n(r));
await expectOk("admin sees all 5 jobs", () => as("admin", "select * from jobs"), (r) => n(r) === 5 || n(r));
await expectOk("anon (not logged in) sees no jobs at all", () => as("anon", "select status from jobs"), (r) => n(r) === 0 || n(r));
await expectOk("student sees only open/closed jobs", () => as("krit", "select status from jobs"), (r) => (n(r) === 4 && r.rows.every((x) => x.status !== "pending")) || JSON.stringify(r.rows));
await expectOk("anon sees no profiles", () => as("anon", "select * from profiles"), (r) => n(r) === 0 || n(r));
await expectOk("staff sees own pending job", () => as("staff", "select * from jobs where status='pending'"), (r) => n(r) === 1 || n(r));
await expectOk("student cannot see others' pending job", () => as("nida", "select * from jobs where status='pending'"), (r) => n(r) === 0 || n(r));
await expectOk("staff sees applicant nida's profile (she applied to MC job)", () => as("staff", `select full_name from profiles where id='${U.nida}'`), (r) => n(r) === 1 || n(r));
await expectOk("club cannot see nida's profile", () => as("club", `select * from profiles where id='${U.nida}'`), (r) => n(r) === 0 || n(r));
await expectOk("krit cannot see nida's profile or applications", async () => {
  const a = await as("krit", `select * from profiles where id='${U.nida}'`);
  const b = await as("krit", "select * from applications");
  return n(a) + n(b);
}, (x) => x === 0 || x);
await expectOk("club cannot see applications to staff's jobs", () => as("club", "select * from applications"), (r) => n(r) === 0 || n(r));

console.log("Profiles");
await expectErr("student cannot promote self to admin", () => as("nida", `update profiles set role='admin' where id='${U.nida}'`), /บทบาท/);
await expectOk("student can edit own bio", () => as("nida", `update profiles set bio='hi' where id='${U.nida}' returning bio`), (r) => n(r) === 1 || n(r));
await expectOk("student cannot edit someone else's profile (0 rows)", () => as("nida", `update profiles set bio='x' where id='${U.krit}' returning id`), (r) => n(r) === 0 || n(r));

console.log("Jobs");
const jobCols = `(poster_id, organizer, title, description, category, slots, status)`;
await expectErr("student cannot post a job", () => as("nida", `insert into jobs ${jobCols} values ('${U.nida}','x','title x','long enough description','other',1,'pending')`), /row-level security/);
await expectErr("poster cannot post as someone else", () => as("staff", `insert into jobs ${jobCols} values ('${U.club}','x','title x','long enough description','other',1,'pending')`), /row-level security/);
let newJob;
await expectOk("poster's job forced to pending even if they send 'open'", async () => {
  const r = await as("staff", `insert into jobs ${jobCols} values ('${U.staff}','ICT','Slot test job','long enough description','ta',1,'open') returning id, status`);
  newJob = r.rows[0].id; return r;
}, (r) => r.rows[0].status === "pending" || r.rows[0].status);
await expectErr("poster cannot self-approve", () => as("staff", `update jobs set status='open' where id='${newJob}'`), /เปลี่ยนสถานะ/);
await expectErr("poster cannot change owner", () => as("staff", `update jobs set poster_id='${U.club}' where id='${newJob}'`), /(เจ้าของ|row-level)/);
await expectErr("cannot apply to a pending job", () => as("nida", `insert into applications (job_id, applicant_id) values ('${newJob}','${U.nida}')`), /ปิดรับ/);
await expectOk("admin approves", () => as("admin", `update jobs set status='open' where id='${newJob}' returning status`), (r) => r.rows[0]?.status === "open" || JSON.stringify(r.rows));
await expectOk("other poster cannot edit it (0 rows)", () => as("club", `update jobs set title='hacked' where id='${newJob}' returning id`), (r) => n(r) === 0 || n(r));

console.log("Applications");
await expectErr("cannot apply on behalf of someone else", () => as("nida", `insert into applications (job_id, applicant_id) values ('${newJob}','${U.krit}')`), /row-level security/);
await expectErr("poster cannot apply to own job", () => as("staff", `insert into applications (job_id, applicant_id) values ('${newJob}','${U.staff}')`), /(ตัวเอง|row-level)/);
await expectErr("poster cannot apply to any job (students only)", () => as("club", `insert into applications (job_id, applicant_id) values ('${newJob}','${U.club}')`), /row-level security/);
await expectErr("admin cannot apply (students only)", () => as("admin", `insert into applications (job_id, applicant_id) values ('${newJob}','${U.admin}')`), /row-level security/);
let appNida, appKrit;
await expectOk("nida applies; status forced to pending", async () => {
  const r = await as("nida", `insert into applications (job_id, applicant_id, status) values ('${newJob}','${U.nida}','accepted') returning id, status`);
  appNida = r.rows[0].id; return r;
}, (r) => r.rows[0].status === "pending" || r.rows[0].status);
await expectErr("duplicate application rejected", () => as("nida", `insert into applications (job_id, applicant_id) values ('${newJob}','${U.nida}')`), /duplicate|unique/);
await expectOk("krit applies", async () => {
  const r = await as("krit", `insert into applications (job_id, applicant_id) values ('${newJob}','${U.krit}') returning id`);
  appKrit = r.rows[0].id; return r;
});
await expectErr("applicant cannot accept themselves", () => as("nida", `update applications set status='accepted' where id='${appNida}'`), /เปลี่ยนสถานะ/);
await expectOk("owner accepts nida", () => as("staff", `update applications set status='accepted' where id='${appNida}' returning status`), (r) => r.rows[0]?.status === "accepted" || JSON.stringify(r.rows));
await expectErr("slot limit (1) blocks accepting krit", () => as("staff", `update applications set status='accepted' where id='${appKrit}'`), /ครบ/);
await expectOk("nida withdraws", () => as("nida", `update applications set status='withdrawn' where id='${appNida}' returning status`), (r) => r.rows[0]?.status === "withdrawn" || JSON.stringify(r.rows));
await expectOk("slot freed → owner accepts krit", () => as("staff", `update applications set status='accepted' where id='${appKrit}' returning status`), (r) => r.rows[0]?.status === "accepted" || JSON.stringify(r.rows));
await expectErr("owner cannot change a withdrawn application", () => as("staff", `update applications set status='accepted' where id='${appNida}'`), /เปลี่ยนสถานะ/);
await expectOk("nida re-applies after withdrawing", () => as("nida", `update applications set status='pending' where id='${appNida}' returning status`), (r) => r.rows[0]?.status === "pending" || JSON.stringify(r.rows));
await expectOk("owner closes job", () => as("staff", `update jobs set status='closed' where id='${newJob}' returning status`), (r) => r.rows[0]?.status === "closed" || JSON.stringify(r.rows));
await expectErr("no new applications on a closed job", () => as("mint", `insert into applications (job_id, applicant_id) values ('${newJob}','${U.mint}')`), /ปิดรับ/);
await expectOk("job_accepted_count RPC works for logged-in users", () => as("krit", `select public.job_accepted_count('${newJob}') as c`), (r) => r.rows[0].c === 1 || r.rows[0].c);
await expectErr("job_accepted_count RPC denied to anon", () => as("anon", `select public.job_accepted_count('${newJob}') as c`), /permission denied/);
await expectOk("deadline passed blocks applying", async () => {
  await as("db", `update jobs set status='open', apply_deadline=now() - interval '1 day' where id='${newJob}'`);
  try { await as("mint", `insert into applications (job_id, applicant_id) values ('${newJob}','${U.mint}')`); return "no error"; }
  catch (e) { return /เลยกำหนด/.test(e.message) || e.message; }
}, (x) => x);

await expectOk("nida withdraws after deadline", () => as("nida", `update applications set status='withdrawn' where id='${appNida}' returning status`), (r) => n(r) === 1 || n(r));
await expectErr("re-apply after deadline blocked", () => as("nida", `update applications set status='pending' where id='${appNida}'`), /เปลี่ยนสถานะ/);

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
