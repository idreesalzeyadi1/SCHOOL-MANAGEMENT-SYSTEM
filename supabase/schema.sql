-- ============================================================================
-- School Management System — Supabase schema (run ONCE per school/project)
-- Supabase Dashboard > SQL Editor > New query > paste this whole file > Run.
-- Safe to re-run. First account created in Authentication becomes the Super Admin.
-- ============================================================================

-- ---------- profiles (one per login) ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  name text,
  title text,
  role text not null default 'pending'
    check (role in ('pending','super','admin','accountant','teacher','student','frontdesk')),
  student_id text,
  teacher_id text,
  created_at timestamptz not null default now()
);
alter table public.profiles add column if not exists disabled boolean not null default false;
alter table public.profiles enable row level security;

create or replace function public.my_role() returns text
language sql security definer set search_path = public stable as
$$ select case when disabled then 'disabled' else role end from public.profiles where id = auth.uid() $$;

create or replace function public.my_student_id() returns text
language sql security definer set search_path = public stable as
$$ select case when disabled then null else student_id end from public.profiles where id = auth.uid() $$;

-- New auth user -> profile row. Very first user = super admin, everyone else waits for approval.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, name, role)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'name', split_part(new.email,'@',1)),
          case when exists (select 1 from public.profiles) then 'pending' else 'super' end)
  on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

drop policy if exists profiles_read on public.profiles;
drop policy if exists profiles_super_write on public.profiles;
create policy profiles_read on public.profiles for select using (id = auth.uid() or public.my_role() = 'super');
create policy profiles_super_write on public.profiles for all using (public.my_role() = 'super') with check (public.my_role() = 'super');

-- ---------- data tables (id + jsonb document) with role based access ----------
do $$
declare
  t text; r text[]; w text[];
  everyone text[] := array['super','admin','accountant','teacher','student','frontdesk'];
  staffall text[] := array['super','admin','accountant','teacher','frontdesk'];
  cfg jsonb := jsonb_build_object(
    'students',        jsonb_build_object('r', array['super','admin','accountant','frontdesk'], 'w', array['super','admin','frontdesk']),
    'vouchers',        jsonb_build_object('r', array['super','admin','accountant'], 'w', array['super','admin','accountant']),
    'payments',        jsonb_build_object('r', array['super','admin','accountant'], 'w', array['super','accountant']),
    'ledger_notes',    jsonb_build_object('r', array['super','admin','accountant'], 'w', array['super','admin','accountant']),
    'enquiries',       jsonb_build_object('r', array['super','admin','frontdesk'], 'w', array['super','admin','frontdesk']),
    'visitors',        jsonb_build_object('r', array['super','admin','frontdesk'], 'w', array['super','admin','frontdesk']),
    'appointments',    jsonb_build_object('r', array['super','admin','frontdesk'], 'w', array['super','admin','frontdesk']),
    'follow_ups',      jsonb_build_object('r', array['super','admin','frontdesk'], 'w', array['super','admin','frontdesk']),
    'gate_passes',     jsonb_build_object('r', array['super','admin','frontdesk'], 'w', array['super','admin','frontdesk']),
    'admissions',      jsonb_build_object('r', array['super','admin','frontdesk'], 'w', array['super','admin','frontdesk']),
    'expenses',        jsonb_build_object('r', array['super','admin','accountant'], 'w', array['super','admin','accountant']),
    'salaries',        jsonb_build_object('r', array['super','admin','accountant'], 'w', array['super','admin','accountant']),
    'pay_scales',      jsonb_build_object('r', array['super','admin','accountant'], 'w', array['super','admin','accountant']),
    'settings',        jsonb_build_object('r', everyone, 'w', array['super','admin']),
    'announcements',   jsonb_build_object('r', everyone, 'w', array['super','admin']),
    'exams',           jsonb_build_object('r', everyone, 'w', array['super','admin']),
    'calendar_events', jsonb_build_object('r', everyone, 'w', array['super','admin']),
    'timetable',       jsonb_build_object('r', everyone, 'w', array['super','admin']),
    'classes',         jsonb_build_object('r', everyone, 'w', array['super','admin']),
    'subjects',        jsonb_build_object('r', everyone, 'w', array['super','admin']),
    'homework',        jsonb_build_object('r', everyone, 'w', array['super','admin']),
    'materials',       jsonb_build_object('r', everyone, 'w', array['super','admin','teacher']),
    'lesson_plans',    jsonb_build_object('r', array['super','admin','teacher'], 'w', array['super','admin','teacher']),
    'campuses',        jsonb_build_object('r', array['super','admin'], 'w', array['super']),
    'admins',          jsonb_build_object('r', array['super','admin'], 'w', array['super']),
    'staff',           jsonb_build_object('r', staffall, 'w', array['super','admin']),
    'parents',         jsonb_build_object('r', array['super','admin','frontdesk'], 'w', array['super','admin']),
    'leave_requests',  jsonb_build_object('r', array['super','admin'], 'w', array['super','admin']),
    'audit_logs',      jsonb_build_object('r', array['super','admin'], 'w', array[]::text[]),
    'attendance',      jsonb_build_object('r', array['super','admin'], 'w', array['super','admin']),
    'marks',           jsonb_build_object('r', array['super','admin'], 'w', array['super','admin'])
  );
