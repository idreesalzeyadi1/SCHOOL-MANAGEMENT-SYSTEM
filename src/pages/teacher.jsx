import Announcements from './announcements'
import ScanAttendance from './scanattendance'
import MyAttendance from './myattendance'
import StaffAttendance from './staffattendance'
import AbsenceInsights from '../components/AbsenceInsights'
import { useMemo, useState } from 'react'
import { Route, useNavigate } from 'react-router-dom'
import { ArrowRight, CheckCircle2, ClipboardCheck, Lock, TrendingUp, UserX, CalendarX2, NotebookPen, ShieldCheck } from 'lucide-react'
import { useData } from '../context/DataContext'
import { useAuth } from '../context/AuthContext'
import { Avatar, Badge, Empty, Field, PageHeader, Pager, Section, TableWrap, THead, useToast } from '../components/ui'
import { ProfilePage } from './shared'
import { attendanceStats, cn, fmtLong, gradeOf, gradeTone, today } from '../lib/utils'
import { school } from '../config'
import { can, assignmentsOf } from '../lib/perms'
import { AttendanceSheet } from './attendance'
import { MarksSheet, useExams, examLabel } from './marks'

// Classes & subjects for this teacher: classes from the Staff record + classes where they are class teacher.
// As class teacher they get ALL subjects of that class; elsewhere only their own subjects.
function useMine() {
  const { user } = useAuth(); const { db } = useData()
  const me = db.staff.find((s) => s.id === user.teacherId)
  const ct = user.classTeacherOf || []
  const pairs = assignmentsOf(me)                      // exactly the (class, subject) pairs the admin allotted
  const classes = [...new Set([...pairs.map((p) => p.cls), ...ct])].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
  const classSubjects = (c) => db.classes.find((x) => x.name === c)?.subjects || []
  const subjectsFor = (c) => { const s = pairs.filter((p) => p.cls === c).map((p) => p.subject); return s.length ? s : classSubjects(c) }
  const subjects = [...new Set(pairs.map((p) => p.subject))]
  return { me, classes, subjects, pairs, subjectsFor, classTeacherOf: ct, assigned: classes.length > 0 }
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
      {!assigned && <div className="mb-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">No classes or subjects have been allotted to you yet. Ask the administrator to allot them (User Management › Edit).</div>}
      {classTeacherOf.length > 0 && <AbsenceInsights classes={classTeacherOf} />}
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
  const { pairs } = useMine(); const { ids, addExam } = useExams()
  const opts = pairs.map((p) => [p.cls, p.subject])
  const [oi, setOi] = useState(0); const [exam, setExam] = useState('mid')
  if (!opts.length) return <><PageHeader serif={false} title="Marks Entry" /><Section><Empty text="No subjects have been allotted to you yet. Ask the administrator to assign your classes and subjects." /></Section></>
  const [cls, subject] = opts[Math.min(oi, opts.length - 1)]
  return (
    <>
      <PageHeader serif={false} eyebrow="Teacher Portal › Marks Entry" title="Marks Entry" subtitle="Pick the class, subject and exam, then enter marks for every student." />
      <div className="card mb-4 grid gap-4 p-4 md:grid-cols-2">
        <label className="block"><span className="label mb-1.5 block">Class & Subject</span><select className="input" value={Math.min(oi, opts.length - 1)} onChange={(e) => setOi(Number(e.target.value))}>{opts.map((o, i) => <option key={i} value={i}>Class {o[0]} — {o[1]}</option>)}</select></label>
        <div><span className="label mb-1.5 block">Exam</span><div className="flex gap-2"><select className="input" value={exam} onChange={(e) => setExam(e.target.value)}>{ids.map((id) => <option key={id} value={id}>{examLabel(id)}</option>)}</select><button type="button" className="btn-soft !px-3" title="Add exam" onClick={() => { const n = addExam(); if (n) setExam(n) }}>+</button></div></div>
      </div>
      <MarksSheet key={`${exam}|${cls}|${subject}`} cls={cls} subject={subject} exam={exam} />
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
      <Section pad={false}>{rows.length ? <TableWrap><THead cols={['Class', 'Roll', 'Student', 'Guardian', 'Contact']} /><tbody>{rows.map((s) => <tr key={s.id} className="border-b border-slate-100"><td className="td">{s.cls}</td><td className="td">#{s.roll}</td><td className="td"><div className="flex items-center gap-3"><Avatar name={s.name} photo={s.photo} size={32} /><b>{s.name}</b></div></td><td className="td">{s.father}</td><td className="td font-mono text-xs">{s.phone}</td></tr>)}</tbody></TableWrap> : <Empty text="No students in your classes yet." />}</Section>
    </>
  )
}

export default function Teacher() {
  return (<><Route path="scan-attendance" element={<Gate k="attendance"><ScanAttendance /></Gate>} /><Route path="my-attendance" element={<MyAttendance />} /><Route path="announcements" element={<Announcements />} /><Route index element={<Dashboard />} /><Route path="attendance" element={<Gate k="attendance"><Attendance /></Gate>} /><Route path="marks" element={<Gate k="marks"><Marks /></Gate>} /><Route path="homework" element={<Gate k="homework"><Homework /></Gate>} /><Route path="students" element={<Gate k="students"><MyStudents /></Gate>} /><Route path="profile" element={<ProfilePage />} /></>)
}
