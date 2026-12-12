export const iso = (d) => new Date(d).toISOString().slice(0, 10)
export const today = () => iso(new Date())
export const offsetDay = (n, base = new Date()) => { const d = new Date(base); d.setDate(d.getDate() + n); return iso(d) }
export const daysBetween = (a, b) => Math.round((new Date(b) - new Date(a)) / 86400000)
import { school } from '../config'
export const money = (n) => school.currency + ' ' + Number(n || 0).toLocaleString('en-US')
export const num = (n) => Number(n || 0).toLocaleString('en-US')
export const fmtDate = (d, opt = { month: 'short', day: 'numeric', year: 'numeric' }) => (d ? new Date(d).toLocaleDateString('en-US', opt) : '—')
export const fmtLong = (d = new Date()) => new Date(d).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })
export const fmtTime = (d) => new Date(d).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
export const initials = (n = '') => n.split(' ').filter(Boolean).slice(0, 2).map((s) => s[0]).join('').toUpperCase()
export const uid = (p = 'id') => p + '_' + Math.random().toString(36).slice(2, 9)
export const cn = (...a) => a.filter(Boolean).join(' ')
export const gradeOf = (p) => (p >= 90 ? 'A+' : p >= 80 ? 'A' : p >= 70 ? 'B+' : p >= 60 ? 'B' : p >= 50 ? 'C' : p >= 40 ? 'D' : 'F')
export const gradeTone = (g) => (g === 'A+' ? 'green' : g === 'A' ? 'blue' : g === 'F' || g === 'D' ? 'red' : 'slate')
export const timeAgo = (t) => {
  const m = Math.max(1, Math.round((Date.now() - new Date(t)) / 60000))
  if (m < 60) return m + 'm ago'
  if (m < 1440) return Math.round(m / 60) + 'h ago'
  return Math.round(m / 1440) + 'd ago'
}
export const voucherStatus = (v, t = today()) => {
  const out = v.payable - v.paid
  if (out <= 0) return 'paid'
  const late = daysBetween(v.due, t)
  if (late > 30) return 'critical'
  if (late > 0) return v.paid > 0 ? 'partial-overdue' : 'overdue'
  if (late === 0 || late > -3) return 'due-soon'
  return v.paid > 0 ? 'partial' : 'unpaid'
}
// attendance summary for one student from db.attendance ({ 'date|cls': { recs: { [studentId]: {status} } } })
export const attendanceStats = (db, studentId) => {
  const log = []
  Object.entries(db.attendance).forEach(([k, v]) => { const r = v.recs[studentId]; if (r) log.push({ date: k.split('|')[0], status: r.status, note: r.remark }) })
  log.sort((a, b) => b.date.localeCompare(a.date))
  const p = log.filter((x) => x.status === 'P').length, a = log.filter((x) => x.status === 'A').length, l = log.filter((x) => x.status === 'L').length
  return { log, p, a, l, total: log.length, pct: log.length ? ((p + l) / log.length) * 100 : null }
}