begin
  for t in select jsonb_object_keys(cfg) loop
    execute format('create table if not exists public.%I (id text primary key, data jsonb not null default ''{}''::jsonb, created_at timestamptz not null default now())', t);
    execute format('alter table public.%I enable row level security', t);
    r := array(select jsonb_array_elements_text(cfg->t->'r'));
    w := array(select jsonb_array_elements_text(cfg->t->'w'));
    execute format('drop policy if exists %I on public.%I', t||'_read', t);
    execute format('drop policy if exists %I on public.%I', t||'_write', t);
    execute format('create policy %I on public.%I for select using (public.my_role() = any(%L::text[]))', t||'_read', t, r);
    if array_length(w,1) > 0 then
      execute format('create policy %I on public.%I for all using (public.my_role() = any(%L::text[])) with check (public.my_role() = any(%L::text[]))', t||'_write', t, w, w);
    end if;
  end loop;
end $$;

-- audit log: every signed-in user may add entries
drop policy if exists audit_logs_insert on public.audit_logs;
create policy audit_logs_insert on public.audit_logs for insert with check (public.my_role() in ('super','admin','accountant','teacher','student','frontdesk'));

-- students can read ONLY their own rows
drop policy if exists students_self on public.students;
create policy students_self on public.students for select using (public.my_role() = 'student' and id = public.my_student_id());
drop policy if exists vouchers_self on public.vouchers;
create policy vouchers_self on public.vouchers for select using (public.my_role() = 'student' and data->>'studentId' = public.my_student_id());
drop policy if exists attendance_self on public.attendance;
create policy attendance_self on public.attendance for select using (public.my_role() = 'student' and data->>'studentId' = public.my_student_id());
drop policy if exists marks_self on public.marks;
create policy marks_self on public.marks for select using (public.my_role() = 'student' and data->>'studentId' = public.my_student_id() and (data->>'submitted')::boolean);


-- ---------- API access (newer Supabase projects do not grant this automatically) ----------
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;
grant execute on all functions in schema public to authenticated;
alter default privileges in schema public grant select, insert, update, delete on tables to authenticated;
alter default privileges in schema public grant execute on functions to authenticated;


-- ---------- user details, per-user permissions, class teachers (safe to re-run) ----------
alter table public.profiles add column if not exists phone text;
alter table public.profiles add column if not exists cnic text;
alter table public.profiles add column if not exists address text;
alter table public.profiles add column if not exists permissions jsonb not null default '{}'::jsonb;
alter table public.profiles add column if not exists class_teacher_of text[] not null default '{}';

