import StudentFees from './studentfees'
import Announcements from './announcements'
import { Link, Route, useNavigate } from 'react-router-dom'
import { Download, FileText, Megaphone, Printer, Star, ClipboardCheck, ShieldCheck, Award, Target, CalendarCheck } from 'lucide-react'
import { useData } from '../context/DataContext'
import { useAuth } from '../context/AuthContext'
import { Badge, Empty, PageHeader, Progress, Section, Stat, TableWrap, THead, Tabs } from '../components/ui'
import { ProfilePage } from './shared'
import { attendanceStats, cn, fmtDate, gradeOf, gradeTone, timeAgo, today } from '../lib/utils'
import { school } from '../config'
import { useState } from 'react'

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
function useMe() { const { user } = useAuth(); const { db } = useData(); return db.students.find((s) => s.id === user.studentId) }
const myMarks = (db, me) => db.markRows.filter((m) => m.studentId === me.id && m.submitted)
const resultRows = (db, me) => myMarks(db, me).map((m) => { const total = m.total || 100; return { subject: m.subject + (m.exam && m.exam !== 'mid' ? ` (${m.exam})` : ''), obtained: m.value, total, pct: (m.value / total) * 100 } }).sort((a, b) => a.subject.localeCompare(b.subject))
const totalsOf = (rows) => { const sum = rows.reduce((a, r) => a + r.obtained, 0); const max = rows.reduce((a, r) => a + r.total, 0); return { sum, max, pct: max ? (sum / max) * 100 : 0 } }
const mins = (s) => +s.split(':')[0] * 60 + +s.split(':')[1]
function periodsOf(rows) { const m = {}; rows.forEach((r) => (m[r.period + '|' + r.start + '|' + r.end] = { period: r.period, start: r.start, end: r.end })); return Object.values(m).sort((a, b) => mins(a.start) - mins(b.start)) }

function Unlinked() { return <><PageHeader serif={false} title="Student Portal" /><Section><Empty text="Your login is not linked to a student record yet. Ask the school administrator to link your account." /></Section></> }

