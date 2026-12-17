import { useState } from 'react'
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
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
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
    cols={[{ h: 'Administrator', r: (a) => <div className="flex items-center gap-3"><Avatar name={a.name} size={32} /><div><b>{a.name}</b><div className="text-xs text-slate-500">{a.email}</div></div></div> }, { h: 'Role', r: (a) => <Badge tone="blue">{roleName[a.role]}</Badge> }, { h: 'Title', k: 'title' }]} />
}

function Roles() {
  const { db } = useData()
  return <ListPage eyebrow="Platform Governance" title="Roles & Permissions" subtitle="Access is enforced by the database (Row Level Security), per role." rows={ROLES.map(([k, n, s]) => ({ id: k, role: n, users: db.profiles.filter((p) => p.role === k).length, scope: s }))} searchKeys={['role']} cols={[{ h: 'Role', r: (r) => <b>{r.role}</b> }, { h: 'Users', k: 'users' }, { h: 'Scope', k: 'scope' }]} />
}

function Config({ title, subtitle, items }) {
  return <><PageHeader eyebrow="Platform" title={title} subtitle={subtitle} /><Section>{items.map(([a, b]) => <div key={a} className="flex items-center justify-between border-b border-slate-100 py-3 text-sm last:border-0"><span className="text-slate-500">{a}</span><b>{b}</b></div>)}<p className="mt-4 text-xs text-slate-400">These values come from the <code>.env</code> file of this deployment. Edit it and redeploy to change them.</p></Section></>
}
const AcademicConfig = () => <Config title="Academic Configuration" subtitle="Session, term and grading defaults." items={[['Academic session', school.session], ['Current term', school.term], ['Exam name', school.exam], ['Pass mark per subject', school.passMark], ['Minimum attendance %', school.minAttendance], ['Currency', school.currency]]} />
const SystemSettings = () => <Config title="System Settings" subtitle="Deployment information." items={[['School name', school.name], ['Tagline', school.tagline], ['City', school.city || '—'], ['Database', import.meta.env.VITE_SUPABASE_URL ? new URL(import.meta.env.VITE_SUPABASE_URL).host : 'Not configured']]} />

function Audit() {
  const { db } = useData()
  return <ListPage eyebrow="Operations & Security" title="Audit Logs" subtitle="Chronological record of administrative events." rows={db.auditLogs} searchKeys={['text', 'by']} cols={[{ h: 'When', r: (l) => timeAgo(l.at) }, { h: 'Event', k: 'text' }, { h: 'By', k: 'by' }]} />
}
function Backup() {
  return <><PageHeader eyebrow="Operations & Security" title="Backup & Recovery" subtitle="Database backups are managed by Supabase." /><Section><ul className="list-disc space-y-2 pl-5 text-sm text-slate-600"><li>Open your Supabase project › <b>Database › Backups</b> to see daily backups and restore points.</li><li>For a manual copy: <b>Table Editor › Export</b>, or run <code>pg_dump</code> against the connection string.</li><li>To move this school to a new Supabase project: run <code>supabase/schema.sql</code> there, then change the two keys in <code>.env</code>.</li></ul></Section></>
}

export default function SuperAdmin() {
  return (<><Route index element={<Dashboard />} /><Route path="campuses" element={<Campuses />} /><Route path="admins" element={<Admins />} /><Route path="users" element={<UsersPage />} /><Route path="attendance" element={<Attendance />} /><Route path="admissions" element={<AdmissionRequests />} /><Route path="classes" element={<ClassesPage />} /><Route path="marks" element={<AdminMarks />} /><Route path="results" element={<Results />} /><Route path="roles" element={<Roles />} /><Route path="academic-config" element={<AcademicConfig />} /><Route path="settings" element={<SystemSettings />} /><Route path="audit" element={<Audit />} /><Route path="backup" element={<Backup />} /><Route path="security" element={<ProfilePage />} /></>)
}