-- Admin (principal) can also see and manage accounts, but can never create or edit a Super Admin.
drop policy if exists profiles_read on public.profiles;
create policy profiles_read on public.profiles for select using (id = auth.uid() or public.my_role() in ('super','admin'));
drop policy if exists profiles_admin_write on public.profiles;
create policy profiles_admin_write on public.profiles for update
  using (public.my_role() = 'admin' and role <> 'super')
  with check (public.my_role() = 'admin' and role <> 'super');
grant select, insert, update, delete on public.profiles to authenticated;


-- ---------- student login credentials (visible ONLY to Super Admin / Admin) ----------
create table if not exists public.credentials (id text primary key, data jsonb not null default '{}'::jsonb, created_at timestamptz not null default now());
alter table public.credentials enable row level security;
drop policy if exists credentials_admin on public.credentials;
create policy credentials_admin on public.credentials for all using (public.my_role() in ('super','admin')) with check (public.my_role() in ('super','admin'));
grant select, insert, update, delete on public.credentials to authenticated;


-- ---------- let every signed-in user edit ONLY their own name / phone / address (never their role) ----------
create or replace function public.update_my_profile(p_name text, p_phone text, p_address text)
returns void language sql security definer set search_path = public as $$
  update public.profiles
     set name = coalesce(nullif(trim(p_name), ''), name), phone = p_phone, address = p_address,
         email = coalesce((select email from auth.users where id = auth.uid()), email)
   where id = auth.uid();
$$;
grant execute on function public.update_my_profile(text, text, text) to authenticated;

-- ---------- profile picture (any role). Students' picture is also copied onto their student record (ID card, report card) ----------
alter table public.profiles add column if not exists photo text;
create or replace function public.update_my_photo(p_photo text)
returns void language plpgsql security definer set search_path = public as $$
declare sid text;
begin
  if length(coalesce(p_photo, '')) > 200000 then raise exception 'Photo too large'; end if;
  update public.profiles set photo = nullif(p_photo, '') where id = auth.uid();
  select student_id into sid from public.profiles where id = auth.uid() and not disabled;
  if sid is not null then
    update public.students set data = jsonb_set(data, '{photo}', to_jsonb(coalesce(p_photo, ''))) where id = sid;
  end if;
end $$;
grant execute on function public.update_my_photo(text) to authenticated;

-- ---------- TEACHER RESTRICTIONS, enforced by the database (not just the app) ----------
-- A teacher can only: take attendance for classes they are CLASS TEACHER of, enter marks for the exact (class, subject)
-- pairs allotted to them, add homework for their own classes (when the admin ticked that permission), and see students /
-- attendance / marks of their own classes. The permission switches ticked on the user (profiles.permissions) apply too.
create or replace function public.my_perm(k text, dflt boolean) returns boolean
language sql security definer set search_path = public stable as
$$ select coalesce((select (permissions->>k)::boolean from public.profiles where id = auth.uid() and not disabled), dflt) $$;

create or replace function public.my_ct_classes() returns text[]
language sql security definer set search_path = public stable as
$$ select coalesce((select class_teacher_of from public.profiles where id = auth.uid() and not disabled), '{}'::text[]) $$;

-- exact allotted (class, subject) pairs; older staff rows without `assignments` are read as classes x subjects
create or replace function public.my_pairs() returns jsonb
language sql security definer set search_path = public stable as
$$ select coalesce((
     select case when jsonb_typeof(st.data->'assignments') = 'array' then st.data->'assignments'
       else (select coalesce(jsonb_agg(jsonb_build_object('cls', c.cls, 'subject', trim(sb.s))), '[]'::jsonb)
               from jsonb_array_elements_text(case when jsonb_typeof(st.data->'classes') = 'array' then st.data->'classes' else '[]'::jsonb end) as c(cls)
               cross join lateral regexp_split_to_table(coalesce(st.data->>'subject', ''), '[,&/]') as sb(s)
              where trim(sb.s) <> '') end
       from public.staff st join public.profiles p on p.teacher_id = st.id
      where p.id = auth.uid() and not p.disabled), '[]'::jsonb) $$;

