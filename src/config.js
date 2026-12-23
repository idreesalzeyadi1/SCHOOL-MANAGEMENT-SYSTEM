// School-specific settings. Change these in .env (one .env per school) — no code edits needed.
const e = import.meta.env
export const school = {
  name: e.VITE_SCHOOL_NAME || 'Your School Name',
  tagline: e.VITE_SCHOOL_TAGLINE || 'School Management System',
  city: e.VITE_SCHOOL_CITY || '',
  logo: e.VITE_SCHOOL_LOGO || '/pics/logolms.png', // default: public/pics/logolms.png (transparent PNG). Use another path via VITE_SCHOOL_LOGO
  whatsapp: e.VITE_SCHOOL_WHATSAPP || '', // school WhatsApp number, e.g. 923001234567
  lateFee: Number(e.VITE_LATE_FEE) || 0, // extra amount printed as 'after due date' on fee vouchers
  bank: e.VITE_BANK_DETAILS || '', // e.g. HBL, Model Town Branch — A/C 0123456789
  waApi: String(e.VITE_WHATSAPP_API || '').toLowerCase() === 'on', // true when the server-side WhatsApp API is configured
  principalName: e.VITE_PRINCIPAL_NAME || '',
  signature: e.VITE_PRINCIPAL_SIGNATURE || '/pics/principalsign.png', // e.g. /pics/signature.png (file in /public/pics)
  session: e.VITE_ACADEMIC_SESSION || '2025–26',
  term: e.VITE_CURRENT_TERM || 'Term 1',
  exam: e.VITE_EXAM_NAME || 'Mid-Term Examination',
  studentDomain: e.VITE_STUDENT_EMAIL_DOMAIN || 'example.com', // auto student logins look like 100001@<this domain>
  currency: e.VITE_CURRENCY || 'PKR',
  passMark: Number(e.VITE_PASS_MARK || 40),
  minAttendance: Number(e.VITE_MIN_ATTENDANCE || 80),
}
