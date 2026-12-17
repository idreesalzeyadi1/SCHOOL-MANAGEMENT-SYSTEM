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

export function score(query, text) {
  const toks = norm(query).split(' ').filter(Boolean)
  if (!toks.length) return 0
  const words = norm(text).split(' ').filter(Boolean)
  let total = 0
  for (const t of toks) { const s = tokenScore(t, words); if (!s) return 0; total += s }
  return total / toks.length
}

// extra words so pages are found by what people call them
export const PAGE_WORDS = {
  attendance: 'attendance present absent roll call register', marks: 'marks result exam entry grades', homework: 'homework assignment', students: 'students pupils enrolled admission',
  staff: 'teachers staff faculty employees', users: 'users accounts login password roles', classes: 'classes sections grade class', admissions: 'admission requests new enrol enquiry',
  fees: 'fees voucher payments', 'fee-collection': 'fee collection receive payment cash voucher', 'class-fees': 'class fee status paid unpaid overdue defaulters', dues: 'dues outstanding overdue unpaid pending',
  'student-fees': 'student fees ledger', reports: 'reports summary collection', visitors: 'visitors gate pass guests', enquiries: 'enquiries inquiry leads', 'new-admission': 'new admission request',
  appointments: 'appointments meetings', 'student-search': 'student search directory', profile: 'profile password email account settings', timetable: 'timetable schedule periods routine',
  exams: 'exams datesheet paper schedule', results: 'results marks report card', announcements: 'announcements notices circular', calendar: 'calendar events holidays', subjects: 'subjects courses',
  campuses: 'schools campuses branches', admins: 'admin accounts principals', campus: 'campus',
}
