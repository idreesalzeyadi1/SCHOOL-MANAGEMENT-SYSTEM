import { useMemo, useState } from 'react'
import { Route, useNavigate } from 'react-router-dom'
import { ArrowRight, CheckCircle2, ClipboardCheck, Lock, TrendingUp, UserX, CalendarX2, NotebookPen, ShieldCheck } from 'lucide-react'
import { useData } from '../context/DataContext'
import { useAuth } from '../context/AuthContext'
import { Avatar, Badge, Empty, Field, PageHeader, Pager, Section, TableWrap, THead, useToast } from '../components/ui'
import { ProfilePage } from './shared'
import { attendanceStats, cn, fmtLong, gradeOf, gradeTone, today } from '../lib/utils'
import { school } from '../config'
import { can } from '../lib/perms'
import { AttendanceSheet } from './attendance'

// Classes & subjects for this teacher: classes from the Staff record + classes where they are class teacher.
// As class teacher they get ALL subjects of that class; elsewhere only their own subjects.
function useMine() {
  const { user } = useAuth(); const { db } = useData()
  const me = db.staff.find((s) => s.id === user.teacherId)
  const allClasses = [...new Set(db.students.map((s) => s.cls))].sort()
  const ct = user.classTeacherOf || []
  const own = me?.classes?.length || ct.length ? [...new Set([...(me?.classes || []), ...ct])].sort() : []
  const classes = own.length ? own : allClasses
  const split = (me?.subject || '').split(/[,&/]/).map((x) => x.trim()).filter(Boolean)
  const mySubjects = split.length ? split : db.subjects.map((s) => s.name)
  const allSubjects = db.subjects.length ? db.subjects.map((s) => s.name) : mySubjects
  const subjectsFor = (c) => (ct.includes(c) ? allSubjects : mySubjects)
  const subjects = [...new Set(classes.flatMap(subjectsFor))]
  return { me, classes, subjects, subjectsFor, classTeacherOf: ct, assigned: own.length > 0 }
}
const Gate = ({ k, children }) => { const { user } = useAuth(); return can(user, k) ? children : <NoAccess /> }
const NoAccess = () => <><PageHeader serif={false} title="Not allowed" /><Section><Empty text="You do not have permission for this page. Ask the administrator." /></Section></>

