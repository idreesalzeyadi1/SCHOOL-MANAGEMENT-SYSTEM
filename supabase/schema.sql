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
