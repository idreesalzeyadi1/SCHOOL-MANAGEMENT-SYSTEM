// Typo-tolerant search used by the top search bar.
const norm = (s) => String(s ?? '').toLowerCase().replace(/[^a-z0-9؀-ۿ ]+/g, ' ').replace(/\s+/g, ' ').trim()

function lev(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return max + 1
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)])
  for (let j = 1; j <= b.length; j++) dp[0][j] = j
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
  return dp[a.length][b.length]
}

// score of one query token against the words of a text (0 = no match)
function tokenScore(tok, words) {
  let best = 0
  for (const w of words) {
    if (w === tok) best = Math.max(best, 100)
    else if (w.startsWith(tok)) best = Math.max(best, 80)
    else if (tok.length > 2 && w.includes(tok)) best = Math.max(best, 55)
    else if (tok.length >= 3) {
      const max = tok.length <= 4 ? 1 : 2
      const d = Math.min(lev(tok, w, max), lev(tok, w.slice(0, tok.length), max) + 0.5)
      if (d <= max) best = Math.max(best, 45 - d * 10)
    }
  }
  return best
}

const STOP = new Set(['school', 'page', 'menu', 'option', 'the', 'of', 'for', 'a', 'an', 'and', 'in', 'to'])
// partial = true: words that match nothing are skipped (score is lowered) instead of rejecting the whole result
export function score(query, text, partial = false) {
  let toks = norm(query).split(' ').filter(Boolean)
  const keep = toks.filter((t) => !STOP.has(t)); if (keep.length) toks = keep
  if (!toks.length) return 0
  const words = norm(text).split(' ').filter(Boolean)
  let total = 0, hit = 0
  for (const t of toks) { const s = tokenScore(t, words); if (!s) { if (!partial) return 0; continue } total += s; hit++ }
  return hit ? (total / toks.length) : 0
}

// extra words so pages are found by what people call them
export const PAGE_WORDS = {
  attendance: 'attendance present absent roll call register', marks: 'marks result exam entry grades', homework: 'homework assignment', students: 'students pupils enrolled admission',
  staff: 'teachers staff faculty employees', users: 'users accounts login password roles', classes: 'classes sections grade class', admissions: 'admission requests new enrol enquiry',
  fees: 'fees voucher payments', 'fee-collection': 'fee collection receive payment cash voucher', 'class-fees': 'class fee status paid unpaid overdue defaulters', dues: 'dues outstanding overdue unpaid pending',
  'student-fees': 'student fees ledger', reports: 'reports summary collection', visitors: 'visitors gate pass guests', enquiries: 'enquiries inquiry leads', 'new-admission': 'new admission request',
  appointments: 'appointments meetings', 'student-search': 'student search directory', profile: 'profile password email account settings', timetable: 'timetable schedule periods routine',
  exams: 'exams datesheet paper schedule', results: 'results marks report card', announcements: 'announcements notices circular', calendar: 'calendar events holidays', subjects: 'subjects courses',
  'scan-attendance': 'qr scan camera id card student attendance', 'staff-attendance': 'qr staff teacher check in check out attendance poster', 'my-attendance': 'my check in check out qr scan arrival',
  'award-lists': 'award list marks sheet subject print', 'master-sheet': 'master sheet result cross check class', 'top-positions': 'top positions standing toppers rank', certificates: 'certificate slc bonafide character experience achievement', 'access-links': 'access link marks entry guest password', payroll: 'salary salaries payroll staff pay', expenses: 'expenses spending cost', idcards: 'id card cards qr print', 'online-payments': 'online payments jazzcash easypaisa claims', promotion: 'promote students next class', backup: 'backup restore recovery data', audit: 'audit logs activity history', settings: 'system settings school name logo', roles: 'roles permissions', security: 'security password profile',
  'paper-maker': 'paper maker question paper exam mcq section generate print test',
  campuses: 'schools campuses branches', admins: 'admin accounts principals', campus: 'campus',
}
