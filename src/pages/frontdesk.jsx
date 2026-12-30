import PhotoInput from '../components/PhotoInput'
import PaperMaker from './papermaker'
import ScanAttendance from './scanattendance'
import MyAttendance from './myattendance'
import StaffAttendance from './staffattendance'
import Announcements from './announcements'
import { useMemo, useState } from 'react'
import { Route, useNavigate, useSearchParams, Link } from 'react-router-dom'
import { CalendarPlus, CheckCircle2, ClipboardList, DoorOpen, Eye, HelpCircle, LogOut, Phone, PhoneCall, Plus, Printer, Send, ShieldCheck, UserPlus, Users, FileText, IdCard, Bell } from 'lucide-react'
import { useData } from '../context/DataContext'
import { useAuth } from '../context/AuthContext'
import { Avatar, Badge, Empty, Field, Modal, PageHeader, Pager, SearchBox, Section, Stat, Tabs, TableWrap, THead, useToast } from '../components/ui'
import { ProfilePage } from './shared'
import { fmtDate, fmtTime, today, cn, offsetDay } from '../lib/utils'
import { printGatePass } from '../lib/print'
import { school } from '../config'

const statusTone = { New: 'blue', 'Follow-up': 'red', 'Visit Scheduled': 'blue', 'Admission Pending': 'purple', Admitted: 'green', Closed: 'slate' }
const STATUSES = Object.keys(statusTone)
const GRADES = ['Pre-School (Montessori)', 'KG-1', 'Grade 1', 'Grade 2 (Primary)', 'Grade 3', 'Grade 4', 'Grade 5', 'Grade 6 (Boys)', 'Grade 7', 'Grade 8', 'Grade 9', 'Grade 10', 'Hifz Program']

