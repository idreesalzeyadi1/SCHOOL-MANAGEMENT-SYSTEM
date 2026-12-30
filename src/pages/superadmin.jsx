import Backup from './backup'
import PaperMaker from './papermaker'
import ScanAttendance from './scanattendance'
import MyAttendance from './myattendance'
import StaffAttendance from './staffattendance'
import OnlinePayments from './onlinepayments'
import { METHODS, accountsOf } from '../lib/payaccounts'
import IdCards from './idcards'
import AwardList from './awardlist'
import Certificates from './certificates'
import Reports from './reports'
import AccessLinks from './accesslinks'
import { MasterSheetPage, StandingsPage } from './master'
import { Appointments } from './frontdesk'
import { Students } from './principal'
import StaffPage from './staff'
import Payroll from './payroll'
import Expenses from './expenses'
import Announcements from './announcements'
import { useEffect, useState } from 'react'
import { Link, Route } from 'react-router-dom'
import { Building2, GraduationCap, ShieldCheck, UserCog, UserPlus, Briefcase } from 'lucide-react'
import { useData } from '../context/DataContext'
import { Avatar, Badge, Empty, Field, Modal, PageHeader, Section, Stat, TableWrap, THead, SearchBox, useToast } from '../components/ui'
import { ListPage, ProfilePage } from './shared'
import UsersPage from './users'
import Attendance from './attendance'
import AdmissionRequests from './admissions'
import ClassesPage from './classes'
import AdminMarks from './marks'
import Results from './reportcards'
import Promotion from './promotion'
import AbsenceInsights from '../components/AbsenceInsights'
import { school } from '../config'
import { num, timeAgo, cn } from '../lib/utils'

const ROLES = [['super', 'Super Admin', 'Everything: accounts, campuses, all data'], ['admin', 'Principal / Admin', 'Campus operations, staff, students, approvals'], ['accountant', 'Accountant / Bursar', 'Fees, vouchers, receipts, dues, reports'], ['teacher', 'Teacher', 'Attendance and marks for assigned classes'], ['student', 'Student', 'Own timetable, results, attendance, notices'], ['frontdesk', 'Front Desk', 'Admissions, visitors, appointments, directory']]
const roleName = Object.fromEntries(ROLES.map(([k, n]) => [k, n]))