function Dashboard() {
  const me = useMe(); const { db } = useData(); const nav = useNavigate()
  if (!me) return <Unlinked />
  const rows = resultRows(db, me); const t = totalsOf(rows)
  const st = attendanceStats(db, me.id)
  const dow = new Date().getDay(); const mine = db.timetable.filter((r) => r.cls === me.cls && r.day === dow - 1)
  const hm = new Date().getHours() * 60 + new Date().getMinutes()
  const state = (r) => (hm >= mins(r.end) ? 'Completed' : hm >= mins(r.start) ? 'In Progress' : 'Upcoming')
  const upcoming = db.exams.filter((e) => e.date >= today()).sort((a, b) => a.date.localeCompare(b.date))
  const ann = db.announcements[0]
  return (
    <>
      <PageHeader serif={false} eyebrow="Academic Portal › Classroom Desk" title={`Welcome back, ${me.name}`} subtitle={`Class ${me.cls} • Roll No. ${me.roll} • GRN-${me.grn} • Academic Session ${school.session}`}
        actions={<><button className="btn-soft" onClick={() => window.print()}><Printer size={15} />Print</button><button className="btn-primary" onClick={() => nav('exams')}><FileText size={15} />Examination Schedule</button></>} />
      <div className="grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-4">
        <Stat label="Overall Attendance" value={st.pct == null ? '—' : st.pct.toFixed(1) + '%'} icon={ClipboardCheck} sub={st.total ? `${st.p} Present • ${st.l} Leaves • ${st.a} Absent` : 'No attendance recorded yet'} />
        <Stat label="Next Exam" value={<span className="text-xl">{upcoming[0]?.subject || '—'}</span>} icon={CalendarCheck} sub={upcoming[0] ? `${fmtDate(upcoming[0].date, { weekday: 'short', month: 'short', day: 'numeric' })} • ${upcoming[0].time || ''}` : 'No exam scheduled'} />
        <Stat label="Latest Result" value={rows.length ? t.pct.toFixed(1) + '%' : '—'} badge={rows.length ? 'Grade ' + gradeOf(t.pct) : null} icon={Star} sub={rows.length ? `${rows.length} subject(s) published` : 'No results published yet'} />
        <Stat label="Latest Notice" value={<span className="text-lg leading-tight">{ann ? ann.title.slice(0, 40) + (ann.title.length > 40 ? '…' : '') : '—'}</span>} icon={Megaphone} sub={ann ? `${timeAgo(ann.at)} • ${ann.by}` : 'No notices'} />
      </div>
      <div className="mt-5 grid gap-5 xl:grid-cols-[1.5fr_1fr]">
        <div className="space-y-5">
          <Section title="Today's Class Timetable" subtitle={fmtDate(new Date(), { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })} right={<Badge tone="blue">{school.term}</Badge>}>
            <div className="space-y-2">{mine.length ? mine.sort((a, b) => mins(a.start) - mins(b.start)).map((c) => { const s = state(c); return <div key={c.id} className={cn('flex items-center gap-4 rounded-xl border p-3', s === 'In Progress' ? 'border-blue-200 bg-blue-50' : 'border-slate-100 bg-slate-50/50')}><div className="w-28 text-sm"><b className={s === 'In Progress' ? 'text-brand' : ''}>{c.start} – {c.end}</b><div className="text-[10px] uppercase text-slate-400">{c.period}</div></div><div className="flex-1"><b>{c.subject}</b><div className="text-xs text-slate-500">{[c.room, c.teacher].filter(Boolean).join(' • ')}</div></div><Badge tone={s === 'Completed' ? 'green' : s === 'In Progress' ? 'blue' : 'slate'} dot>{s}</Badge></div> }) : <Empty text="No classes scheduled today." />}</div>
            <Link to="timetable" className="mt-4 block border-t border-slate-100 pt-3 text-sm font-semibold text-brand">View Full Weekly Timetable →</Link>
          </Section>
          <Section title="Recent Results" subtitle={school.exam} pad={false}>
            {rows.length ? <><TableWrap><THead cols={['Subject', 'Max', 'Marks', 'Grade']} /><tbody>{rows.map((r) => <tr key={r.subject} className="border-b border-slate-100"><td className="td font-semibold">• {r.subject}</td><td className="td">{r.total}</td><td className="td font-bold">{r.obtained}</td><td className="td"><Badge tone={gradeTone(gradeOf(r.pct))}>{gradeOf(r.pct)}</Badge></td></tr>)}</tbody></TableWrap>
              <div className="m-4 flex flex-wrap items-center gap-6 rounded-xl bg-blue-50/70 p-4"><div><div className="label">Grand Total</div><b className="text-2xl">{t.sum}</b><span className="text-slate-500"> / {t.max}</span></div><div><div className="label">Aggregate</div><b className="text-2xl text-brand">{t.pct.toFixed(1)}%</b></div><div><div className="label">Overall Grade</div><b className="text-2xl">{gradeOf(t.pct)}</b></div><Link to="results" className="btn-primary ml-auto">View Full Report Card →</Link></div></> : <Empty text="Results will appear here once your teachers publish them." />}
          </Section>
        </div>
        <div className="space-y-5">
          <Section title="Upcoming Exams" right={<Badge>{upcoming.length} Papers</Badge>}>
            <div className="space-y-3">{upcoming.slice(0, 5).map((e) => <div key={e.id} className="rounded-xl border border-slate-100 bg-slate-50/50 p-3"><div className="flex justify-between"><b>{e.subject}</b><span className="font-mono text-[10px] text-slate-400">{e.code}</span></div><div className="text-xs text-slate-500">{fmtDate(e.date, { weekday: 'short', month: 'short', day: 'numeric' })} • {e.time} • {e.venue}</div></div>)}{!upcoming.length && <Empty text="No upcoming exams." />}</div>
          </Section>
          <Section title="Attendance Overview" right={<b className="text-xl text-emerald-700">{st.pct == null ? '—' : st.pct.toFixed(1) + '%'}</b>}>
            <Progress value={st.pct || 0} tone="green" /><div className="mt-1 text-right text-[11px] text-slate-400">Required: {school.minAttendance}% minimum</div>
            <div className="mt-3 grid grid-cols-3 gap-2 text-center">{[['Present', st.p, ''], ['Leave', st.l, ''], ['Absent', st.a, 'text-red-600']].map(([x, y, c]) => <div key={x} className="rounded-lg bg-blue-50/60 p-3"><div className="text-[11px] text-slate-500">{x}</div><div className={cn('text-xl font-bold', c)}>{y}</div></div>)}</div>
            <Link to="attendance" className="mt-3 block text-sm font-semibold text-brand">View Detailed Attendance Log →</Link>
          </Section>
          <Section title="Official Notices">{db.announcements.slice(0, 2).map((n) => <div key={n.id} className="mb-3 rounded-xl border border-slate-100 p-3"><div className="flex justify-between text-xs"><b className="text-brand">{n.by}</b><span className="text-slate-400">{fmtDate(n.at)}</span></div><div className="mt-1 font-semibold">{n.title}</div><p className="mt-1 line-clamp-2 text-xs text-slate-500">{n.body}</p></div>)}{!db.announcements.length && <Empty text="No notices." />}<Link to="announcements" className="text-sm font-semibold text-brand">View All Announcements →</Link></Section>
        </div>
      </div>
    </>
  )
}

