import OnlinePayments from './onlinepayments'
import PaperMaker from './papermaker'
import ScanAttendance from './scanattendance'
import MyAttendance from './myattendance'
import StaffAttendance from './staffattendance'
import { exportStudents } from '../lib/exports'
import IdCards from './idcards'
import { Appointments } from './frontdesk'
import StaffPage from './staff'
import Payroll from './payroll'
import Expenses from './expenses'
import Announcements from './announcements'
import AbsenceInsights from '../components/AbsenceInsights'
import { useState } from 'react'
import { Link, Route, useNavigate, useSearchParams } from 'react-router-dom'
import { Banknote, Pencil, CalendarPlus, ClipboardCheck, DoorOpen, FileText, GraduationCap, Megaphone, Plus, Receipt, UserPlus, Users, Wallet, Building2, Printer, Download } from 'lucide-react'
import { useData } from '../context/DataContext'
import { useAuth } from '../context/AuthContext'
import { Avatar, Badge, Field, Modal, PageHeader, Section, Stat, Tabs, TableWrap, THead, Progress, useToast } from '../components/ui'
import { ListPage, ProfilePage } from './shared'
import { daysBetween, fmtDate, fmtTime, money, today, voucherStatus, timeAgo, cn, gradeOf, gradeTone } from '../lib/utils'
import { school } from '../config'
import { Empty } from '../components/ui'
import UsersPage from './users'
import Attendance from './attendance'
import AdmissionRequests from './admissions'
import ClassesPage from './classes'
import Promotion from './promotion'
import BulkVouchers from './bulkvouchers'
import Results from './reportcards'
import AdminMarks from './marks'
import AwardList from './awardlist'
import Certificates from './certificates'
import Reports from './reports'
import { MasterSheetPage, StandingsPage } from './master'
import StudentForm from '../components/StudentForm'