function Dashboard() {
  const { user } = useAuth(); const { db } = useData(); const nav = useNavigate(); const { classes, subjects, assigned, classTeacherOf } = useMine()
  const done = (c) => db.attendance[`${today()}|${c}`]
  const total = classes.length * Math.max(1, subjects.length)
  const subm = Object.entries(db.marks).filter(([k, m]) => m.submitted && classes.includes(k.split('|')[1])).length
  return (
    <>
      <div className="mb-2 flex flex-wrap items-center gap-2 text-xs text-slate-500"><span className="h-2 w-2 rounded-full bg-brand" />Welcome back, {user.name}<span>•</span>{fmtLong()}<span>•</span>Academic Session {school.session}</div>
      <PageHeader serif={false} title="Teacher Dashboard" subtitle="Manage daily attendance and examination marks for your assigned classes." />
      {!assigned && <div className="mb-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">No classes are assigned to you yet — showing all classes. Ask the administrator to assign classes in Teachers & Staff.</div>}
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="card border-t-4 border-t-blue-200 p-6">
          <div className="flex items-start justify-between"><span className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-soft text-brand"><ClipboardCheck /></span><Badge tone="blue" dot>Daily Roll Call</Badge></div>
          <h2 className="mt-4 text-2xl font-bold">Student Attendance</h2><p className="mt-1 text-sm text-slate-500">Daily roll call for the class you are class teacher of.</p>
          <div className="mt-4 rounded-xl bg-blue-50/60 p-4"><div className="label mb-3">Today's class rosters</div>{classTeacherOf.length ? classTeacherOf.map((c) => { const d = done(c); const n = d ? Object.values(d.recs).filter((r) => r.status === 'A').length : 0; return <div key={c} className="flex items-center justify-between border-b border-slate-200 py-2 text-sm last:border-0"><span className="flex items-center gap-2"><span className={cn('h-2 w-2 rounded-full', d ? 'bg-emerald-600' : 'bg-red-600')} /><b>Class {c}</b></span>{d ? <span className="text-xs text-emerald-700">{d.locked ? 'Locked' : 'Draft'} • {Object.values(d.recs).length - n} Present, {n} Absent</span> : <Badge tone="red">Pending today</Badge>}</div> }) : <Empty text="Attendance is taken by the class teacher only." />}</div>
          {classTeacherOf.length > 0 && <div className="mt-6"><button className="btn-primary" onClick={() => nav('attendance')}>Mark Attendance <ArrowRight size={16} /></button></div>}
        </div>
        <div className="card border-t-4 border-t-emerald-700 p-6">
          <div className="flex items-start justify-between"><span className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-soft text-brand"><NotebookPen /></span><Badge tone="blue" dot>{school.exam}</Badge></div>
          <h2 className="mt-4 text-2xl font-bold">Examination Marks</h2><p className="mt-1 text-sm text-slate-500">Enter marks for your subjects and classes.</p>
          <div className="mt-4 rounded-xl bg-blue-50/60 p-4 text-sm"><div className="grid grid-cols-2 gap-3"><div><div className="text-xs text-slate-500">Subjects:</div><b>{subjects.join(', ') || '—'}</b></div><div><div className="text-xs text-slate-500">Classes:</div><b>{classes.join(', ') || '—'}</b></div><div><div className="text-xs text-slate-500">Batch status:</div><b className="text-emerald-700">{subm} of {total} mark sheets submitted</b></div></div></div>
          <div className="mt-6"><button className="btn-primary" onClick={() => nav('marks')}>Enter Exam Marks <ArrowRight size={16} /></button></div>
        </div>
      </div>
      <div className="card mt-5 flex flex-wrap items-center gap-3 p-4 text-sm"><b>Assigned classes:</b>{classes.map((c) => <Badge key={c} tone={classTeacherOf.includes(c) ? 'green' : 'blue'} className="!text-xs">Class {c}{classTeacherOf.includes(c) ? ' • Class Teacher' : ''}</Badge>)}{!classes.length && <span className="text-slate-400">None</span>}</div>
    </>
  )
}

function Attendance() {
  const { classTeacherOf } = useMine()
  if (!classTeacherOf.length) return <><PageHeader serif={false} title="Attendance" /><Section><Empty text="Attendance is taken by the class teacher only. You are not assigned as a class teacher." /></Section></>
  return <AttendanceSheet classes={classTeacherOf} />
}