create or replace function public.my_classes() returns text[]
language sql security definer set search_path = public stable as
$$ select coalesce(array(select distinct x from (
        select unnest(public.my_ct_classes()) as x
        union select e->>'cls' from jsonb_array_elements(public.my_pairs()) e) q where x is not null), '{}'::text[]) $$;

create or replace function public.can_mark(c text, s text) returns boolean
language sql security definer set search_path = public stable as
$$ select exists (select 1 from jsonb_array_elements(public.my_pairs()) e
                   where e->>'cls' = c and lower(trim(e->>'subject')) = lower(trim(s))) $$;

grant execute on function public.my_perm(text, boolean), public.my_ct_classes(), public.my_pairs(), public.my_classes(), public.can_mark(text, text) to authenticated;

drop policy if exists students_teacher_read on public.students;
create policy students_teacher_read on public.students for select
  using (public.my_role() = 'teacher' and data->>'cls' = any(public.my_classes()));

drop policy if exists attendance_teacher_read on public.attendance;
create policy attendance_teacher_read on public.attendance for select
  using (public.my_role() = 'teacher' and data->>'cls' = any(public.my_classes()));
drop policy if exists attendance_teacher_write on public.attendance;
create policy attendance_teacher_write on public.attendance for all
  using (public.my_role() = 'teacher' and public.my_perm('attendance', true) and data->>'cls' = any(public.my_ct_classes()))
  with check (public.my_role() = 'teacher' and public.my_perm('attendance', true) and data->>'cls' = any(public.my_ct_classes()));

drop policy if exists marks_teacher_read on public.marks;
create policy marks_teacher_read on public.marks for select
  using (public.my_role() = 'teacher' and data->>'cls' = any(public.my_classes()));
drop policy if exists marks_teacher_write on public.marks;
create policy marks_teacher_write on public.marks for all
  using (public.my_role() = 'teacher' and public.my_perm('marks', true) and public.can_mark(data->>'cls', data->>'subject'))
  with check (public.my_role() = 'teacher' and public.my_perm('marks', true) and public.can_mark(data->>'cls', data->>'subject'));

drop policy if exists homework_teacher_write on public.homework;
create policy homework_teacher_write on public.homework for all
  using (public.my_role() = 'teacher' and public.my_perm('homework', false) and data->>'cls' = any(public.my_classes()))
  with check (public.my_role() = 'teacher' and public.my_perm('homework', false) and data->>'cls' = any(public.my_classes()));

-- ---------- ONLINE FEE PAYMENT CLAIMS (parent pays by JazzCash / Easypaisa / bank, accountant verifies) ----------
create table if not exists public.payment_claims (id text primary key, data jsonb not null default '{}'::jsonb, created_at timestamptz not null default now());
alter table public.payment_claims enable row level security;
drop policy if exists payment_claims_staff on public.payment_claims;
create policy payment_claims_staff on public.payment_claims for all
  using (public.my_role() in ('super','admin','accountant')) with check (public.my_role() in ('super','admin','accountant'));
-- a student can read their own claims and file new PENDING ones for themselves; they can never approve or edit
drop policy if exists payment_claims_self_read on public.payment_claims;
create policy payment_claims_self_read on public.payment_claims for select
  using (public.my_role() = 'student' and data->>'studentId' = public.my_student_id());
drop policy if exists payment_claims_self_insert on public.payment_claims;
create policy payment_claims_self_insert on public.payment_claims for insert
  with check (public.my_role() = 'student' and data->>'studentId' = public.my_student_id() and data->>'status' = 'pending');
