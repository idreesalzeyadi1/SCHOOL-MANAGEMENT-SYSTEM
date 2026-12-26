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

## Automatic WhatsApp (no tab switching)

"Send automatically" on the Attendance page sends absence notices from a Vercel serverless function (`api/send-whatsapp.js`), so the API token stays on the server. It does **not** work with `npm run dev` — only on the Vercel deployment (or `vercel dev`).

Add these in **Vercel › Settings › Environment Variables** (no `VITE_` prefix!), then redeploy:

Option A — Meta WhatsApp Cloud API (official)
- `WHATSAPP_PROVIDER=meta`
- `WHATSAPP_TOKEN` – permanent access token
- `WHATSAPP_PHONE_ID` – phone number ID
- `WHATSAPP_TEMPLATE` – name of an **approved** message template, `WHATSAPP_TEMPLATE_LANG` – e.g. `en`
  Template body, e.g.: `Assalam o Alaikum, {{1}} (Class {{2}}) was absent from school on {{3}}. - {{4}}`

Option D — WaAPI (waapi.app; link your own WhatsApp number by QR)
- `WHATSAPP_PROVIDER=waapi`, `WAAPI_INSTANCE` (instance id), `WAAPI_TOKEN` (API token)

Option C — Green API (link your own WhatsApp number by QR)
- `WHATSAPP_PROVIDER=greenapi`, `GREENAPI_INSTANCE` (idInstance), `GREENAPI_TOKEN` (apiTokenInstance)

Option B — UltraMsg gateway (plain text, easier)
- `WHATSAPP_PROVIDER=ultramsg`, `ULTRAMSG_INSTANCE`, `ULTRAMSG_TOKEN`

Finally set `VITE_WHATSAPP_API=on` (Vercel and `.env`) and redeploy. Never put the token in a `VITE_` variable or in the code.

## Online fee payment (JazzCash / Easypaisa / bank)
No payment-gateway account or API keys needed. Super Admin → **System Settings → Online payment accounts**: add the school's JazzCash / Easypaisa / bank accounts.
Students see them on **My Fees → Pay online**, send the money, and submit the Transaction ID. The Accountant / Principal / Super Admin opens **Online Payments**, checks the transaction in the real account and presses **Approve** — the voucher is marked paid and a receipt is created (or **Reject** with a reason the parent sees).
Run the latest `supabase/schema.sql` once (adds the `payment_claims` table with its security rules).

## Access Links (Super Admin → Access Links)
Give a person (e.g. a visiting examiner or a teacher without an account) temporary access to enter marks:
1. Super Admin → **Access Links → New access link**: choose the exam, add class + subject sheets, set a username and password (optional expiry).
2. Copy the message (link + username + password) or send it on WhatsApp.
3. The person opens the link (`/#/entry/<token>`), signs in and sees **only** the sheets you allowed. They can save drafts or submit & lock.
Security: the table is Super-Admin-only; the public API can call only `link_open` / `link_save`, passwords are salted+hashed, 10 wrong attempts lock the link (Unlock button), links can be disabled, expired or deleted. Re-run `supabase/schema.sql` once to enable this.


## QR Attendance

**Students (teacher / admin):** open *Scan Attendance*, pick the class and point the phone camera at the QR on each student's ID card (cards printed earlier work too). Scanned students are marked Present; on Save the rest can be marked Absent. Manual GRN/roll entry is available as a fallback.

**Staff:** go to *Staff Attendance → School QR & settings*, set start/late times (and optionally stand at school and press "Use my current location" so scans only work within the radius), then press *Print poster* and put it at the gate. Staff open *My Attendance → Scan school QR* (or scan with any phone camera) when arriving and again when leaving. Use *Replace QR* if the poster is ever copied.

Setup: re-run `supabase/schema.sql`, run `npm install` (new package `jsqr`). The camera and location need https (your Vercel link works; plain http only works on localhost).