function Marks() {
  const { db, saveMarks } = useData(); const toast = useToast(); const { classes, subjectsFor } = useMine(); const { user } = useAuth()
  const opts = classes.flatMap((c) => subjectsFor(c).map((s) => [c, s]))
  const [oi, setOi] = useState(0); const [local, setLocal] = useState({}); const [page, setPage] = useState(1)
  if (!opts.length) return <><PageHeader serif={false} title="Marks Entry" /><Section><Empty text="No classes or subjects assigned yet." /></Section></>
  const [cls, subj] = opts[Math.min(oi, opts.length - 1)]
  const roster = db.students.filter((s) => s.cls === cls).sort((a, b) => a.roll - b.roll)
  const key = `mid|${cls}|${subj}`; const saved = db.marks[key]; const locked = saved?.submitted
  const vals = { ...(saved?.vals || {}), ...(local[key] || {}) }
  const entered = roster.filter((s) => vals[s.id] !== undefined && vals[s.id] !== '')
  const nums = entered.map((s) => Number(vals[s.id]))
  const avg = nums.length ? nums.reduce((a, b) => a + b, 0) / nums.length : 0
  const per = 10, pages = Math.max(1, Math.ceil(roster.length / per))
  const set = (id, v) => { if (locked) return; if (v !== '' && (Number(v) < 0 || Number(v) > 100)) return toast('Marks must be between 0 and 100'); setLocal((l) => ({ ...l, [key]: { ...(l[key] || {}), [id]: v } })) }
  const submit = (final) => { if (final && entered.length < roster.length) return toast(`Enter marks for all ${roster.length} students before final submission`); saveMarks(key, vals, final); setLocal((l) => ({ ...l, [key]: undefined })); toast(final ? 'Marks submitted to Admin and locked' : 'Draft saved') }
  return (
    <>
      <PageHeader serif={false} eyebrow="Teacher Portal › Marks Entry" title={`Marks Entry — ${school.exam}`} subtitle="Enter subject scores for your students (out of 100)." />
      <div className="mb-4 flex items-center gap-3 rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 text-sm"><ShieldCheck className="text-emerald-700" size={20} /><span><b>Entry open.</b> Final submission locks the mark sheet; changes afterwards need an administrator.</span></div>
      <div className="mb-4 grid gap-4 md:grid-cols-3"><div className="card p-5"><div className="label">Class & Subject</div><select className="mt-2 w-full bg-transparent text-lg font-bold outline-none" value={Math.min(oi, opts.length - 1)} onChange={(e) => { setOi(Number(e.target.value)); setPage(1) }}>{opts.map((o, i) => <option key={i} value={i}>Class {o[0]} — {o[1]}</option>)}</select></div><div className="card p-5"><div className="label">Assessment</div><div className="mt-2 text-lg font-bold">{school.exam}</div></div><div className="card p-5"><div className="label">Grading</div><div className="mt-2 flex gap-6"><div><b className="text-2xl">100</b><div className="text-xs text-slate-500">Max marks</div></div><div><b className="text-2xl text-emerald-700">{school.passMark}</b><div className="text-xs text-slate-500">Pass mark</div></div></div></div></div>
      <Section pad={false}>
        <div className="flex flex-wrap items-center justify-between gap-2 bg-blue-50/70 px-5 py-3"><span className="font-semibold">Score sheet <Badge tone="blue" className="ml-2">{entered.length} of {roster.length} entered</Badge></span><span className="text-xs text-slate-500">Validation: 0–100</span></div>
        {roster.length ? <TableWrap><THead cols={['Roll No.', 'Student', 'Attendance %', 'Obtained Marks', 'Max', 'Grade', 'State']} /><tbody>{roster.slice((page - 1) * per, page * per).map((s) => { const v = vals[s.id]; const has = v !== undefined && v !== ''; const g = has ? gradeOf(Number(v)) : null; const st = attendanceStats(db, s.id); return (
          <tr key={s.id} className="border-b border-slate-100"><td className="td font-bold text-brand">#{s.roll}</td><td className="td"><div className="font-semibold">{s.name}</div><div className="text-xs text-slate-500">GRN-{s.grn}</div></td><td className="td">{st.pct == null ? '—' : Math.round(st.pct) + '%'}</td><td className="td"><input disabled={locked} type="number" className="input !w-24 text-center text-base font-semibold" value={v ?? ''} onChange={(e) => set(s.id, e.target.value)} /></td><td className="td text-slate-400">100</td><td className="td">{has ? <Badge tone={gradeTone(g)}>{v}% • {g}</Badge> : <span className="text-slate-300">—</span>}</td><td className="td"><Badge>{locked ? 'Submitted' : 'Draft'}</Badge></td></tr>) })}</tbody></TableWrap> : <Empty text="No students enrolled in this class yet." />}
        <Pager page={page} pages={pages} setPage={setPage} label="" />
        <div className="grid gap-4 rounded-b-xl bg-blue-50/70 px-5 py-4 text-sm sm:grid-cols-4">{[['Entry progress', `${entered.length}/${roster.length}`], ['Class average', avg.toFixed(1) + '%'], ['Highest', nums.length ? Math.max(...nums) + ' / 100' : '—'], ['Lowest', nums.length ? Math.min(...nums) + ' / 100' : '—']].map(([a, b]) => <div key={a}><div className="label">{a}</div><div className="mt-1 text-base font-bold">{b}</div></div>)}</div>
      </Section>
      <div className="mt-4 flex flex-wrap items-center gap-4 rounded-xl border border-red-100 bg-red-50 p-4"><span className="flex h-10 w-10 items-center justify-center rounded-full bg-red-100 text-red-600"><Lock size={18} /></span><div className="min-w-[260px] flex-1 text-sm"><b className="text-red-700">Submission notice</b><p className="text-xs text-red-800/80">After final submission the marks are visible to students and locked. Amendments require an administrator.</p></div><button className="btn-soft" disabled={locked} onClick={() => submit(false)}>Save as Draft</button><button className="btn-primary" disabled={locked || !roster.length} onClick={() => submit(true)}><Lock size={15} />Submit Final Marks</button></div>
    </>
  )
}

function Homework() {
  const { db, add } = useData(); const toast = useToast(); const { user } = useAuth(); const { classes, subjectsFor } = useMine()
  const [f, setF] = useState({ title: '', cls: '', subject: '', due: '' })
  const c = f.cls || classes[0] || ''
  const mine = db.homework.filter((h) => classes.includes(h.cls))
  const save = () => { if (!f.title.trim() || !c) return toast('Title and class are required'); add('homework', { title: f.title, cls: c, subject: f.subject || subjectsFor(c)[0] || '', due: f.due, by: user.name }); setF({ title: '', cls: '', subject: '', due: '' }); toast('Homework added') }
  return (
    <>
      <PageHeader serif={false} eyebrow="Teacher Portal › Homework" title="Homework & Assignments" subtitle="Assign work to your classes." />
      <div className="card mb-4 grid gap-4 p-5 md:grid-cols-5">
        <div className="md:col-span-2"><Field label="Title"><input className="input" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field></div>
        <Field label="Class"><select className="input" value={c} onChange={(e) => setF({ ...f, cls: e.target.value })}>{classes.map((x) => <option key={x} value={x}>Class {x}</option>)}</select></Field>
        <Field label="Subject"><select className="input" value={f.subject || subjectsFor(c)[0] || ''} onChange={(e) => setF({ ...f, subject: e.target.value })}>{subjectsFor(c).map((x) => <option key={x}>{x}</option>)}</select></Field>
        <Field label="Due date"><input className="input" type="date" value={f.due} onChange={(e) => setF({ ...f, due: e.target.value })} /></Field>
        <div className="md:col-span-5"><button className="btn-primary" onClick={save}>Add homework</button></div>
      </div>
      <Section pad={false}>{mine.length ? <TableWrap><THead cols={['Title', 'Class', 'Subject', 'Due', 'By']} /><tbody>{mine.map((h) => <tr key={h.id} className="border-b border-slate-100"><td className="td font-semibold">{h.title}</td><td className="td">{h.cls}</td><td className="td">{h.subject}</td><td className="td">{h.due || '—'}</td><td className="td">{h.by}</td></tr>)}</tbody></TableWrap> : <Empty text="No homework yet." />}</Section>
    </>
  )
}

function MyStudents() {
  const { db } = useData(); const { user } = useAuth(); const { classes } = useMine()
  const rows = db.students.filter((s) => classes.includes(s.cls)).sort((a, b) => a.cls.localeCompare(b.cls) || a.roll - b.roll)
  return (
    <>
      <PageHeader serif={false} eyebrow="Teacher Portal › My Students" title="My Students" subtitle="Students of your assigned classes." />
      <Section pad={false}>{rows.length ? <TableWrap><THead cols={['Class', 'Roll', 'Student', 'Guardian', 'Contact']} /><tbody>{rows.map((s) => <tr key={s.id} className="border-b border-slate-100"><td className="td">{s.cls}</td><td className="td">#{s.roll}</td><td className="td"><div className="flex items-center gap-3"><Avatar name={s.name} size={32} /><b>{s.name}</b></div></td><td className="td">{s.father}</td><td className="td font-mono text-xs">{s.phone}</td></tr>)}</tbody></TableWrap> : <Empty text="No students in your classes yet." />}</Section>
    </>
  )
}

export default function Teacher() {
  return (<><Route index element={<Dashboard />} /><Route path="attendance" element={<Gate k="attendance"><Attendance /></Gate>} /><Route path="marks" element={<Gate k="marks"><Marks /></Gate>} /><Route path="homework" element={<Gate k="homework"><Homework /></Gate>} /><Route path="students" element={<Gate k="students"><MyStudents /></Gate>} /><Route path="profile" element={<ProfilePage />} /></>)
}