-- and read their own fee receipts
drop policy if exists payments_self on public.payments;
create policy payments_self on public.payments for select
  using (public.my_role() = 'student' and data->>'studentId' = public.my_student_id());

-- ======================================================================================
-- ACCESS LINKS (Super Admin only): a shareable link + username/password that lets one person
-- enter marks for specific (class, subject) sheets of one exam — without a school account.
-- The public (anon) API can ONLY call link_open / link_save; the table itself is Super-only.
-- Passwords are stored salted + hashed (sha256); the service_role key is never used.
-- ======================================================================================
create table if not exists public.access_links (
  token text primary key,
  label text not null default '',
  kind text not null default 'marks',
  exam text not null,
  scope jsonb not null default '[]'::jsonb,          -- [{ "cls": "10-A", "subject": "Maths" }, ...]
  username text not null,
  salt text not null default '',
  pass_hash text not null default '',
  active boolean not null default true,
  allow_final boolean not null default true,         -- may the link user submit & lock a sheet?
  expires_at timestamptz,
  fails int not null default 0,                      -- wrong-password counter (locks at 10)
  last_used timestamptz,
  created_at timestamptz not null default now()
);
alter table public.access_links enable row level security;
drop policy if exists access_links_super on public.access_links;
create policy access_links_super on public.access_links for all
  using (public.my_role() = 'super') with check (public.my_role() = 'super');
grant select, insert, update, delete on public.access_links to authenticated;

create or replace function public._link_hash(p_salt text, p_pass text) returns text
language sql immutable as $$ select encode(sha256(convert_to(p_salt || ':' || p_pass, 'utf8')), 'hex') $$;

-- Super Admin: create or update a link. p_pass null/'' keeps the existing password when updating.
create or replace function public.access_link_set(p_token text, p_label text, p_exam text, p_scope jsonb, p_user text,
  p_pass text, p_expires timestamptz, p_active boolean, p_allow_final boolean) returns jsonb
language plpgsql security definer set search_path = public as $$
declare r public.access_links; s text;
begin
  if coalesce(public.my_role(), '') <> 'super' then raise exception 'Only the Super Admin can manage access links'; end if;
  if coalesce(trim(p_user), '') = '' then raise exception 'Username is required'; end if;
  select * into r from public.access_links where token = p_token;
  if not found then
    if coalesce(p_pass, '') = '' then raise exception 'Password is required'; end if;
    s := replace(gen_random_uuid()::text, '-', '');
    insert into public.access_links(token, label, exam, scope, username, salt, pass_hash, active, allow_final, expires_at)
    values (p_token, coalesce(p_label, ''), p_exam, coalesce(p_scope, '[]'::jsonb), trim(p_user), s, public._link_hash(s, p_pass), coalesce(p_active, true), coalesce(p_allow_final, true), p_expires);
  else
    update public.access_links set label = coalesce(p_label, label), exam = coalesce(p_exam, exam), scope = coalesce(p_scope, scope),
      username = trim(p_user), active = coalesce(p_active, active), allow_final = coalesce(p_allow_final, allow_final), expires_at = p_expires, fails = 0
    where token = p_token;
    if coalesce(p_pass, '') <> '' then
      s := replace(gen_random_uuid()::text, '-', '');
      update public.access_links set salt = s, pass_hash = public._link_hash(s, p_pass), fails = 0 where token = p_token;
    end if;
  end if;
  return jsonb_build_object('ok', true);
end $$;

-- internal: validate credentials. Returns an error text (null = OK). Never raises, so the wrong-attempt counter is kept.
create or replace function public._link_auth(p_token text, p_user text, p_pass text) returns text
language plpgsql security definer set search_path = public as $$
declare r public.access_links;
begin
  select * into r from public.access_links where token = p_token;
  if not found or not r.active or (r.expires_at is not null and r.expires_at < now()) then return 'This link is not valid or has expired'; end if;
  if r.fails >= 10 then return 'This link is locked after too many wrong attempts. Ask the administrator to reset it.'; end if;
  if lower(r.username) <> lower(trim(coalesce(p_user, ''))) or r.pass_hash <> public._link_hash(r.salt, coalesce(p_pass, '')) then
    update public.access_links set fails = fails + 1 where token = p_token;
    return 'Wrong username or password';
  end if;
  update public.access_links set fails = 0, last_used = now() where token = p_token;
  return null;
