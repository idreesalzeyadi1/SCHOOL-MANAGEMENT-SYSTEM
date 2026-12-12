# School Management System (React + Vite + Tailwind + Supabase)

Roles: Super Admin, Principal/Admin, Accountant/Bursar, Teacher, Student, Front Desk.
No dummy data: everything is stored in your Supabase project.

## Setup for a new school (≈10 minutes)
1. Create a Supabase project (with the school's email).
2. Supabase > SQL Editor > paste `supabase/schema.sql` > Run. (Once per project; safe to re-run.)
3. Supabase > Authentication > Add user: create the first login (email + password).
   The very first user automatically becomes **Super Admin**.
   Then Authentication > Sign In / Providers: turn OFF "Allow new users to sign up".
4. Copy `.env.example` to `.env` and fill:
   `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` (Project Settings > API, use the *anon* key only),
   plus `VITE_SCHOOL_NAME`, `VITE_SCHOOL_LOGO` (file in /public), session/term/exam name.
5. `npm install` then `npm run dev` (local) or deploy to Vercel with the same env variables.

## Adding people
Create each login in Supabase > Authentication > Add user. They show up in the app under
Super Admin > User Management as "pending". Assign a role, and for students/teachers link the account
to their Student / Staff record (Teachers & Staff > classes, comma separated, controls what a teacher sees).

## Switching to another school
Copy the project, run `schema.sql` in that school's Supabase, change `.env`, deploy. No code change.

## Notes
- Access control is enforced in the database (Row Level Security in schema.sql).
- Data tables are `id + jsonb` documents, so adding fields to forms needs no migration.
- Never put the `service_role` key in `.env` or the frontend.
