import { useMemo, useState } from 'react'
import { AlertTriangle, BarChart3 } from 'lucide-react'
import { useData } from '../context/DataContext'
import { Avatar } from './ui'

const STREAK = 3
// Chart of the most-absent students + blinking alert for students absent 3+ days in a row.
// `classes` (optional) limits the data to those classes (used on the teacher dashboard).
export function useAbsence(classes) {
  const { db } = useData()
  return useMemo(() => {
    const per = {}
    Object.entries(db.attendance).forEach(([k, v]) => { const date = k.split('|')[0]; Object.entries(v.recs || {}).forEach(([sid, r]) => { (per[sid] ||= []).push({ date, st: r.status }) }) })
    const list = db.students.filter((s) => !classes || classes.includes(s.cls)).map((s) => {
      const log = (per[s.id] || []).sort((a, b) => b.date.localeCompare(a.date))
      const absent = log.filter((x) => x.st === 'A').length
      let streak = 0; for (const x of log) { if (x.st === 'A') streak++; else break }
      return { s, absent, streak, days: log.length, last: log[0]?.date }
    })
    const day = {}
    Object.entries(db.attendance).forEach(([k, v]) => { const [date, cls] = k.split('|'); if (classes && !classes.includes(cls)) return; day[date] = (day[date] || 0) + Object.values(v.recs || {}).filter((r) => r.status === 'A').length })
    const trend = Object.entries(day).sort((a, b) => a[0].localeCompare(b[0])).slice(-14)
    return { trend, top: list.filter((x) => x.absent > 0).sort((a, b) => b.absent - a.absent || b.streak - a.streak).slice(0, 6), alerts: list.filter((x) => x.streak >= STREAK).sort((a, b) => b.streak - a.streak) }
  }, [db.attendance, db.students, classes && classes.join('|')])
}

const COLORS = ['#12804f', '#f5a524', '#0ea5a4', '#6366f1', '#ec4899', '#84cc16', '#94a3b8']

function LineChart({ data }) {
  if (!data.length) return <div className="py-12 text-center text-sm text-slate-400">No attendance recorded yet.</div>
  const W = 600, H = 220, P = { l: 30, r: 14, t: 16, b: 30 }
  const max = Math.max(3, ...data.map((d) => d[1])), x = (i) => P.l + (data.length === 1 ? (W - P.l - P.r) / 2 : (i * (W - P.l - P.r)) / (data.length - 1)), y = (v) => P.t + (1 - v / max) * (H - P.t - P.b)
  const pts = data.map((d, i) => [x(i), y(d[1])]), line = pts.map((p, i) => (i ? 'L' : 'M') + p[0] + ' ' + p[1]).join(' ')
  const ticks = [0, Math.round(max / 2), max]
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full">
      <defs><linearGradient id="absArea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#12804f" stopOpacity=".28" /><stop offset="1" stopColor="#12804f" stopOpacity="0" /></linearGradient></defs>
      {ticks.map((t) => <g key={t}><line x1={P.l} x2={W - P.r} y1={y(t)} y2={y(t)} stroke="#e2e8f0" strokeDasharray="4 4" /><text x={P.l - 6} y={y(t) + 4} textAnchor="end" fontSize="10" fill="#94a3b8">{t}</text></g>)}
      <path d={`${line} L${pts[pts.length - 1][0]} ${H - P.b} L${pts[0][0]} ${H - P.b} Z`} fill="url(#absArea)" />
      <path d={line} fill="none" stroke="#12804f" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
      {pts.map((p, i) => <g key={i}><circle cx={p[0]} cy={p[1]} r="5" fill="#fff" stroke={data[i][1] >= max && max > 3 ? '#dc2626' : '#f5a524'} strokeWidth="3"><title>{data[i][0]}: {data[i][1]} absent</title></circle>
        <text x={p[0]} y={p[1] - 10} textAnchor="middle" fontSize="10" fontWeight="700" fill="#064e3b">{data[i][1]}</text>
        {(data.length < 9 || i % 2 === 0) && <text x={p[0]} y={H - 10} textAnchor="middle" fontSize="10" fill="#64748b">{data[i][0].slice(5).split('-').reverse().join('/')}</text>}</g>)}
    </svg>
  )
}