function Attendance() {
  const me = useMe(); const { db } = useData()
  if (!me) return <Unlinked />
  const st = attendanceStats(db, me.id)
  const tone = { P: 'green', A: 'red', L: 'blue' }; const nm = { P: 'Present', A: 'Absent', L: 'Approved Leave' }
  return (
    <>
      <PageHeader serif={false} title="My Attendance" subtitle="Daily attendance record." />
      <div className="mb-5 grid gap-4 md:grid-cols-4"><Stat label="Attendance" value={st.pct == null ? '—' : st.pct.toFixed(1) + '%'} icon={ClipboardCheck} /><Stat label="Present" value={st.p} tone="green" /><Stat label="Leave" value={st.l} /><Stat label="Absent" value={st.a} tone="red" /></div>
      <Section pad={false}>{st.log.length ? <TableWrap><THead cols={['Date', 'Day', 'Status', 'Remarks']} /><tbody>{st.log.map((r) => <tr key={r.date} className="border-b border-slate-100"><td className="td font-semibold">{fmtDate(r.date)}</td><td className="td">{fmtDate(r.date, { weekday: 'long' })}</td><td className="td"><Badge tone={tone[r.status]} dot>{nm[r.status]}</Badge></td><td className="td text-slate-500">{r.note || '—'}</td></tr>)}</tbody></TableWrap> : <Empty text="No attendance recorded yet." />}</Section>
    </>
  )
}

