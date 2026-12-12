// School-specific settings. Change these in .env (one .env per school) — no code edits needed.
const e = import.meta.env
export const school = {
  name: e.VITE_SCHOOL_NAME || 'Your School Name',
  tagline: e.VITE_SCHOOL_TAGLINE || 'School Management System',
  city: e.VITE_SCHOOL_CITY || '',
  logo: e.VITE_SCHOOL_LOGO || '', // e.g. /logo.png (put the file in /public)
  session: e.VITE_ACADEMIC_SESSION || '2025–26',
  term: e.VITE_CURRENT_TERM || 'Term 1',
  exam: e.VITE_EXAM_NAME || 'Mid-Term Examination',
  studentDomain: e.VITE_STUDENT_EMAIL_DOMAIN || 'example.com', // auto student logins look like 100001@<this domain>
  currency: e.VITE_CURRENCY || 'PKR',
  passMark: Number(e.VITE_PASS_MARK || 40),
  minAttendance: Number(e.VITE_MIN_ATTENDANCE || 80),
}