function Dashboard() {
  const { db, checkoutVisitor, patch } = useData(); const nav = useNavigate(); const toast = useToast()
  const act = db.enquiries.filter((e) => e.status !== 'Closed' && e.status !== 'Admitted')
  const visToday = db.visitors.filter((v) => v.in && v.in.slice(0, 10) === today())
  const onCampus = visToday.filter((v) => !v.out)
  const dueFU = db.enquiries.filter((e) => !['Closed', 'Admitted'].includes(e.status) && e.followUp && e.followUp <= today())
  return (
    <>
      <PageHeader serif={false} title="Front Desk" subtitle="Admissions, enquiries, visitor tracking and dispatch operations."
        actions={<><button className="btn-soft" onClick={() => nav('enquiries')}><Plus size={15} />Add Enquiry</button><button className="btn-soft" onClick={() => nav('visitors')}><DoorOpen size={15} />Register Visitor</button><button className="btn-soft" onClick={() => nav('appointments')}><CalendarPlus size={15} />Schedule Appointment</button><button className="btn-primary" onClick={() => nav('new-admission')}><UserPlus size={15} />New Admission</button></>} />
      <div className="grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-4">
        <Stat label="New Enquiries" value={db.enquiries.length} icon={HelpCircle} sub={<span className="text-emerald-600">↑ {db.enquiries.filter((e) => e.at === today()).length} today</span>} />
        <Stat label="Follow-ups Due" value={dueFU.length} icon={PhoneCall} tone="red" sub={<span className="text-red-600">due today or overdue</span>} />
        <Stat label="Today's Visitors" value={visToday.length} icon={Users} sub={<span className="text-brand">● {onCampus.length} on campus</span>} />
        <Stat label="Admissions In Progress" value={db.admissions.filter((a) => a.status === 'pending').length + db.enquiries.filter((e) => e.status === 'Admission Pending').length} icon={ClipboardList} tone="green" sub="pending review" />
      </div>
      <div className="mt-5 grid gap-5 xl:grid-cols-[1.7fr_1fr]">
        <div className="space-y-5">
          <Section title="Recent Enquiries" right={<Badge tone="slate">{act.length} Active</Badge>} pad={false}>
            <TableWrap><THead cols={['Student & Target Grade', 'Parent / Guardian', 'Source & Date', 'Status', 'Actions']} /><tbody>{db.enquiries.slice(0, 5).map((e) => (
              <tr key={e.id} className="border-b border-slate-100"><td className="td"><div className="font-semibold">{e.student}</div><Badge tone="blue" className="mt-1 !text-[10px] uppercase">{e.grade}</Badge></td><td className="td"><div>{e.parent}</div><div className="text-xs text-slate-500">{e.phone}</div></td><td className="td"><div>{fmtDate(e.at)}</div><div className="text-xs text-slate-500">{e.source}</div></td><td className="td"><Badge tone={statusTone[e.status]} dot>{e.status}</Badge></td><td className="td"><Link to="enquiries" className="text-slate-400 hover:text-brand"><Eye size={17} /></Link></td></tr>))}</tbody></TableWrap>
            <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3 text-sm"><span className="text-slate-500">Showing 5 of {db.enquiries.length} records</span><Link to="enquiries" className="font-semibold text-brand">Open All Enquiries →</Link></div>
          </Section>
          <Section title="Today's Visitors Log" right={<Badge tone="green">Active Campus Flow</Badge>} pad={false}>
            <TableWrap><THead cols={['Visitor & Contact', 'Purpose', 'Meeting Person', 'Timing', 'Gate Action']} /><tbody>{visToday.slice(0, 4).map((v) => (
              <tr key={v.id} className="border-b border-slate-100"><td className="td"><div className="font-semibold">{v.name}</div><div className="text-xs text-slate-500">{v.phone}</div></td><td className="td">{v.purpose}</td><td className="td">{v.host}</td><td className="td"><div className="font-mono text-xs">{fmtTime(v.in)}</div><Badge tone={v.out ? 'slate' : 'green'}>{v.out ? 'Checked Out' : 'In Campus'}</Badge></td><td className="td">{v.out ? <span className="text-xs text-slate-400">Pass returned</span> : <button className="btn-soft !px-3 !py-1" onClick={() => { checkoutVisitor(v.id); toast(v.name + ' checked out') }}><LogOut size={14} />Check Out</button>}</td></tr>))}</tbody></TableWrap>
          </Section>
        </div>
        <div className="space-y-5">
          <Section title="Follow-ups Due" right={<Badge tone="red">{dueFU.length} Due</Badge>}>
            <div className="space-y-3">{dueFU.map((f) => <div key={f.id} className="rounded-xl border border-slate-200 p-3"><div className="flex justify-between"><b>{f.parent}</b><span className="text-xs text-red-600">{f.followUp === today() ? 'Today' : fmtDate(f.followUp, { month: 'short', day: 'numeric' })}</span></div><div className="text-xs text-slate-500">Student: {f.student} ({f.grade})</div><div className="my-2 rounded-lg bg-blue-50/60 p-2 text-xs italic text-slate-600">“{f.followNote}”</div><div className="flex items-center justify-between"><span className="font-mono text-xs text-slate-500">{f.phone}</span><button className="btn-primary !px-3 !py-1" onClick={() => { patch('enquiries', f.id, { followUp: offsetDay(3) }); toast('Call logged; next follow-up in 3 days') }}><Phone size={13} />Log Call</button></div></div>)}{!dueFU.length && <Empty text="No follow-ups due." />}</div>
          </Section>
          <Section title="Appointments" right={<Link to="appointments" className="text-xs font-semibold text-brand">View Calendar</Link>}>
            <div className="space-y-3">{db.appointments.filter((a) => a.date === today()).map((a) => <div key={a.id} className="relative border-l-2 border-brand pl-3"><div className="flex items-center justify-between"><span className="font-mono text-xs font-semibold text-brand">{a.time}</span><Badge tone={a.status === 'Confirmed' ? 'green' : a.status.startsWith('Arrived') ? 'blue' : 'slate'}>{a.status}</Badge></div><div className="font-semibold">{a.name}</div><div className="text-xs text-slate-500">Meeting with {a.with} • {a.topic}</div></div>)}</div>
          </Section>
        </div>
      </div>
    </>
  )
}