function Timetable() {
  const me = useMe(); const { db } = useData()
  const dow = new Date().getDay(); const todayIdx = dow === 0 ? -1 : dow - 1
  const [dayView, setDayView] = useState('week')
  if (!me) return <Unlinked />
  const rows = db.timetable.filter((r) => r.cls === me.cls); const periods = periodsOf(rows)
  const shown = dayView === 'week' ? DAYS.map((_, i) => i) : [dayView]
  const hm = new Date().getHours() * 60 + new Date().getMinutes()
  const subjects = [...new Map(rows.map((r) => [r.subject, r])).values()]
  return (
    <>
      <PageHeader serif={false} title="Class Timetable" subtitle={`Class ${me.cls} • Academic Year ${school.session}`} actions={<button className="btn-primary" onClick={() => window.print()}><Download size={15} />Export PDF</button>} />
      {!rows.length ? <Section><Empty text="Timetable has not been published for your class yet." /></Section> : <>
        <div className="mb-4"><Tabs value={dayView} onChange={setDayView} tabs={[{ value: 'week', label: 'Whole Week' }, ...DAYS.map((d, i) => ({ value: i, label: d + (i === todayIdx ? ' • TODAY' : '') }))]} /></div>
        <Section pad={false}><div className="overflow-x-auto"><div className="grid min-w-[760px]" style={{ gridTemplateColumns: `130px repeat(${shown.length}, minmax(130px, 1fr))` }}>
          <div className="label border-b border-slate-200 p-3">Time & Period</div>{shown.map((i) => <div key={i} className={cn('label border-b border-slate-200 p-3', i === todayIdx && 'bg-blue-100 text-brand')}>{DAYS[i]}{i === todayIdx && <Badge tone="blue" className="ml-2 !py-0">TODAY</Badge>}</div>)}
          {periods.map((pp) => (
            <div key={pp.period + pp.start} className="contents"><div className="border-b border-slate-100 p-3 text-sm"><b className="text-brand">{pp.period}</b><div className="text-xs text-slate-500">{pp.start} – {pp.end}</div></div>
              {shown.map((i) => { const c = rows.find((r) => r.day === i && r.period === pp.period && r.start === pp.start); const now = i === todayIdx && hm >= mins(pp.start) && hm < mins(pp.end); return <div key={i} className={cn('border-b border-slate-100 p-1.5', i === todayIdx && 'bg-blue-50/50')}>{c ? <div className={cn('h-full rounded-lg border p-2 text-xs', now ? 'border-brand bg-brand text-white' : 'border-slate-200 bg-white')}><b className="block text-[13px]">{c.subject}</b><div className={now ? 'text-white/80' : 'text-slate-500'}>{c.teacher}</div><div className={cn('mt-0.5', now ? 'text-white/80' : 'text-brand')}>{c.room}{now && ' • Active'}</div></div> : <div className="flex h-full items-center justify-center text-slate-300">—</div>}</div> })}</div>))}
        </div></div></Section>
        <div className="mt-5 grid gap-5 lg:grid-cols-[2fr_1fr]"><Section title="Subject & Faculty Directory"><div className="grid gap-3 sm:grid-cols-2">{subjects.map((r) => <div key={r.subject} className="flex items-center gap-3 rounded-xl bg-blue-50/60 p-3"><span className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-100 text-[11px] font-bold text-brand">{r.subject.slice(0, 3).toUpperCase()}</span><div className="flex-1 text-sm"><b>{r.subject}</b><div className="text-xs text-slate-500">{r.teacher}</div></div>{r.room && <Badge tone="blue">{r.room}</Badge>}</div>)}</div></Section>
          <Section title="Weekly Load"><div className="text-4xl font-bold">{rows.length}</div><div className="text-xs text-slate-500">Periods scheduled per week</div></Section></div></>}
    </>
  )
}

function Exams() {
  const { db } = useData(); const me = useMe()
  const list = [...db.exams].sort((a, b) => a.date.localeCompare(b.date))
  return (
    <>
      <PageHeader serif={false} title="Examination Schedule" subtitle={`${school.exam} • venue and timing details.`} actions={<button className="btn-primary" onClick={() => window.print()}><Download size={15} />Print Schedule</button>} />
      {me && <div className="card mb-5 flex flex-wrap items-center justify-between gap-3 p-5"><div><div className="label">Candidate</div><div className="text-lg font-bold">{me.name}</div><div className="text-sm text-slate-500">Class {me.cls} • Roll #{me.roll} • GRN-{me.grn}</div></div></div>}
      <Section pad={false}>{list.length ? <TableWrap><THead cols={['Date', 'Subject', 'Code', 'Time', 'Venue / Seat']} /><tbody>{list.map((e) => <tr key={e.id} className="border-b border-slate-100"><td className="td font-semibold">{fmtDate(e.date, { weekday: 'short', month: 'short', day: 'numeric' })}</td><td className="td">{e.subject}</td><td className="td font-mono text-xs">{e.code}</td><td className="td">{e.time}</td><td className="td">{e.venue}</td></tr>)}</tbody></TableWrap> : <Empty text="No exams scheduled yet." />}</Section>
    </>
  )
}

function Results() {
  const me = useMe(); const { db } = useData()
  if (!me) return <Unlinked />
  const rows = resultRows(db, me); const t = totalsOf(rows); const passed = rows.length && rows.every((r) => r.pct >= school.passMark)
  return (
    <>
      <PageHeader serif={false} eyebrow="Examination" title="Academic Results & Progress Reports" subtitle={`${school.exam} • ${me.name} • Class ${me.cls} • GRN-${me.grn} • Roll #${me.roll}`} actions={<button className="btn-primary" onClick={() => window.print()}><Printer size={15} />Print Grade Sheet</button>} />
      {!rows.length ? <Section><Empty text="No results have been published for you yet." /></Section> : <>
        <div className="grid gap-4 md:grid-cols-3">
          <Stat label="Overall Score" value={t.pct.toFixed(1) + '%'} badge={'Grade ' + gradeOf(t.pct)} icon={Target} sub={<Progress value={t.pct} />} />
          <Stat label="Marks Scored" value={`${t.sum} / ${t.max}`} icon={FileText} sub={`${rows.length} subject evaluations`} />
          <Stat label="Result Status" value={<Badge tone={passed ? 'green' : 'red'} className="!text-base"><ShieldCheck size={15} />{passed ? 'PASSED' : 'NOT PASSED'}</Badge>} icon={Award} tone={passed ? 'green' : 'red'} sub={`Pass mark per subject: ${school.passMark}`} />
        </div>
        <Section className="mt-5" title="Statement of Marks" subtitle={school.exam} pad={false}>
          <TableWrap><THead cols={['Subject', 'Max', 'Pass', 'Obtained', 'Percentage', 'Grade']} /><tbody>{rows.map((r) => <tr key={r.subject} className="border-b border-slate-100"><td className="td font-semibold">{r.subject}</td><td className="td text-lg">{r.total}</td><td className="td text-lg text-slate-500">{Math.round((r.total * school.passMark) / 100)}</td><td className="td text-xl font-bold text-brand">{r.obtained}</td><td className="td text-lg">{r.pct.toFixed(1)}%</td><td className="td"><Badge tone={gradeTone(gradeOf(r.pct))}>{gradeOf(r.pct)}</Badge></td></tr>)}
            <tr className="bg-blue-50/80 font-bold"><td className="td">Σ Total</td><td className="td text-lg">{t.max}</td><td className="td text-lg text-slate-500">{rows.reduce((a, r) => a + Math.round((r.total * school.passMark) / 100), 0)}</td><td className="td text-xl text-brand">{t.sum}</td><td className="td text-lg">{t.pct.toFixed(1)}%</td><td className="td"><Badge tone="green">{gradeOf(t.pct)}</Badge></td></tr></tbody></TableWrap>
        </Section>
        <div className="mt-5 grid gap-5 lg:grid-cols-[1.6fr_1fr]">
          <Section title="Subject-Wise Performance" subtitle="Score vs pass mark">{rows.map((r) => <div key={r.subject} className="mb-4"><div className="mb-1 flex justify-between text-xs"><span>{r.subject}</span><b className="text-brand">{r.pct.toFixed(0)}%</b></div><div className="relative h-2.5 rounded-full bg-blue-100"><div className="absolute h-full rounded-full bg-brand" style={{ width: r.pct + '%' }} /><div className="absolute top-[-3px] h-4 w-0.5 bg-slate-500" style={{ left: school.passMark + '%' }} /></div></div>)}</Section>
          <Section title="Grading Scale">{[['A+', '90% – 100%'], ['A', '80% – 89%'], ['B+', '70% – 79%'], ['B', '60% – 69%'], ['C', '50% – 59%'], ['D', '40% – 49%'], ['F', 'Below 40%']].map(([a, b]) => <div key={a} className="mb-2 flex items-center gap-3 rounded-lg bg-blue-50/60 p-2.5"><Badge tone={gradeTone(a)} className="w-10 justify-center">{a}</Badge><b className="flex-1 text-sm">{b}</b></div>)}</Section></div></>}
    </>
  )
}

function Homework() {
  const me = useMe(); const { db } = useData()
  if (!me) return <Unlinked />
  const list = db.homework.filter((h) => h.cls === me.cls).sort((a, b) => (a.due || '9999').localeCompare(b.due || '9999'))
  const state = (h) => (!h.due ? ['slate', 'No due date'] : h.due < today() ? ['red', 'Past due'] : h.due === today() ? ['amber', 'Due today'] : ['green', 'Upcoming'])
  return (
    <>
      <PageHeader serif={false} title="Homework" subtitle={`Assignments for Class ${me.cls}.`} />
      <div className="space-y-4">{list.map((h) => { const [tone, label] = state(h); return (
        <div key={h.id} className="card p-5"><div className="flex flex-wrap items-center justify-between gap-2"><div><div className="text-lg font-bold">{h.title}</div><div className="text-sm text-slate-500">{h.subject || 'General'} • Assigned by {h.by || 'Teacher'}</div></div><div className="text-right"><Badge tone={tone}>{label}</Badge>{h.due && <div className="mt-1 text-xs text-slate-500">Due {fmtDate(h.due)}</div>}</div></div></div>) })}
        {!list.length && <Section><Empty text="No homework assigned to your class yet." /></Section>}
      </div>
    </>
  )
}

function AnnouncementsOld() {
  const { db } = useData()
  return (<><PageHeader serif={false} title="Announcements" subtitle="Official notices from the school." /><div className="space-y-4">{db.announcements.map((n) => <div key={n.id} className="card p-5"><div className="flex items-center justify-between text-xs"><Badge tone="blue">{n.by}</Badge><span className="text-slate-400">{fmtDate(n.at)}</span></div><h3 className="mt-2 text-lg font-bold">{n.title}</h3><p className="mt-1 text-sm text-slate-600">{n.body}</p></div>)}{!db.announcements.length && <Section><Empty text="No announcements yet." /></Section>}</div></>)
}

export default function Student() {
  return (<><Route index element={<Dashboard />} /><Route path="attendance" element={<Attendance />} /><Route path="timetable" element={<Timetable />} /><Route path="homework" element={<Homework />} /><Route path="exams" element={<Exams />} /><Route path="fees" element={<StudentFees />} /><Route path="results" element={<Results />} /><Route path="announcements" element={<Announcements />} /><Route path="profile" element={<ProfilePage />} /></>)
}