function Donut({ top }) {
  if (!top.length) return <div className="py-12 text-center text-sm text-slate-400">No absences recorded yet.</div>
  const total = top.reduce((a, x) => a + x.absent, 0), R = 70, C = 2 * Math.PI * R; let off = 0
  return (
    <div className="flex flex-wrap items-center justify-center gap-6">
      <svg viewBox="0 0 200 200" className="h-48 w-48 -rotate-90">
        <circle cx="100" cy="100" r={R} fill="none" stroke="#f1f5f9" strokeWidth="26" />
        {top.map((x, i) => { const len = (x.absent / total) * C, el = <circle key={x.s.id} cx="100" cy="100" r={R} fill="none" stroke={COLORS[i % COLORS.length]} strokeWidth="26" strokeDasharray={`${len - 1.5} ${C - len + 1.5}`} strokeDashoffset={-off}><title>{x.s.name}: {x.absent}</title></circle>; off += len; return el })}
        <g className="rotate-90" style={{ transformOrigin: '100px 100px' }}><text x="100" y="98" textAnchor="middle" fontSize="28" fontWeight="800" fill="#064e3b">{total}</text><text x="100" y="116" textAnchor="middle" fontSize="10" fill="#64748b">absences</text></g>
      </svg>
      <div className="min-w-[180px] flex-1 space-y-2 text-sm">{top.map((x, i) => (
        <div key={x.s.id} className="flex items-center gap-2"><span className="h-3 w-3 shrink-0 rounded-full" style={{ background: COLORS[i % COLORS.length] }} /><span className="min-w-0 flex-1 truncate"><b>{x.s.name}</b> <span className="text-xs text-slate-400">{x.s.cls}</span></span><b>{x.absent}</b>
          {x.streak >= STREAK && <span className="blink-red rounded-full bg-red-600 px-1.5 py-0.5 text-[10px] font-bold text-white">{x.streak} in a row</span>}</div>))}</div>
    </div>
  )
}

export default function AbsenceInsights({ classes }) {
  const { top, alerts, trend } = useAbsence(classes)
  const [view, setView] = useState('trend')
  return (
    <div className="mb-5 grid gap-5 lg:grid-cols-5">
      <div className="card p-5 lg:col-span-3">
        <div className="mb-4 flex flex-wrap items-center gap-2"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-soft text-brand"><BarChart3 size={18} /></span><div className="flex-1"><h3 className="font-bold">{view === 'trend' ? 'Daily Absences' : 'Most Absent Students'}</h3><p className="text-xs text-slate-500">{view === 'trend' ? 'Number of absent students per day (last 14 days with attendance)' : 'Share of total absences by student'}</p></div>
          <div className="inline-flex rounded-lg bg-emerald-50 p-1 text-xs font-semibold">{[['trend', 'Trend'], ['students', 'By student']].map(([v, l]) => <button key={v} onClick={() => setView(v)} className={`rounded-md px-3 py-1 ${view === v ? 'bg-brand text-white' : 'text-slate-500'}`}>{l}</button>)}</div></div>
        {view === 'trend' ? <LineChart data={trend} /> : <Donut top={top} />}
      </div>
      <div className={`card p-5 lg:col-span-2 ${alerts.length ? 'border-red-200 bg-red-50/40' : ''}`}>
        <div className="mb-4 flex items-center gap-2"><span className={`flex h-9 w-9 items-center justify-center rounded-xl ${alerts.length ? 'blink-red bg-red-600 text-white' : 'bg-brand-soft text-brand'}`}><AlertTriangle size={18} /></span><div><h3 className="font-bold">Absent {STREAK}+ Days in a Row</h3><p className="text-xs text-slate-500">Contact the parents of these students</p></div></div>
        {alerts.length ? <div className="max-h-72 space-y-2 overflow-y-auto">{alerts.map(({ s, streak, last }) => (
          <div key={s.id} className="flex items-center gap-3 rounded-xl border border-red-100 bg-white p-2.5">
            <Avatar name={s.name} photo={s.photo} size={34} /><div className="min-w-0 flex-1"><div className="truncate text-sm font-semibold">{s.name}</div><div className="truncate text-[11px] text-slate-500">{s.cls} • {s.phone || s.guardianPhone || 'no phone'} • last {last}</div></div>
            <span className="blink-red rounded-full bg-red-600 px-2 py-1 text-[11px] font-bold text-white">{streak} days</span>
          </div>))}</div> : <div className="py-10 text-center text-sm text-slate-400">No student is continuously absent. 🎉</div>}
      </div>
    </div>
  )
}