function Dashboard() {
  const { db, add, log } = useData(); const toast = useToast()
  const [q, setQ] = useState(''); const [prov, setProv] = useState(false); const [pf, setPf] = useState({ name: '', host: '', type: 'Secondary', head: '' })
  const pending = db.profiles.filter((p) => p.role === 'pending')
  const admins = db.profiles.filter((p) => ['super', 'admin'].includes(p.role))
  const list = db.campuses.filter((c) => !q || (c.name + (c.host || '')).toLowerCase().includes(q.toLowerCase()))
  return (
    <>
      <PageHeader eyebrow="Platform › Dashboard" title="Platform Overview" subtitle="Governance, accounts and school activity" actions={<><Link to="users" className="btn-soft"><UserPlus size={15} />Manage Users</Link><button className="btn-primary" onClick={() => setProv(true)}><Building2 size={15} />Add Campus</button></>} />
      <AbsenceInsights />
      <div className="grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-4">
        <Stat label="Campuses" value={db.campuses.length} icon={Building2} serif />
        <Stat label="Student Roster" value={num(db.students.length)} icon={GraduationCap} serif />
        <Stat label="Faculty & Staff" value={num(db.staff.length)} icon={Briefcase} serif />
        <Stat label="Administrators" value={admins.length} icon={ShieldCheck} serif sub={`${db.profiles.length} accounts in total`} />
      </div>
      <div className="mt-5 grid gap-5 xl:grid-cols-[1.8fr_1fr]">
        <div className="space-y-5">
          <Section title="Campuses" right={<SearchBox value={q} onChange={setQ} placeholder="Search campus…" className="w-60" />} pad={false}>
            {list.length ? <TableWrap><THead cols={['Campus', 'Type / Phase', 'Head of School', 'Enrollment']} /><tbody>{list.map((c) => <tr key={c.id} className="border-b border-slate-100"><td className="td"><b>{c.name}</b><div className="font-mono text-xs text-slate-500">{c.host}</div></td><td className="td">{c.type}</td><td className="td">{c.head}</td><td className="td font-semibold">{num(c.enrolled)}</td></tr>)}</tbody></TableWrap> : <Empty text="No campuses added yet." />}
            <div className="border-t border-slate-100 px-5 py-3 text-sm"><Link to="campuses" className="font-semibold text-brand">Manage campuses →</Link></div>
          </Section>
          <Section title="Recent Platform Activity" right={<Link to="audit" className="text-sm font-semibold text-brand">View Full Audit Log →</Link>}>
            <div className="divide-y divide-slate-100">{db.auditLogs.slice(0, 5).map((l) => <div key={l.id} className="flex items-start gap-3 py-3"><span className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-brand"><UserCog size={16} /></span><div><div className="text-sm font-medium">{l.text}</div><div className="text-xs text-slate-500">{timeAgo(l.at)} • by <b>{l.by}</b></div></div></div>)}{!db.auditLogs.length && <Empty text="No activity yet." />}</div>
          </Section>
        </div>
        <div className="space-y-5">
          <Section title="Accounts Awaiting Approval" right={<Badge tone={pending.length ? 'amber' : 'slate'}>{pending.length}</Badge>}>
            {pending.map((p) => <div key={p.id} className="mb-2 flex items-center justify-between rounded-xl border border-slate-200 p-3 text-sm"><div><b>{p.name || p.email}</b><div className="text-xs text-slate-500">{p.email}</div></div><Link to="users" className="btn-tint !px-3 !py-1">Assign role</Link></div>)}
            {!pending.length && <Empty text="No pending accounts." />}
          </Section>
          <Section title="Platform Administrators" right={<Link to="admins" className="text-sm font-semibold text-brand">Directory</Link>}>{admins.slice(0, 4).map((a) => <div key={a.id} className="flex items-center gap-3 border-b border-slate-100 py-2.5 last:border-0"><Avatar name={a.name || a.email} size={34} /><div className="flex-1 text-sm"><b>{a.name || a.email}</b><div className="text-xs text-slate-500">{roleName[a.role]}</div></div><Badge tone="green" dot>Active</Badge></div>)}{!admins.length && <Empty text="None" />}</Section>
        </div>
      </div>
      <Modal open={prov} onClose={() => setProv(false)} title="Add Campus" footer={<button className="btn-primary" onClick={() => { if (!pf.name) return toast('Campus name required'); add('campuses', { ...pf, enrolled: 0 }); log('Campus added: ' + pf.name, 'Super Admin'); setProv(false); setPf({ name: '', host: '', type: 'Secondary', head: '' }); toast('Campus added') }}>Save</button>}>
        <div className="grid gap-4 sm:grid-cols-2"><Field label="Campus name" required><input className="input" value={pf.name} onChange={(e) => setPf({ ...pf, name: e.target.value })} /></Field><Field label="Domain / code"><input className="input" value={pf.host} onChange={(e) => setPf({ ...pf, host: e.target.value })} /></Field><Field label="School type"><select className="input" value={pf.type} onChange={(e) => setPf({ ...pf, type: e.target.value })}>{['Primary', 'Secondary', 'All-Through'].map((t) => <option key={t}>{t}</option>)}</select></Field><Field label="Head of school"><input className="input" value={pf.head} onChange={(e) => setPf({ ...pf, head: e.target.value })} /></Field></div>
      </Modal>
    </>
  )
}

function Campuses() {
  const { db, add, remove } = useData()
  return <ListPage eyebrow="Platform Governance" title="Schools / Campuses" subtitle="All campuses of this school." rows={db.campuses} searchKeys={['name', 'host', 'head']} addLabel="Add campus"
    cols={[{ h: 'Campus', r: (c) => <div><b>{c.name}</b><div className="font-mono text-xs text-slate-500">{c.host}</div></div> }, { h: 'Type', k: 'type' }, { h: 'Head', k: 'head' }, { h: 'Enrolled', r: (c) => num(c.enrolled) }]}
    fields={[{ k: 'name', label: 'Campus name', required: true }, { k: 'host', label: 'Domain / code' }, { k: 'type', label: 'Type', options: ['Primary', 'Secondary', 'All-Through'] }, { k: 'head', label: 'Head of school' }, { k: 'enrolled', label: 'Enrolled students', type: 'number' }]}
    onAdd={(v) => add('campuses', { ...v, enrolled: Number(v.enrolled) || 0 })} onDelete={(id) => remove('campuses', id)} />
}

function Admins() {
  const { db } = useData()
  const rows = db.profiles.filter((p) => ['super', 'admin'].includes(p.role)).map((p) => ({ ...p, name: p.name || p.email }))
  return <ListPage eyebrow="Platform Governance" title="Admin Accounts" subtitle="Accounts with administrator access. Change roles in User Management." rows={rows} searchKeys={['name', 'email']}
    cols={[{ h: 'Administrator', r: (a) => <div className="flex items-center gap-3"><Avatar name={a.name} photo={a.photo} size={32} /><div><b>{a.name}</b><div className="text-xs text-slate-500">{a.email}</div></div></div> }, { h: 'Role', r: (a) => <Badge tone="blue">{roleName[a.role]}</Badge> }, { h: 'Title', k: 'title' }]} />
}

function Roles() {
  const { db } = useData()
  return <ListPage eyebrow="Platform Governance" title="Roles & Permissions" subtitle="Access is enforced by the database (Row Level Security), per role." rows={ROLES.map(([k, n, s]) => ({ id: k, role: n, users: db.profiles.filter((p) => p.role === k).length, scope: s }))} searchKeys={['role']} cols={[{ h: 'Role', r: (r) => <b>{r.role}</b> }, { h: 'Users', k: 'users' }, { h: 'Scope', k: 'scope' }]} />
}

function Config({ title, subtitle, items }) {
  return <><PageHeader eyebrow="Platform" title={title} subtitle={subtitle} /><Section>{items.map(([a, b]) => <div key={a} className="flex items-center justify-between border-b border-slate-100 py-3 text-sm last:border-0"><span className="text-slate-500">{a}</span><b>{b}</b></div>)}<p className="mt-4 text-xs text-slate-400">These values come from the <code>.env</code> file of this deployment. Edit it and redeploy to change them.</p></Section></>
}
function SettingsForm({ title, subtitle, fields }) {
  const { db, saveSettings } = useData(); const toast = useToast()
  const [f, setF] = useState(() => Object.fromEntries(fields.map(([k]) => [k, school[k] ?? ''])))
  const save = () => {
    for (const [k, , t] of fields) if (t === 'number' && (f[k] === '' || isNaN(Number(f[k])))) return toast('Enter a valid number')
    if (fields.some(([k]) => k === 'name') && !String(f.name).trim()) return toast('School name is required')
    if (f.whatsapp && String(f.whatsapp).replace(/\D/g, '').length < 10) return toast('Enter a valid WhatsApp number')
    saveSettings(Object.fromEntries(fields.map(([k, , t]) => [k, t === 'number' ? Number(f[k]) : String(f[k]).trim()]))); toast('Saved')
  }
  return <><PageHeader eyebrow="Platform" title={title} subtitle={subtitle} />
    <Section><div className="grid gap-4 md:grid-cols-2">{fields.map(([k, label, t, hint]) => <Field key={k} label={label} hint={hint}><input className="input" type={t === 'number' ? 'number' : 'text'} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></Field>)}</div>
      <div className="mt-5 flex justify-end"><button className="btn-primary" onClick={save}>Save changes</button></div>
      <p className="mt-3 text-xs text-slate-400">Saved in the database — applies to the whole school immediately. (Defaults come from the .env file.)</p></Section></>
}
const AcademicConfig = () => <SettingsForm title="Academic Configuration" subtitle="Session, term and grading defaults." fields={[['session', 'Academic session', 'text', 'e.g. 2025–26'], ['term', 'Current term'], ['exam', 'Exam name', 'text', 'e.g. Mid-Term Examination'], ['passMark', 'Pass mark per subject (%)', 'number'], ['minAttendance', 'Minimum attendance %', 'number'], ['currency', 'Currency'], ['lateFee', 'Late fee after due date', 'number', 'Printed on fee vouchers'], ['bank', 'Bank / payment details', 'text', 'Printed on fee vouchers, e.g. HBL Model Town — A/C 0123456789']]} />

function PayAccounts() {
  const { db, saveSettings } = useData(); const toast = useToast()
  const saved = accountsOf(db); const key = JSON.stringify(saved)
  const [rows, setRows] = useState(() => saved.map((a) => ({ ...a }))); const [dirty, setDirty] = useState(false)
  useEffect(() => { if (!dirty) setRows(saved.map((a) => ({ ...a }))) }, [key]) // eslint-disable-line
  const set = (i, k, v) => { setDirty(true); setRows((r) => r.map((x, j) => (j === i ? { ...x, [k]: v } : x))) }
  const save = () => {
    const clean = rows.map((a) => ({ id: a.id || 'acc-' + Math.random().toString(36).slice(2, 8), method: a.method, title: (a.title || '').trim(), number: (a.number || '').trim(), bank: (a.bank || '').trim(), note: (a.note || '').trim() })).filter((a) => a.number)
    saveSettings({ payAccounts: clean }); setRows(clean); setDirty(false); toast('Payment accounts saved')
  }
  return <Section className="mt-6" title="Online payment accounts" subtitle="Shown to parents on the My Fees page. They send money here and submit the transaction ID for the accountant to verify.">
    <div className="space-y-3">{rows.map((a, i) => (
      <div key={i} className="grid gap-2 rounded-xl border border-slate-200 p-3 md:grid-cols-[130px_1fr_1fr_1fr_auto]">
        <select className="input" value={a.method} onChange={(e) => set(i, 'method', e.target.value)}>{METHODS.map((m) => <option key={m}>{m}</option>)}</select>
        <input className="input" placeholder="Account title" value={a.title || ''} onChange={(e) => set(i, 'title', e.target.value)} />
        <input className="input" placeholder="Mobile / account / IBAN" value={a.number || ''} onChange={(e) => set(i, 'number', e.target.value)} />
        <input className="input" placeholder={a.method === 'Bank Transfer' ? 'Bank name' : 'Note (optional)'} value={(a.method === 'Bank Transfer' ? a.bank : a.note) || ''} onChange={(e) => set(i, a.method === 'Bank Transfer' ? 'bank' : 'note', e.target.value)} />
        <button className="btn-soft !text-red-600" onClick={() => { setDirty(true); setRows((r) => r.filter((_, j) => j !== i)) }}>Remove</button>
      </div>))}
      {!rows.length && <p className="text-sm text-slate-400">No accounts yet — online payment is hidden from parents until you add one.</p>}
    </div>
    <div className="mt-4 flex flex-wrap justify-between gap-2"><button className="btn-soft" onClick={() => { setDirty(true); setRows((r) => [...r, { method: 'JazzCash', title: '', number: '' }]) }}>+ Add account</button><button className="btn-primary" onClick={save}>Save accounts</button></div>
  </Section>
}

const SystemSettings = () => <><SettingsForm title="System Settings" subtitle="School identity shown across the app and on printouts." fields={[['name', 'School name'], ['tagline', 'Tagline'], ['city', 'City'], ['principalName', 'Principal name', 'text', 'Printed under the signature on report cards'], ['whatsapp', 'School WhatsApp number', 'text', 'With country code, e.g. 923001234567']]} /><PayAccounts /><p className="mt-4 text-xs text-slate-500">Database: {import.meta.env.VITE_SUPABASE_URL ? new URL(import.meta.env.VITE_SUPABASE_URL).host : 'Not configured'}</p></>

function Audit() {
  const { db } = useData()
  return <ListPage eyebrow="Operations & Security" title="Audit Logs" subtitle="Chronological record of administrative events." rows={db.auditLogs} searchKeys={['text', 'by']} cols={[{ h: 'When', r: (l) => timeAgo(l.at) }, { h: 'Event', k: 'text' }, { h: 'By', k: 'by' }]} />
}

export default function SuperAdmin() {
  return (<><Route index element={<Dashboard />} /><Route path="scan-attendance" element={<ScanAttendance admin />} /><Route path="staff-attendance" element={<StaffAttendance />} /><Route path="my-attendance" element={<MyAttendance />} /><Route path="paper-maker" element={<PaperMaker />} /><Route path="announcements" element={<Announcements />} /><Route path="students" element={<Students />} /><Route path="staff" element={<StaffPage />} /><Route path="payroll" element={<Payroll />} /><Route path="expenses" element={<Expenses />} /><Route path="appointments" element={<Appointments />} /><Route path="idcards" element={<IdCards />} /><Route path="promotion" element={<Promotion />} /><Route path="campuses" element={<Campuses />} /><Route path="admins" element={<Admins />} /><Route path="users" element={<UsersPage />} /><Route path="attendance" element={<Attendance />} /><Route path="admissions" element={<AdmissionRequests />} /><Route path="classes" element={<ClassesPage />} /><Route path="marks" element={<AdminMarks />} /><Route path="access-links" element={<AccessLinks />} /><Route path="reports" element={<Reports />} /><Route path="certificates" element={<Certificates />} /><Route path="award-lists" element={<AwardList />} /><Route path="master-sheet" element={<MasterSheetPage />} /><Route path="top-positions" element={<StandingsPage />} /><Route path="results" element={<Results />} /><Route path="roles" element={<Roles />} /><Route path="academic-config" element={<AcademicConfig />} /><Route path="settings" element={<SystemSettings />} /><Route path="audit" element={<Audit />} /><Route path="online-payments" element={<OnlinePayments />} /><Route path="backup" element={<Backup />} /><Route path="security" element={<ProfilePage />} /></>)
}