function Enquiries() {
  const { db, add, patch } = useData(); const toast = useToast(); const { user } = useAuth()
  const [q, setQ] = useState(''); const [st, setSt] = useState('All'); const [page, setPage] = useState(1)
  const blank = { student: '', grade: '', parent: '', phone: '', source: 'Walk-in Visit', followUp: today(), term: `${school.session} ${school.term}`, note: '' }
  const [f, setF] = useState(blank); const [openForm, setOpenForm] = useState(true)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const save = () => {
    if (!f.student || !f.grade || !f.parent || !f.phone) return toast('Please fill all required (*) fields')
    add('enquiries', { id: `ENQ-${new Date().getFullYear()}-${String(db.enquiries.length + 1).padStart(4, '0')}`, student: f.student, age: '', gender: '', parent: f.parent, phone: f.phone, grade: f.grade, term: f.term, prev: '—', source: f.source, followUp: f.followUp, followNote: f.note || 'Initial follow-up', status: 'New', at: today() })
    setF(blank); toast('Enquiry saved & Admissions notified')
  }
  const list = db.enquiries.filter((e) => (st === 'All' || e.status === st) && (!q || (e.student + e.parent + e.id).toLowerCase().includes(q.toLowerCase())))
  const per = 6, pages = Math.max(1, Math.ceil(list.length / per))
  return (
    <>
      <PageHeader serif={false} eyebrow={`Institutional Admissions • ${school.session} Intake Cycle`} title="Admission Enquiries" subtitle="Log, track and manage prospective student enquiries, parent consultations, and campus follow-ups."
        actions={<div className="flex gap-3">{[['Active Inquiries', db.enquiries.filter((e) => !['Closed', 'Admitted'].includes(e.status)).length], ['Follow-ups Due', db.enquiries.filter((e) => e.followUp <= today() && !['Closed', 'Admitted'].includes(e.status)).length], ['Converted (MTD)', db.enquiries.filter((e) => e.status === 'Admitted').length ]].map(([a, b]) => <div key={a} className="card px-4 py-2"><div className="label">{a}</div><div className="text-xl font-bold">{b}</div></div>)}</div>} />
      <Section className="mb-5" title="Quick Enquiry Intake Console" subtitle="Front Desk Rapid Reception • Auto-assigns to admissions officer" right={<button className="text-xs font-bold uppercase tracking-wider text-brand" onClick={() => setOpenForm(!openForm)}>Fast-entry mode {openForm ? '▴' : '▾'}</button>}>
        {openForm && <><div className="grid gap-4 md:grid-cols-4">
          <Field label="Prospective Student" required><input className="input" value={f.student} onChange={set('student')} placeholder="Student full name" /></Field>
          <Field label="Applying Grade" required><select className="input" value={f.grade} onChange={set('grade')}><option value="">Select class level…</option>{GRADES.map((g) => <option key={g}>{g}</option>)}</select></Field>
          <Field label="Parent / Guardian Name" required><input className="input" value={f.parent} onChange={set('parent')} placeholder="e.g. Dr. Tariq Hamza" /></Field>
          <Field label="Contact Phone" required><input className="input" value={f.phone} onChange={set('phone')} placeholder="Phone number" /></Field>
          <Field label="Enquiry Channel Source"><select className="input" value={f.source} onChange={set('source')}>{['Walk-in Visit', 'Phone Enquiry', 'Web Portal', 'Referral (Faculty)', 'Campus Visit'].map((s) => <option key={s}>{s}</option>)}</select></Field>
          <Field label="Scheduled Follow-up Date"><input className="input" type="date" value={f.followUp} onChange={set('followUp')} /></Field>
          <Field label="Target Academic Term"><select className="input" value={f.term} onChange={set('term')}>{[`${school.session} ${school.term}`, 'Next session'].map((s) => <option key={s}>{s}</option>)}</select></Field>
          <Field label="Reception Intake Notes"><input className="input" value={f.note} onChange={set('note')} placeholder="Previous syllabus, sibling concession…" /></Field>
        </div>
        <div className="mt-4 flex items-center justify-between"><span className="flex items-center gap-2 text-sm text-slate-500"><CheckCircle2 size={16} className="text-emerald-600" />Logged by: <b className="text-slate-800">{user.name}</b></span><div className="flex gap-2"><button className="btn-tint" onClick={() => setF(blank)}>Clear Form</button><button className="btn-primary" onClick={save}><Send size={15} />Save & Notify Admissions</button></div></div></>}
      </Section>
      <Section pad={false}>
        <div className="flex flex-wrap items-center gap-3 p-4"><SearchBox className="w-72" value={q} onChange={(v) => { setQ(v); setPage(1) }} placeholder="Search by student name, father name…" /><select className="input !w-auto" value={st} onChange={(e) => { setSt(e.target.value); setPage(1) }}><option>All</option>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select></div>
        <TableWrap><THead cols={['Enquiry ID', 'Prospective Student', 'Parent / Guardian', 'Grade & Term', 'Previous School', 'Follow-up', 'Status']} /><tbody>{list.slice((page - 1) * per, page * per).map((e) => (
          <tr key={e.id} className="border-b border-slate-100"><td className="td font-mono text-xs font-semibold text-brand">#{e.id}</td><td className="td"><div className="font-semibold">{e.student}</div>{e.age && <div className="mt-1 flex gap-1"><Badge>{e.age} yrs</Badge><Badge>{e.gender}</Badge></div>}</td><td className="td"><div className="font-medium">{e.parent}</div><div className="font-mono text-xs text-slate-500">{e.phone}</div></td><td className="td"><div>{e.grade}</div><div className="text-xs text-slate-500">{e.term}</div></td><td className="td text-slate-600">{e.prev}</td><td className="td"><div className={cn('font-semibold', e.followUp <= today() && !['Closed', 'Admitted'].includes(e.status) && 'text-red-600')}>{e.followUp === today() ? 'Today' : fmtDate(e.followUp, { month: 'short', day: 'numeric' })}</div><div className="text-xs text-brand">{e.followNote}</div></td><td className="td"><select className="rounded-full border border-slate-200 bg-white px-2 py-1 text-xs font-semibold" value={e.status} onChange={(ev) => { patch('enquiries', e.id, { status: ev.target.value }); toast('Status updated') }}>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select></td></tr>))}</tbody></TableWrap>
        {!list.length && <Empty />}
        <Pager page={page} pages={pages} setPage={setPage} label={`Showing ${list.length ? (page - 1) * per + 1 : 0}–${Math.min(page * per, list.length)} of ${list.length} enquiries`} />
      </Section>
    </>
  )
}

function NewAdmission() {
  const { db, patch, add } = useData(); const { user } = useAuth(); const toast = useToast()
  const blank = { name: '', gender: 'Male', dob: '', cls: '', father: '', phone: '', address: '', prev: '', photo: '', fromEnquiry: '' }
  const [f, setF] = useState(blank); const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const fill = (id) => { const e = db.enquiries.find((x) => x.id === id); if (e) setF({ ...f, fromEnquiry: id, name: e.student, father: e.parent, phone: e.phone, gender: e.gender || 'Male', prev: e.prev }); else setF({ ...f, fromEnquiry: '' }) }
  const submit = () => {
    if (!f.name || !f.cls || !f.father || !f.phone) return toast('Fill the required (*) fields')
    add('admissions', { status: 'pending', name: f.name, gender: f.gender, dob: f.dob, cls: f.cls, father: f.father, phone: f.phone, address: f.address, prev: f.prev, photo: f.photo, fromEnquiry: f.fromEnquiry, requestedBy: user.name, at: today() })
    if (f.fromEnquiry) patch('enquiries', f.fromEnquiry, { status: 'Admission Pending', followNote: 'Sent to Principal for approval' })
    toast('Admission request sent to Principal / Super Admin for approval'); setF(blank)
  }
  return (
    <>
      <PageHeader serif={false} eyebrow="Institutional Admissions" title="New Admission" subtitle="Submit an admission request. The Principal / Super Admin will review and approve it before the student is enrolled." />
      <Section>
        <div className="mb-4"><Field label="Student photo"><PhotoInput value={f.photo} onChange={(v) => setF((x) => ({ ...x, photo: v }))} /></Field></div>
        <div className="grid gap-4 md:grid-cols-3">
          <Field label="Pre-fill from enquiry"><select className="input" value={f.fromEnquiry} onChange={(e) => fill(e.target.value)}><option value="">— None —</option>{db.enquiries.filter((e) => e.status !== 'Admitted').map((e) => <option key={e.id} value={e.id}>{e.student} ({e.id})</option>)}</select></Field>
          <Field label="Student full name" required><input className="input" value={f.name} onChange={set('name')} /></Field>
          <Field label="Gender"><select className="input" value={f.gender} onChange={set('gender')}><option>Male</option><option>Female</option></select></Field>
          <Field label="Date of birth"><input className="input" type="date" value={f.dob} onChange={set('dob')} /></Field>
          <Field label="Admit to class" required><select className="input" value={f.cls} onChange={set('cls')}><option value="">Select…</option>{db.classes.map((c) => c.name).sort((a, b) => a.localeCompare(b, undefined, { numeric: true })).map((c) => <option key={c}>{c}</option>)}</select></Field>
          <Field label="Previous school"><input className="input" value={f.prev} onChange={set('prev')} /></Field>
          <Field label="Father / guardian name" required><input className="input" value={f.father} onChange={set('father')} /></Field>
          <Field label="Contact phone" required><input className="input" value={f.phone} onChange={set('phone')} /></Field>
          <Field label="Home address"><input className="input" value={f.address} onChange={set('address')} /></Field>
        </div>
        <div className="mt-6 flex justify-end gap-2"><button className="btn-soft" onClick={() => setF(blank)}>Reset</button><button className="btn-primary" onClick={submit}><UserPlus size={15} />Send for approval</button></div>
      </Section>
      <Section className="mt-5" title="My admission requests" subtitle="Status of requests you sent for approval." pad={false}>
        {db.admissions.length ? <TableWrap><THead cols={['Student', 'Class', 'Date', 'Status']} /><tbody>{[...db.admissions].sort((a, b) => String(b.at).localeCompare(String(a.at))).map((a) => { const s = a.status || 'approved'; return <tr key={a.id} className="border-b border-slate-100"><td className="td font-semibold">{a.name}</td><td className="td">{a.cls}</td><td className="td text-xs">{a.at}</td><td className="td"><Badge tone={s === 'pending' ? 'amber' : s === 'rejected' ? 'red' : 'green'} dot>{s === 'pending' ? 'Waiting for approval' : s === 'rejected' ? 'Rejected' + (a.reason ? ' — ' + a.reason : '') : 'Approved'}</Badge></td></tr> })}</tbody></TableWrap> : <Empty text="No requests yet." />}
      </Section>
    </>
  )
}

function Visitors() {
  const { db, add, checkoutVisitor } = useData(); const toast = useToast()
  const [tab, setTab] = useState('all'); const [q, setQ] = useState(''); const [page, setPage] = useState(1)
  const nextBadge = 'VIS-' + (db.visitors.length + 1)
  const blank = { name: '', cnic: '', phone: '', purpose: 'Admissions Inquiry & Tour', host: 'Principal', adults: 1, child: 0 }
  const [f, setF] = useState(blank); const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const [form, setFormOpen] = useState(true)
  const on = db.visitors.filter((v) => !v.out)
  const list = db.visitors.filter((v) => (tab === 'all' || (tab === 'on' ? !v.out : v.out)) && (!q || (v.name + v.cnic + v.phone + v.badge).toLowerCase().includes(q.toLowerCase())))
  const per = 7, pages = Math.max(1, Math.ceil(list.length / per))
  const checkin = () => {
    if (!f.name || !f.cnic || !f.phone) return toast('Name, CNIC and phone are required')
    add('visitors', { badge: nextBadge, name: f.name, phone: f.phone, cnic: f.cnic, guests: Number(f.adults) + Number(f.child), purpose: f.purpose, zone: 'Reception', host: f.host, dept: '', in: new Date().toISOString(), out: null })
    setF(blank); toast('Pass issued: ' + nextBadge)
  }
  const hosts = ['Principal', 'Admissions Office', 'Accounts Office', ...db.staff.map((s) => s.name)]
  const purposes = ['Admissions Inquiry & Tour', 'Parent Meeting', 'Fee Installment Adjustment', 'Vendor / Delivery', 'Official Inspection', 'Document Submission']
  const zone = {}; on.forEach((v) => (zone[v.zone] = (zone[v.zone] || 0) + 1))
  return (
    <>
      <PageHeader serif={false} eyebrow="Campus Gate 1 • Reception Desk" title="Visitors Management" subtitle="Daily campus visitor log, security badge issuance, and appointment verification." actions={<><button className="btn-primary" onClick={() => setFormOpen(true)}><DoorOpen size={15} />Register New Visitor</button><button className="btn-soft" onClick={() => toast('Log exported')}>Export Log</button></>} />
      <div className="grid gap-4 md:grid-cols-4">
        <Stat label="Total Logged Today" value={db.visitors.filter((v) => v.in && v.in.slice(0, 10) === today()).length} icon={Users} /><Stat label="Currently On Campus" value={on.length} icon={DoorOpen} sub="Active badges" /><Stat label="Completed Visits" value={db.visitors.length - on.length} icon={CheckCircle2} sub="Passes returned" /><Stat label="Pre-Scheduled" value={db.appointments.filter((a) => a.date === today()).length} icon={ClipboardList} sub="Awaiting entry" />
      </div>
      {form && <Section className="mt-5" title="Expedited Visitor Induction" subtitle="Verify national credentials and allocate physical security passes before campus entry." right={<Badge tone="blue">Recommended Next Pass: #{nextBadge}</Badge>}>
        <div className="grid gap-4 md:grid-cols-4">
          <Field label="Visitor Full Name" required><input className="input" value={f.name} onChange={set('name')} placeholder="e.g. Dr. Tariq Mansoor" /></Field>
          <Field label="CNIC / National Identity Card" required><input className="input" value={f.cnic} onChange={set('cnic')} placeholder="42101-1234567-1" /></Field>
          <Field label="Contact Number" required><input className="input" value={f.phone} onChange={set('phone')} placeholder="Phone number" /></Field>
          <Field label="Purpose of Visit"><select className="input" value={f.purpose} onChange={set('purpose')}>{purposes.map((p) => <option key={p}>{p}</option>)}</select></Field>
          <Field label="Host / Person to Meet"><select className="input" value={f.host} onChange={set('host')}>{hosts.map((p) => <option key={p}>{p}</option>)}</select></Field>
          <Field label="Badge Pass Number"><input className="input" value={nextBadge} readOnly /></Field>
          <Field label="Party Headcount"><div className="flex gap-2"><input className="input" type="number" min="1" value={f.adults} onChange={set('adults')} title="Adults" /><input className="input" type="number" min="0" value={f.child} onChange={set('child')} title="Children" /></div></Field>
          <div className="flex items-end"><button className="btn-primary w-full" onClick={checkin}><ShieldCheck size={16} />Check-in & Issue Pass</button></div>
        </div></Section>}
      <Section className="mt-5" pad={false}>
        <div className="flex flex-wrap items-center gap-3 p-4"><SearchBox className="w-80" value={q} onChange={(v) => { setQ(v); setPage(1) }} placeholder="Search visitor name, CNIC/ID, phone or badge…" /><Tabs value={tab} onChange={(v) => { setTab(v); setPage(1) }} tabs={[{ value: 'all', label: `All (${db.visitors.length})` }, { value: 'on', label: `On Campus (${on.length})` }, { value: 'out', label: `Checked Out (${db.visitors.length - on.length})` }]} /></div>
        <TableWrap><THead cols={['Badge ID', 'Visitor Credentials', 'CNIC / Gov ID', 'Purpose & Zone', 'Host / Department', 'Check-in', '']} /><tbody>{list.slice((page - 1) * per, page * per).map((v) => (
          <tr key={v.id} className="border-b border-slate-100"><td className="td"><Badge tone={v.out ? 'slate' : 'blue'} dot={!v.out} className="font-mono">#{v.badge}</Badge></td><td className="td"><div className="flex items-center gap-3"><Avatar name={v.name} size={34} /><div><div className="font-semibold">{v.name}</div><div className="font-mono text-xs text-slate-500">{v.phone} • {v.guests} Guest{v.guests > 1 ? 's' : ''}</div></div></div></td><td className="td font-mono text-xs">{v.cnic}</td><td className="td"><div className="font-semibold">{v.purpose}</div><div className="text-xs text-slate-500">{v.zone}</div></td><td className="td"><div>{v.host}</div><div className="text-xs text-brand">{v.dept}</div></td><td className="td"><div className="font-mono font-semibold">{fmtTime(v.in)}</div>{!v.out ? <div className="text-xs text-brand">{Math.max(1, Math.round((Date.now() - new Date(v.in)) / 60000))} mins elapsed</div> : <div className="text-xs text-slate-500">Out {fmtTime(v.out)}</div>}</td><td className="td">{!v.out && <button className="btn-soft !px-3 !py-1" onClick={() => { checkoutVisitor(v.id); toast('Checked out: ' + v.name) }}><LogOut size={14} />Out</button>}</td></tr>))}</tbody></TableWrap>
        {!list.length && <Empty />}
        <Pager page={page} pages={pages} setPage={setPage} label={`Showing ${list.length ? (page - 1) * per + 1 : 0}–${Math.min(page * per, list.length)} of ${list.length} records`} />
      </Section>
      <div className="mt-5 grid gap-4 md:grid-cols-3">
        <Section title="Campus Zone Occupancy" right={<span className="text-xs text-slate-500">{on.length} Badges Live</span>}>{Object.entries(zone).map(([z, n]) => <div key={z} className="mb-3"><div className="flex justify-between text-sm"><span>{z}</span><b>{n}</b></div><div className="h-1.5 rounded bg-blue-100"><div className="h-full rounded bg-brand" style={{ width: (n / Math.max(1, on.length)) * 100 + '%' }} /></div></div>)}{!on.length && <Empty text="No visitors on campus" />}</Section>
        <Section title="Expected Next (Next 60m)">{db.appointments.filter((a) => a.date === today()).slice(0, 2).map((a) => <div key={a.id} className="mb-2 flex items-center gap-3 rounded-lg bg-blue-50/60 p-3"><Avatar name={a.name} size={34} /><div className="flex-1 text-sm"><b>{a.name}</b><div className="text-xs text-slate-500">{a.topic} • {a.time}</div></div><Badge tone="blue">Fast In</Badge></div>)}</Section>
        <Section title="Security Protocol"><ul className="mt-3 list-disc space-y-1 pl-5 text-xs text-slate-600"><li>Mandatory physical badge return upon departure.</li><li>No unaccompanied visitors allowed beyond block reception.</li></ul></Section>
      </div>
    </>
  )
}

export function Appointments() {
  const { db, add, patch, remove } = useData(); const toast = useToast()
  const [open, setOpen] = useState(false); const [f, setF] = useState({ name: '', with: 'Principal', topic: '', date: today(), time: '10:00' })
  const days = [...new Set(db.appointments.map((a) => a.date))].sort()
  return (
    <>
      <PageHeader serif={false} title="Appointments" subtitle="Schedule and track parent and visitor meetings." actions={<button className="btn-primary" onClick={() => setOpen(true)}><CalendarPlus size={15} />Schedule Appointment</button>} />
      <div className="space-y-5">{days.map((d) => <Section key={d} title={d === today() ? 'Today' : fmtDate(d, { weekday: 'long', month: 'short', day: 'numeric' })} pad={false}><TableWrap><THead cols={['Time', 'Visitor', 'Meeting with', 'Topic', 'Status', '']} /><tbody>{db.appointments.filter((a) => a.date === d).sort((a, b) => a.time.localeCompare(b.time)).map((a) => <tr key={a.id} className="border-b border-slate-100"><td className="td font-mono font-semibold text-brand">{a.time}</td><td className="td font-semibold">{a.name}</td><td className="td">{a.with}</td><td className="td text-slate-600">{a.topic}</td><td className="td"><select className="rounded-full border border-slate-200 bg-white px-2 py-1 text-xs font-semibold" value={a.status} onChange={(e) => patch('appointments', a.id, { status: e.target.value })}>{['Scheduled', 'Confirmed', 'Arrived / Waiting', 'Completed', 'Cancelled'].map((s) => <option key={s}>{s}</option>)}</select></td><td className="td"><button className="text-xs text-red-500" onClick={() => window.confirm('Delete this appointment?') && remove('appointments', a.id)}>Cancel</button></td></tr>)}</tbody></TableWrap></Section>)}</div>
      <Modal open={open} onClose={() => setOpen(false)} title="Schedule Appointment" footer={<button className="btn-primary" onClick={() => { if (!f.name || !f.topic) return toast('Fill name and topic'); add('appointments', { ...f, status: 'Scheduled' }); setOpen(false); toast('Appointment scheduled') }}>Save</button>}>
        <div className="grid gap-4 sm:grid-cols-2"><Field label="Visitor name" required><input className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field><Field label="Meeting with"><select className="input" value={f.with} onChange={(e) => setF({ ...f, with: e.target.value })}>{['Principal', 'VP Academics', 'Accounts Department', 'Admissions'].map((s) => <option key={s}>{s}</option>)}</select></Field><Field label="Date"><input className="input" type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></Field><Field label="Time"><input className="input" type="time" value={f.time} onChange={(e) => setF({ ...f, time: e.target.value })} /></Field><div className="sm:col-span-2"><Field label="Topic" required><input className="input" value={f.topic} onChange={(e) => setF({ ...f, topic: e.target.value })} /></Field></div></div>
      </Modal>
    </>
  )
}

function StudentSearch() {
  const { db, add } = useData(); const toast = useToast(); const { user } = useAuth(); const [sp] = useSearchParams()
  const [q, setQ] = useState(sp.get('q') || ''); const [cls, setCls] = useState('All'); const [sel, setSel] = useState(null)
  const list = db.students.filter((s) => (cls === 'All' || s.cls.startsWith(cls)) && (!q || (s.name + s.grn + s.roll).toLowerCase().includes(q.toLowerCase()))).slice(0, 8)
  const target = sel || list[0]
  const [gp, setGp] = useState({ reason: '', pickup: '', cnic4: '' })
  const gen = () => {
    if (!target) return toast('Select a student first')
    if (!gp.reason || !gp.pickup) return toast('Reason and pickup person are required')
    const rec = { student: target.name, grn: target.grn, reason: gp.reason, pickup: gp.pickup, cnic4: gp.cnic4, by: user.name, at: new Date().toISOString() }
    add('gatePasses', rec); printGatePass({ ...rec, photo: target.photo }); toast('Gate pass generated'); setGp({ reason: '', pickup: '', cnic4: '' })
  }
  const classes = ['All', ...new Set(db.students.map((s) => s.cls.split('-')[0]))]
  return (
    <>
      <PageHeader serif={false} title="Student Directory Lookup" subtitle="Authorized basic directory search for front desk assistance, parent verification, and gate pass coordination." actions={<Badge tone="blue">Reception Tier Access</Badge>} />
      <div className="grid gap-5 xl:grid-cols-[1.7fr_1fr]">
        <div>
          <div className="card mb-4 flex flex-wrap gap-3 p-4"><SearchBox className="min-w-[220px] flex-1" value={q} onChange={setQ} placeholder="Search name, GRN or roll…" /><select className="input !w-auto" value={cls} onChange={(e) => setCls(e.target.value)}>{classes.map((c) => <option key={c} value={c}>{c === 'All' ? 'All Classes' : 'Class ' + c}</option>)}</select></div>
          <div className="mb-3 text-xs text-slate-500">{list.length} records shown • Active Roster</div>
          <div className="space-y-4">{list.map((s) => (
            <div key={s.id} className={cn('card overflow-hidden border-l-4 p-4', target?.id === s.id ? 'border-l-brand' : 'border-l-slate-200')}>
              <div className="flex gap-4"><Avatar name={s.name} photo={s.photo} size={64} /><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><span className="font-serif text-xl font-bold">{s.name}</span><Badge tone="blue" className="font-mono">GRN-{s.grn}</Badge><Badge className="font-mono">Roll #{s.roll}</Badge></div><div className="text-sm text-slate-600">Class {s.cls}</div></div></div>
              <div className="mt-3 grid gap-3 rounded-xl bg-blue-50/60 p-3 text-sm sm:grid-cols-2"><div><div className="label">Father / Guardian</div><b>{s.father}</b><div className="font-mono text-xs text-brand">{s.phone}</div></div><div><div className="label">Admission No. (GRN)</div><b>{s.grn}</b></div></div>
              {s.medical && <div className="mt-2 text-xs text-slate-500">ⓘ {s.medical}</div>}
              <div className="mt-3 flex gap-2"><button className="btn-tint !py-1.5" onClick={() => toast(`Contact card: ${s.father} ${s.phone}`)}><FileText size={14} />Contact Card</button><button className="btn-primary !py-1.5" onClick={() => setSel(s)}><IdCard size={14} />Issue Gate Pass</button></div>
            </div>))}{!list.length && <Empty text="No students match." />}</div>
        </div>
        <div className="space-y-5 xl:sticky xl:top-0 xl:self-start">
          <Section title="Issue Early Gate Pass" right={<Badge tone="green">Active Portal</Badge>}>
            <p className="mb-3 text-xs text-slate-500">Front desk authorization for early departure due to medical necessity, official appointment, or emergency parent pickup.</p>
            <div className="space-y-3"><Field label="Selected Student & GRN"><input className="input" readOnly value={target ? `${target.name} (GRN-${target.grn})` : ''} /></Field><Field label="Departure Reason" required><select className="input" value={gp.reason} onChange={(e) => setGp({ ...gp, reason: e.target.value })}><option value="">Select departure reason…</option>{['Medical necessity', 'Official appointment', 'Family emergency', 'Parent pickup'].map((r) => <option key={r}>{r}</option>)}</select></Field><Field label="Person Picking Up (Full Name)" required><input className="input" value={gp.pickup} onChange={(e) => setGp({ ...gp, pickup: e.target.value })} placeholder={target ? `e.g. ${target.father} (Father)` : ''} /></Field><div className="grid grid-cols-2 gap-3"><Field label="CNIC / ID Last 4"><input className="input" maxLength={4} value={gp.cnic4} onChange={(e) => setGp({ ...gp, cnic4: e.target.value })} /></Field><Field label="Authorized By"><input className="input" readOnly value={user.name.split(' ').slice(0, 2).join(' ')} /></Field></div><button className="btn-primary w-full" onClick={gen}><Printer size={15} />Generate Gate Pass Slip</button></div>
            {db.gatePasses.length > 0 && <div className="mt-4 border-t border-slate-100 pt-3 text-xs text-slate-500">Issued today: {db.gatePasses.length} • last: {db.gatePasses[0].student}</div>}
          </Section>
          <div className="rounded-xl border border-red-100 bg-red-50 p-4 text-xs text-slate-700"><b className="text-red-700">Mandatory Security Protocol</b><p className="mt-1">Unregistered visitors or non-guardian individuals collecting students must produce original CNIC/ID and await verbal telephone clearance from the registered guardian prior to gate badge issuance.</p></div>
        </div>
      </div>
    </>
  )
}

export default function FrontDesk() {
  return (<><Route path="my-attendance" element={<MyAttendance />} /><Route path="paper-maker" element={<PaperMaker />} /><Route path="announcements" element={<Announcements />} /><Route index element={<Dashboard />} /><Route path="enquiries" element={<Enquiries />} /><Route path="new-admission" element={<NewAdmission />} /><Route path="visitors" element={<Visitors />} /><Route path="appointments" element={<Appointments />} /><Route path="student-search" element={<StudentSearch />} /><Route path="profile" element={<ProfilePage />} /></>)
}