function Dashboard() {
  const { db, patch, add, addStudent } = useData(); const toast = useToast(); const nav = useNavigate()
  const [tab, setTab] = useState('Today’s Summary')
  const [stOpen, setStOpen] = useState(false); const [sf, setSf] = useState({ name: '', cls: '', father: '', phone: '', gender: 'Male' })
  const [annOpen, setAnnOpen] = useState(false); const [an, setAn] = useState({ title: '', body: '' })
  const classes = [...new Set(db.students.map((s) => s.cls))].sort()
  const regs = Object.entries(db.attendance)
  const todayRegs = regs.filter(([k]) => k.startsWith(today() + '|'))
  const cnt = (rs, s) => rs.reduce((a, [, v]) => a + Object.values(v.recs).filter((r) => r.status === s).length, 0)
  const tP = cnt(todayRegs, 'P'), tA = cnt(todayRegs, 'A'), tL = cnt(todayRegs, 'L'), tAll = tP + tA + tL
  const rate = tAll ? ((tP + tL) / tAll) * 100 : null
  const dates = [...new Set(regs.map(([k]) => k.split('|')[0]))].sort().slice(-5)
  const series = dates.map((d) => { const rs = regs.filter(([k]) => k.startsWith(d + '|')); const p = cnt(rs, 'P') + cnt(rs, 'L'), all = p + cnt(rs, 'A'); return { d, v: all ? (p / all) * 100 : 0 } })
  const payable = db.vouchers.reduce((a, v) => a + v.payable, 0), paid = db.vouchers.reduce((a, v) => a + v.paid, 0)
  const monthPaid = db.payments.filter((p) => p.at.slice(0, 7) === today().slice(0, 7)).reduce((a, p) => a + p.amount, 0)
  const pend = db.vouchers.filter((v) => v.payable > v.paid && daysBetween(v.due, today()) > 0)
  const X = (i) => 20 + (series.length > 1 ? (i * 500) / (series.length - 1) : 250), Y = (v) => 100 - (Math.max(v, 50) - 50) * 1.8
  const line = series.map((s, i) => `${i ? 'L' : 'M'}${X(i)},${Y(s.v)}`).join(' ')
  const pendingLeave = db.leaveRequests.filter((l) => l.status === 'pending')
  const enq = db.enquiries.find((e) => e.status === 'Admission Pending')
  const absentNames = todayRegs.flatMap(([, v]) => Object.entries(v.recs).filter(([, r]) => r.status === 'A').map(([sid]) => db.students.find((s) => s.id === sid)?.name)).filter(Boolean)
  const upcoming = db.calendar.filter((c) => c.date >= today()).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 4)
  return (
    <>
      <PageHeader serif={false} eyebrow="School › Dashboard" title="School Overview" subtitle={`Daily operations, academic progress and school activity for ${school.term}, ${school.session}.`}
        actions={<><button className="btn-soft" onClick={() => nav('attendance')}><ClipboardCheck size={15} />Attendance</button><button className="btn-soft" onClick={() => nav('fees')}><Banknote size={15} />Fee Ledger</button><button className="btn-primary" onClick={() => setStOpen(true)}><UserPlus size={15} />Add Student</button></>} />
      <AbsenceInsights />
      <div className="grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-4">
        <Stat label="Total Enrolled" value={db.students.length} icon={Users} badge={`${classes.length} Sections`} sub={`${db.students.filter((s) => s.status === 'Enrolled').length} active`} />
        <Stat label="Teaching Faculty" value={db.staff.length} icon={GraduationCap} badge="Staff" sub={`${db.staff.filter((s) => s.status === 'On leave').length} on leave`} />
        <Stat label="Today's Attendance" value={rate == null ? '—' : rate.toFixed(1) + '%'} icon={ClipboardCheck} badge="Roll Call" sub={tAll ? <span><b className="text-emerald-700">{tP} In</b> • <b className="text-red-600">{tA} Abs</b></span> : 'No register submitted yet'} />
        <Stat label="This Month Collection" value={<span className="text-2xl">{money(monthPaid)}</span>} icon={Wallet} sub={<span>Pending: <b className="text-red-600">{money(payable - paid)}</b></span>} />
      </div>
      <div className="mt-5 grid gap-5 xl:grid-cols-[1.9fr_1fr]">
        <div className="space-y-5">
          <Section title="Attendance & Campus Pulse" subtitle="Roll call distribution and trend from teacher registers" right={<Tabs value={tab} onChange={setTab} tabs={['Today’s Summary', 'Weekly Trend']} />}>
            {tab === 'Today’s Summary' ? <div className="grid grid-cols-2 gap-3 rounded-xl bg-blue-50/60 p-4 md:grid-cols-3">{[['Present', tP, 'bg-emerald-600'], ['Absent', tA, 'bg-red-600'], ['Leave', tL, 'bg-brand']].map(([a, b, c]) => <div key={a} className="flex items-center gap-3"><span className={cn('h-2.5 w-2.5 rounded-full', c)} /><div><div className="text-xs text-slate-500">{a}</div><b className="text-lg">{b}</b></div></div>)}</div>
              : <div className="rounded-xl bg-blue-50/50 p-3">{series.length ? <svg viewBox="0 0 540 130" className="w-full"><path d={line} fill="none" stroke="#12804f" strokeWidth="2.5" />{series.map((s, i) => <g key={s.d}><circle cx={X(i)} cy={Y(s.v)} r="4" fill="#fff" stroke="#12804f" strokeWidth="2" /><text x={X(i)} y={125} fontSize="10" textAnchor="middle" fill="#64748b">{fmtDate(s.d, { month: 'short', day: 'numeric' })} ({s.v.toFixed(0)}%)</text></g>)}</svg> : <Empty text="Trend appears once teachers submit registers." />}</div>}
            <div className="mt-4 flex items-center justify-between"><b className="text-sm">Class Registers</b><Link to="attendance" className="text-xs font-semibold text-brand">Full Register →</Link></div>
            {classes.length ? <TableWrap><THead cols={['Class', 'Class Teacher', 'Strength', 'Present', 'Register']} /><tbody>{classes.map((c) => { const n = db.students.filter((s) => s.cls === c).length; const reg = db.attendance[`${today()}|${c}`]; const pr = reg ? Object.values(reg.recs).filter((r) => r.status !== 'A').length : null; const tch = db.staff.find((s) => (s.classes || []).includes(c)); return <tr key={c} className="border-b border-slate-100"><td className="td font-semibold">Class {c}</td><td className="td">{tch?.name || '—'}</td><td className="td">{n}</td><td className="td">{pr == null ? '—' : `${pr} / ${n}`}</td><td className="td"><Badge tone={reg ? (reg.locked ? 'green' : 'amber') : 'slate'}>{reg ? (reg.locked ? 'Locked' : 'Draft') : 'Not marked'}</Badge></td></tr> })}</tbody></TableWrap> : <Empty text="No students yet — add students to see class registers." />}
            {absentNames.length > 0 && <div className="mt-3 flex items-center gap-3 rounded-lg border border-red-100 bg-red-50 p-3 text-sm"><span>⚠</span><span className="flex-1"><b className="text-red-700">Absent today:</b> {absentNames.slice(0, 4).join(', ')}{absentNames.length > 4 ? ` +${absentNames.length - 4} more` : ''}</span></div>}
          </Section>
          <Section title="Tuition & Fee Collection Summary" right={<Link to="fees" className="text-sm font-semibold text-brand">View All Vouchers →</Link>}>
            <div className="grid gap-3 md:grid-cols-3">{[['Total Billed', money(payable), db.vouchers.length + ' vouchers issued', ''], ['Total Collected', money(paid), payable ? Math.round((paid / payable) * 100) + '% realized' : '—', 'text-emerald-700'], ['Pending / Overdue', money(payable - paid), pend.length + ' overdue accounts', 'text-red-600']].map(([a, b, c, tc]) => <div key={a} className="rounded-xl bg-blue-50/60 p-4"><div className="label">{a}</div><div className={cn('mt-1 text-xl font-bold', tc)}>{b}</div><div className="text-xs text-slate-500">{c}</div></div>)}</div>
            <div className="mt-4 text-sm font-bold">Recent Transactions</div>
            {db.payments.length ? <TableWrap><THead cols={['Student', 'Voucher', 'Amount', 'Channel', 'Time']} /><tbody>{db.payments.slice(0, 4).map((p) => { const s = db.students.find((x) => x.id === p.studentId); return <tr key={p.id} className="border-b border-slate-100"><td className="td"><b>{s?.name}</b><div className="text-xs text-slate-500">Class {s?.cls}</div></td><td className="td font-mono text-xs">#{p.voucherId}</td><td className="td font-semibold">{money(p.amount)}</td><td className="td">{p.channel}</td><td className="td text-slate-500">{fmtDate(p.at, { month: 'short', day: 'numeric' })}, {fmtTime(p.at)}</td></tr> })}</tbody></TableWrap> : <Empty text="No payments recorded yet." />}
          </Section>
          <Section title="Recent Campus Activity" subtitle="Chronological audit stream of administrative events">
            <div className="space-y-3 border-l-2 border-blue-100 pl-4">{db.auditLogs.slice(0, 5).map((l) => <div key={l.id} className="rounded-xl bg-blue-50/60 p-3"><div className="flex justify-between text-sm"><b>{l.text}</b><span className="text-xs text-slate-400">{timeAgo(l.at)}</span></div><div className="text-xs text-slate-500">By {l.by}</div></div>)}{!db.auditLogs.length && <Empty text="No activity yet." />}</div>
          </Section>
        </div>
        <div className="space-y-5">
          <Section title="Quick Operations"><div className="grid grid-cols-2 gap-3">{[['Add Student', UserPlus, () => setStOpen(true)], ['Add Teacher', GraduationCap, () => nav('staff')], ['Create Class', Building2, () => nav('classes')], ['Attendance', ClipboardCheck, () => nav('attendance')], ['Add Homework', FileText, () => nav('homework')], ['Schedule Exam', CalendarPlus, () => nav('exams')], ['Announcement', Megaphone, () => setAnnOpen(true)], ['Fee Ledger', Receipt, () => nav('fees')]].map(([l, Ic, f]) => <button key={l} onClick={f} className="flex flex-col items-center gap-2 rounded-xl bg-blue-50/70 p-4 text-xs font-semibold text-brand transition hover:bg-blue-100"><Ic size={18} />{l}</button>)}</div></Section>
          <Section title="Pending Approvals" right={<Badge tone={pendingLeave.length + (enq ? 1 : 0) ? 'red' : 'slate'}>{pendingLeave.length + (enq ? 1 : 0)} Actionable</Badge>}>
            <div className="space-y-3">{pendingLeave.map((l) => <div key={l.id} className="rounded-xl border border-slate-200 p-3"><div className="label">Faculty Leave</div><b>{l.who}</b><div className="text-xs text-slate-500">{l.sub} • {l.dates}</div><div className="mt-2 flex gap-2"><button className="btn-primary flex-1 !py-1.5" onClick={() => { patch('leaveRequests', l.id, { status: 'approved' }); toast('Leave approved') }}>Approve</button></div></div>)}
              {enq && <div className="rounded-xl border border-slate-200 p-3"><div className="label">Admissions</div><b>{enq.student} ({enq.grade})</b><div className="text-xs text-slate-500">Admission pending review</div><button className="btn-soft mt-2 w-full !py-1.5" onClick={() => nav('admissions')}>Review</button></div>}
              {!pendingLeave.length && !enq && <Empty text="Nothing pending." />}</div>
          </Section>
          <Section title="Academic Calendar">{upcoming.map((c) => <div key={c.id} className="mb-2 flex gap-3 rounded-xl bg-blue-50/60 p-3"><div className="w-11 rounded-lg bg-white py-1 text-center shadow-sm"><div className="text-[10px] font-bold uppercase text-brand">{fmtDate(c.date, { month: 'short' })}</div><b className="text-lg leading-none">{new Date(c.date).getDate()}</b></div><div className="text-sm"><b>{c.title}</b><div className="text-xs text-slate-500">{c.sub}</div></div></div>)}{!upcoming.length && <Empty text="No upcoming events." />}</Section>
        </div>
      </div>
      <StudentForm open={stOpen} onClose={() => setStOpen(false)} />
      <Modal open={annOpen} onClose={() => setAnnOpen(false)} title="New Announcement" footer={<button className="btn-primary" onClick={() => { if (!an.title) return toast('Title required'); add('announcements', { ...an, by: 'Principal Office', at: today(), audience: 'All' }); setAnnOpen(false); setAn({ title: '', body: '' }); toast('Announcement published') }}>Publish</button>}>
        <div className="space-y-4"><Field label="Title"><input className="input" value={an.title} onChange={(e) => setAn({ ...an, title: e.target.value })} /></Field><Field label="Message"><textarea className="input min-h-[100px]" value={an.body} onChange={(e) => setAn({ ...an, body: e.target.value })} /></Field></div>
      </Modal>
    </>
  )
}

export function Students() {
  const toast = useToast(); const { db, remove, log } = useData(); const [sp] = useSearchParams(); const [open, setOpen] = useState(false); const [edit, setEdit] = useState(null)
  const del = (id) => { const s = db.students.find((x) => x.id === id); if (window.confirm(`Delete ${s?.name || 'this student'}? Their record is removed permanently (fee vouchers stay in the ledger).`)) { remove('students', id); log('Student deleted: ' + (s?.name || id), 'Registrar Office') } }
  return <><ListPage eyebrow="People" title="Students" subtitle={`${db.students.length} enrolled students`} rows={db.students} searchKeys={['name', 'grn', 'cls', 'father', 'phone']} addLabel="New admission" onAddClick={() => setOpen(true)} actions={<button className="btn-soft" onClick={async () => { try { await exportStudents(db.students); toast('Excel downloaded — one sheet per class') } catch (e) { toast('Export failed: ' + e.message) } }}><Download size={15} />Export Excel</button>} initialQ={sp.get('q')}
    cols={[{ h: 'Student', r: (s) => <div className="flex items-center gap-3"><Avatar name={s.name} photo={s.photo} size={32} /><div><b>{s.name}</b><div className="text-xs text-slate-500">GRN-{s.grn} • Roll #{s.roll}</div></div></div> }, { h: 'Class', r: (s) => <Badge tone="blue">{s.cls}</Badge> }, { h: 'Father', r: (s) => <div>{s.father}<div className="font-mono text-xs text-slate-500">{s.phone}</div></div> }, { h: 'Address', r: (s) => <span className="text-xs">{s.address || '—'}</span> }, { h: 'Monthly fee', r: (s) => (s.monthlyFee ? money(s.monthlyFee) : '—') }, { h: 'Status', r: (s) => <Badge tone="green" dot>{s.status}</Badge> }]}
    rowActions={(s) => <button title="Edit" className="rounded p-1.5 text-slate-400 hover:bg-emerald-50 hover:text-brand" onClick={() => setEdit(s)}><Pencil size={15} /></button>} onDelete={del} noConfirm />
    <StudentForm open={open} onClose={() => setOpen(false)} /><StudentForm open={!!edit} editing={edit} onClose={() => setEdit(null)} /></>
}
const simple = (cfg) => function Page() {
  const { db, add, remove } = useData()
  return <ListPage {...cfg.page} rows={db[cfg.col]} cols={cfg.cols} fields={cfg.fields} searchKeys={cfg.keys} onAdd={(v) => add(cfg.col, cfg.map ? cfg.map(v) : v)} onDelete={(id) => remove(cfg.col, id)} />
}
const Classes = simple({ col: 'classes', page: { eyebrow: 'Academics', title: 'Classes & Sections', subtitle: 'Sections, class teachers and strength.', addLabel: 'Create class' }, keys: ['name', 'teacher'], cols: [{ h: 'Grade & Section', k: 'name' }, { h: 'Class Teacher', k: 'teacher' }, { h: 'Strength', k: 'strength' }], fields: [{ k: 'name', label: 'Grade & Section', required: true }, { k: 'teacher', label: 'Class teacher', required: true }, { k: 'strength', label: 'Strength', type: 'number' }], map: (v) => ({ ...v, strength: +v.strength || 0 }) })
const Subjects = simple({ col: 'subjects', page: { eyebrow: 'Academics', title: 'Subjects', subtitle: 'Curriculum subjects and weekly periods.', addLabel: 'Add subject' }, keys: ['name', 'code'], cols: [{ h: 'Subject', k: 'name' }, { h: 'Code', k: 'code' }, { h: 'Periods / week', k: 'periods' }], fields: [{ k: 'name', label: 'Subject', required: true }, { k: 'code', label: 'Code' }, { k: 'periods', label: 'Periods / week', type: 'number' }] })
const Staff = simple({ col: 'staff', page: { eyebrow: 'People', title: 'Teachers & Staff', subtitle: 'Faculty directory.', addLabel: 'Add staff' }, keys: ['name', 'subject', 'role'], cols: [{ h: 'Name', r: (s) => <div className="flex items-center gap-3"><Avatar name={s.name} size={32} /><b>{s.name}</b></div> }, { h: 'Role', k: 'role' }, { h: 'Subject', k: 'subject' }, { h: 'Phone', k: 'phone' }, { h: 'Classes', r: (s) => (s.classes || []).join(', ') || '—' }, { h: 'Status', r: (s) => <Badge tone={s.status === 'Active' ? 'green' : 'amber'} dot>{s.status}</Badge> }], fields: [{ k: 'name', label: 'Full name', required: true }, { k: 'role', label: 'Role', options: ['Teacher', 'Senior Teacher', 'Clerk', 'Accountant'] }, { k: 'subject', label: 'Subject(s), comma separated' }, { k: 'classes', label: 'Assigned classes, comma separated (e.g. 9-A, 9-B)' }, { k: 'phone', label: 'Phone' }], map: (v) => ({ status: 'Active', ...v, classes: (v.classes || '').split(',').map((x) => x.trim()).filter(Boolean) }) })
const Parents = simple({ col: 'parents', page: { eyebrow: 'People', title: 'Parents', subtitle: 'Guardian directory.', addLabel: 'Add parent' }, keys: ['name', 'children'], cols: [{ h: 'Guardian', k: 'name' }, { h: 'Children', k: 'children' }, { h: 'Phone', k: 'phone' }], fields: [{ k: 'name', label: 'Name', required: true }, { k: 'children', label: 'Children' }, { k: 'phone', label: 'Phone' }] })
const Homework = simple({ col: 'homework', page: { eyebrow: 'Learning', title: 'Homework & Assignments', subtitle: 'Assigned work across classes.', addLabel: 'Add homework' }, keys: ['title', 'subject', 'cls'], cols: [{ h: 'Title', k: 'title' }, { h: 'Class', k: 'cls' }, { h: 'Subject', k: 'subject' }, { h: 'Due', r: (h) => fmtDate(h.due) }, { h: 'By', k: 'by' }], fields: [{ k: 'title', label: 'Title', required: true }, { k: 'cls', label: 'Class' }, { k: 'subject', label: 'Subject' }, { k: 'due', label: 'Due date', type: 'date' }, { k: 'by', label: 'Assigned by' }] })
const Materials = simple({ col: 'materials', page: { eyebrow: 'Learning', title: 'Study Materials', subtitle: 'Notes and resources shared with students.', addLabel: 'Add material' }, keys: ['title', 'subject'], cols: [{ h: 'Title', k: 'title' }, { h: 'Subject', k: 'subject' }, { h: 'Class', k: 'cls' }, { h: 'Type', r: (m) => <Badge tone="blue">{m.type}</Badge> }, { h: 'By', k: 'by' }], fields: [{ k: 'title', label: 'Title', required: true }, { k: 'subject', label: 'Subject' }, { k: 'cls', label: 'Class' }, { k: 'type', label: 'Type', options: ['PDF', 'Slides', 'Video', 'Link'] }, { k: 'by', label: 'Uploaded by' }] })
const Lessons = simple({ col: 'lessonPlans', page: { eyebrow: 'Learning', title: 'Lesson Planning', subtitle: 'Weekly lesson plans by subject.', addLabel: 'Add plan' }, keys: ['topic', 'subject'], cols: [{ h: 'Week', k: 'week' }, { h: 'Subject', k: 'subject' }, { h: 'Class', k: 'cls' }, { h: 'Topic', k: 'topic' }, { h: 'Teacher', k: 'by' }], fields: [{ k: 'week', label: 'Week' }, { k: 'subject', label: 'Subject', required: true }, { k: 'cls', label: 'Class' }, { k: 'topic', label: 'Topic', required: true }, { k: 'by', label: 'Teacher' }] })
const Exams = simple({ col: 'exams', page: { eyebrow: 'Assessment', title: 'Exams & Tests', subtitle: 'Schedule exams; students see them instantly.', addLabel: 'Schedule exam' }, keys: ['subject', 'code'], cols: [{ h: 'Subject', k: 'subject' }, { h: 'Code', k: 'code' }, { h: 'Date', r: (e) => fmtDate(e.date) }, { h: 'Time', k: 'time' }, { h: 'Venue', k: 'venue' }], fields: [{ k: 'subject', label: 'Subject', required: true }, { k: 'code', label: 'Code' }, { k: 'date', label: 'Date', type: 'date', required: true }, { k: 'time', label: 'Time' }, { k: 'venue', label: 'Venue' }] })
const Calendar = simple({ col: 'calendar', page: { eyebrow: 'Academics', title: 'Academic Calendar', subtitle: 'Term dates and events.', addLabel: 'Add event' }, keys: ['title'], cols: [{ h: 'Date', r: (c) => fmtDate(c.date) }, { h: 'Event', k: 'title' }, { h: 'Details', k: 'sub' }], fields: [{ k: 'date', label: 'Date', type: 'date', required: true }, { k: 'title', label: 'Event', required: true }, { k: 'sub', label: 'Details' }] })

function Admissions() {
  const { db } = useData()
  return <><AdmissionRequests /><div className="mt-6"><ListPage eyebrow="School Operations" title="Admissions" subtitle="Enquiries and admission pipeline (managed by the front desk)." rows={db.enquiries} searchKeys={['student', 'parent']} cols={[{ h: 'Enquiry', k: 'id' }, { h: 'Student', k: 'student' }, { h: 'Parent', k: 'parent' }, { h: 'Grade', k: 'grade' }, { h: 'Status', r: (e) => <Badge tone={{ Admitted: 'green', Closed: 'slate', New: 'blue' }[e.status] || 'purple'}>{e.status}</Badge> }]} /></div></>
}
function Fees() {
  const { db } = useData(); const rows = db.vouchers.map((v) => ({ ...v, student: db.students.find((s) => s.id === v.studentId)?.name, st: voucherStatus(v) }))
  const tone = { paid: 'green', critical: 'red', 'partial-overdue': 'red', overdue: 'amber', 'due-soon': 'blue', partial: 'blue', unpaid: 'slate' }
  return <ListPage eyebrow="School Operations" title="Fee Management" subtitle="Voucher ledger (collections are handled by the Accountant)." rows={rows} searchKeys={['student', 'id']} cols={[{ h: 'Voucher', k: 'id' }, { h: 'Student', k: 'student' }, { h: 'Payable', r: (v) => v.payable.toLocaleString() }, { h: 'Paid', r: (v) => v.paid.toLocaleString() }, { h: 'Due', r: (v) => fmtDate(v.due) }, { h: 'Status', r: (v) => <Badge tone={tone[v.st]}>{v.st}</Badge> }]} />
}
const DAYN = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
function Timetable() {
  const { db, add, remove } = useData()
  return <ListPage eyebrow="Academics" title="Timetable" subtitle="Add one entry per class, day and period. Students see their class timetable instantly." rows={[...db.timetable].sort((a, b) => a.cls.localeCompare(b.cls) || a.day - b.day || a.start.localeCompare(b.start))} searchKeys={['cls', 'subject', 'teacher']} addLabel="Add period"
    cols={[{ h: 'Class', k: 'cls' }, { h: 'Day', r: (r) => DAYN[r.day] }, { h: 'Period', r: (r) => `${r.period} (${r.start}–${r.end})` }, { h: 'Subject', k: 'subject' }, { h: 'Teacher', k: 'teacher' }, { h: 'Room', k: 'room' }]}
    fields={[{ k: 'cls', label: 'Class (e.g. 9-B)', required: true }, { k: 'day', label: 'Day', options: DAYN, required: true }, { k: 'period', label: 'Period name (e.g. Period 1)', required: true }, { k: 'start', label: 'Start (HH:MM)', type: 'time', required: true }, { k: 'end', label: 'End (HH:MM)', type: 'time', required: true }, { k: 'subject', label: 'Subject', required: true }, { k: 'teacher', label: 'Teacher' }, { k: 'room', label: 'Room' }]}
    onAdd={(v) => add('timetable', { ...v, day: DAYN.indexOf(v.day) })} onDelete={(id) => remove('timetable', id)} />
}

export default function Principal() {
  return (<><Route index element={<Dashboard />} /><Route path="scan-attendance" element={<ScanAttendance admin />} /><Route path="staff-attendance" element={<StaffAttendance />} /><Route path="my-attendance" element={<MyAttendance />} /><Route path="paper-maker" element={<PaperMaker />} /><Route path="announcements" element={<Announcements />} /><Route path="online-payments" element={<OnlinePayments />} /><Route path="payroll" element={<Payroll />} /><Route path="expenses" element={<Expenses />} /><Route path="appointments" element={<Appointments />} /><Route path="idcards" element={<IdCards />} /><Route path="promotion" element={<Promotion />} /><Route path="classes" element={<ClassesPage />} /><Route path="generate" element={<BulkVouchers />} /><Route path="subjects" element={<Subjects />} /><Route path="timetable" element={<Timetable />} /><Route path="calendar" element={<Calendar />} /><Route path="students" element={<Students />} /><Route path="staff" element={<StaffPage />} /><Route path="users" element={<UsersPage />} /><Route path="parents" element={<Parents />} /><Route path="attendance" element={<Attendance />} /><Route path="homework" element={<Homework />} /><Route path="materials" element={<Materials />} /><Route path="lessons" element={<Lessons />} /><Route path="exams" element={<Exams />} /><Route path="marks" element={<AdminMarks />} /><Route path="reports" element={<Reports />} /><Route path="certificates" element={<Certificates />} /><Route path="award-lists" element={<AwardList />} /><Route path="master-sheet" element={<MasterSheetPage />} /><Route path="top-positions" element={<StandingsPage />} /><Route path="results" element={<Results />} /><Route path="admissions" element={<Admissions />} /><Route path="fees" element={<Fees />} /><Route path="profile" element={<ProfilePage />} /></>)
}