end $$;

-- public: log in to a link and get back only the allowed sheets
create or replace function public.link_open(p_token text, p_user text, p_pass text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare r public.access_links; sh jsonb := '[]'::jsonb; it jsonb; k text; studs jsonb; vals jsonb; tot numeric; subm boolean; err text;
begin
  err := public._link_auth(p_token, p_user, p_pass);
  if err is not null then return jsonb_build_object('ok', false, 'error', err); end if;
  select * into r from public.access_links where token = p_token;
  for it in select * from jsonb_array_elements(r.scope) loop
    k := r.exam || '|' || (it->>'cls') || '|' || (it->>'subject');
    select coalesce(jsonb_agg(jsonb_build_object('id', id, 'roll', data->'roll', 'name', data->>'name', 'father', data->>'father') order by nullif(regexp_replace(coalesce(data->>'roll',''), '\D', '', 'g'), '')::int nulls last, data->>'name'), '[]'::jsonb)
      into studs from public.students where data->>'cls' = it->>'cls';
    select coalesce(jsonb_object_agg(data->>'studentId', data->'value'), '{}'::jsonb), max((data->>'total')::numeric), coalesce(bool_and((data->>'submitted')::boolean), false)
      into vals, tot, subm from public.marks where data->>'key' = k;
    sh := sh || jsonb_build_array(jsonb_build_object('key', k, 'cls', it->>'cls', 'subject', it->>'subject', 'students', studs, 'vals', vals, 'total', coalesce(tot, 100), 'submitted', subm));
  end loop;
  return jsonb_build_object('ok', true, 'label', r.label, 'exam', r.exam, 'allowFinal', r.allow_final, 'sheets', sh);
end $$;

-- public: save one sheet (draft or final). Only the sheets in the link's scope, only that class's students.
create or replace function public.link_save(p_token text, p_user text, p_pass text, p_cls text, p_subject text, p_total numeric, p_vals jsonb, p_final boolean) returns jsonb
language plpgsql security definer set search_path = public as $$
declare r public.access_links; k text; n int := 0; e record; cnt int; have int; locked boolean; err text;
begin
  err := public._link_auth(p_token, p_user, p_pass);
  if err is not null then return jsonb_build_object('ok', false, 'error', err); end if;
  select * into r from public.access_links where token = p_token;
  if not exists (select 1 from jsonb_array_elements(r.scope) s where s->>'cls' = p_cls and s->>'subject' = p_subject) then raise exception 'This sheet is not part of your access'; end if;
  if p_total is null or p_total <= 0 then raise exception 'Enter the total marks first'; end if;
  if p_final and not r.allow_final then raise exception 'Final submission is not allowed on this link — save as draft'; end if;
  k := r.exam || '|' || p_cls || '|' || p_subject;
  select coalesce(bool_and((data->>'submitted')::boolean), false) into locked from public.marks where data->>'key' = k;
  if locked then raise exception 'This sheet is already submitted and locked. Ask the administrator to unlock it.'; end if;
  for e in select key as sid, value as v from jsonb_each_text(coalesce(p_vals, '{}'::jsonb)) loop
    if e.v is null or e.v = '' then continue; end if;
    if not exists (select 1 from public.students where id = e.sid and data->>'cls' = p_cls) then raise exception 'Unknown student for this class'; end if;
    if e.v !~ '^[0-9]+(\.[0-9]+)?$' or e.v::numeric > p_total then raise exception 'Marks must be between 0 and the total (%)', p_total; end if;
    insert into public.marks(id, data) values (k || '|' || e.sid, jsonb_build_object('key', k, 'exam', r.exam, 'cls', p_cls, 'subject', p_subject, 'studentId', e.sid, 'value', e.v::numeric, 'total', p_total, 'submitted', false, 'at', now()))
    on conflict (id) do update set data = excluded.data;
    n := n + 1;
  end loop;
  select count(*) into cnt from public.students where data->>'cls' = p_cls;
  select count(*) into have from public.marks where data->>'key' = k;
  if p_final then
    if have < cnt then raise exception 'Enter marks for all % students before final submission', cnt; end if;
    update public.marks set data = data || jsonb_build_object('submitted', true) where data->>'key' = k;
  end if;
  update public.marks set data = data || jsonb_build_object('total', p_total) where data->>'key' = k;
  return jsonb_build_object('ok', true, 'saved', n, 'final', coalesce(p_final, false));
end $$;

revoke all on function public.access_link_set(text,text,text,jsonb,text,text,timestamptz,boolean,boolean) from public, anon;
grant execute on function public.access_link_set(text,text,text,jsonb,text,text,timestamptz,boolean,boolean) to authenticated;
revoke all on function public._link_auth(text,text,text) from public, anon, authenticated;
grant execute on function public.link_open(text,text,text) to anon, authenticated;
grant execute on function public.link_save(text,text,text,text,text,numeric,jsonb,boolean) to anon, authenticated;

-- ======================================================================================
-- STAFF QR ATTENDANCE: one printed school QR; each staff member scans it (logged in) on arrival and again
-- when leaving. The scan is recorded for the signed-in account only (staff_scan RPC) and can be limited
-- to the school's location (geofence). Admin/Super manage the QR, times and manual corrections.
-- ======================================================================================
create table if not exists public.staff_qr (
  id int primary key default 1 check (id = 1),
  token text not null default replace(gen_random_uuid()::text, '-', ''),
  enabled boolean not null default true,
  lat double precision,
  lng double precision,
  radius_m int not null default 150,                 -- geofence radius; ignored while lat/lng are empty
  start_time text not null default '08:00',
  late_after text not null default '08:15',
  min_gap_min int not null default 10,               -- a 2nd scan within this many minutes is ignored (double scan)
  tz text not null default 'Asia/Karachi'
);
alter table public.staff_qr add column if not exists checkin_from text not null default '04:00';   -- earliest check-in
alter table public.staff_qr add column if not exists checkin_until text not null default '14:00';  -- check-in closes (check-out stays open)
insert into public.staff_qr(id) values (1) on conflict (id) do nothing;
alter table public.staff_qr enable row level security;
drop policy if exists staff_qr_admin on public.staff_qr;
create policy staff_qr_admin on public.staff_qr for all
  using (public.my_role() in ('super','admin')) with check (public.my_role() in ('super','admin'));
grant select, insert, update, delete on public.staff_qr to authenticated;

create table if not exists public.staff_attendance (
  id text primary key,                               -- '<date>|<uid>'
  uid uuid not null,
  date text not null,                                -- YYYY-MM-DD in the school time zone
  name text not null default '',
  role text not null default '',
  status text not null default 'P',                  -- P present, L late, A absent, V leave
  check_in timestamptz,
  check_out timestamptz,
  dist_in int,
  dist_out int,
  note text not null default '',
  by text not null default 'scan'                    -- 'scan' or the name of the admin who edited it
);
create index if not exists staff_attendance_date on public.staff_attendance(date);
alter table public.staff_attendance enable row level security;
drop policy if exists staff_att_admin on public.staff_attendance;
create policy staff_att_admin on public.staff_attendance for all
  using (public.my_role() in ('super','admin')) with check (public.my_role() in ('super','admin'));
drop policy if exists staff_att_self on public.staff_attendance;
create policy staff_att_self on public.staff_attendance for select using (uid = auth.uid());
grant select, insert, update, delete on public.staff_attendance to authenticated;

create or replace function public._dist_m(lat1 double precision, lng1 double precision, lat2 double precision, lng2 double precision) returns int
language sql immutable as $$
  select round(6371000 * 2 * asin(least(1, sqrt(power(sin(radians(lat2 - lat1) / 2), 2) + cos(radians(lat1)) * cos(radians(lat2)) * power(sin(radians(lng2 - lng1) / 2), 2)))))::int $$;

-- Staff scans the school QR: first scan of the day = check-in, a later scan = check-out (last scan wins).
create or replace function public.staff_scan(p_token text, p_lat double precision default null, p_lng double precision default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare q public.staff_qr; me public.profiles; d text; nowl time; r public.staff_attendance; dist int; late boolean; id_ text;
begin
  if auth.uid() is null then return jsonb_build_object('ok', false, 'error', 'Please sign in first'); end if;
  select * into me from public.profiles where id = auth.uid();
  if not found or me.disabled or me.role in ('student', 'pending') then return jsonb_build_object('ok', false, 'error', 'This account cannot mark staff attendance'); end if;
  select * into q from public.staff_qr where id = 1;
  if not q.enabled then return jsonb_build_object('ok', false, 'error', 'Staff QR attendance is switched off'); end if;
  if p_token is distinct from q.token then return jsonb_build_object('ok', false, 'error', 'This QR code is not valid (it may have been replaced). Scan the current school QR.'); end if;
  if q.lat is not null and q.lng is not null then
    if p_lat is null or p_lng is null then return jsonb_build_object('ok', false, 'error', 'LOCATION_REQUIRED'); end if;
    dist := public._dist_m(q.lat, q.lng, p_lat, p_lng);
    if dist > q.radius_m then return jsonb_build_object('ok', false, 'error', format('You are %s m away from the school. Scan the QR at school.', dist), 'distance', dist); end if;
  end if;
  d := to_char(now() at time zone q.tz, 'YYYY-MM-DD'); nowl := (now() at time zone q.tz)::time; id_ := d || '|' || me.id;
  select * into r from public.staff_attendance where id = id_;
  if (not found or r.check_in is null) and (nowl < q.checkin_from::time or nowl > q.checkin_until::time) then
    return jsonb_build_object('ok', false, 'error', format('Scan time is over — check-in is only allowed between %s and %s.', to_char(q.checkin_from::time, 'HH12:MI AM'), to_char(q.checkin_until::time, 'HH12:MI AM')));
  end if;
  if not found then
    late := nowl > q.late_after::time;
    insert into public.staff_attendance(id, uid, date, name, role, status, check_in, dist_in, by) values (id_, me.id, d, me.name, me.role, case when late then 'L' else 'P' end, now(), dist, 'scan');
    return jsonb_build_object('ok', true, 'action', 'in', 'late', late, 'time', now(), 'name', me.name);
  end if;
  if r.check_in is null then
    late := nowl > q.late_after::time;
    update public.staff_attendance set check_in = now(), status = case when late then 'L' else 'P' end, dist_in = dist, by = 'scan' where id = id_;
    return jsonb_build_object('ok', true, 'action', 'in', 'late', late, 'time', now(), 'name', me.name);
  end if;
  if r.check_out is null and now() - r.check_in < make_interval(mins => q.min_gap_min) then
    return jsonb_build_object('ok', true, 'action', 'already_in', 'time', r.check_in, 'name', me.name);
  end if;
  update public.staff_attendance set check_out = now(), dist_out = dist where id = id_;
  return jsonb_build_object('ok', true, 'action', 'out', 'time', now(), 'name', me.name, 'in', r.check_in);
end $$;
grant execute on function public.staff_scan(text, double precision, double precision) to authenticated;
revoke execute on function public.staff_scan(text, double precision, double precision) from anon, public;
