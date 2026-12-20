import { useState } from 'react'
import { UserPlus, Pencil, Eye, EyeOff, Copy, KeyRound, Ban } from 'lucide-react'
import { useData } from '../context/DataContext'
import { useAuth } from '../context/AuthContext'
import { Badge, Empty, Field, Modal, PageHeader, Section, TableWrap, THead, SearchBox, useToast } from '../components/ui'
import { PERMS, effectivePerms, assignmentsOf } from '../lib/perms'
import { cn } from '../lib/utils'
import { school } from '../config'

export const ROLES = [['super', 'Super Admin', 'Everything: accounts, campuses, all data'], ['admin', 'Principal / Admin', 'Campus operations, staff, students, approvals'], ['accountant', 'Accountant / Bursar', 'Fees, vouchers, receipts, dues, reports'], ['teacher', 'Teacher', 'Attendance and marks for assigned classes'], ['student', 'Student', 'Own timetable, results, attendance, notices'], ['frontdesk', 'Front Desk', 'Admissions, visitors, appointments, directory']]

function ChipPick({ options, value, onChange, empty }) {
  const toggle = (o) => onChange(value.includes(o) ? value.filter((x) => x !== o) : [...value, o])
  if (!options.length) return <div className="text-xs text-slate-400">{empty}</div>
  return <div className="flex flex-wrap gap-2">{options.map((o) => <button type="button" key={o} onClick={() => toggle(o)} className={cn('rounded-full border px-3 py-1 text-xs font-semibold', value.includes(o) ? 'border-brand bg-brand text-white' : 'border-slate-200 bg-white text-slate-600')}>{o}</button>)}</div>
}

function StudentLogins() {
  const { db, setProfile, createStudentLogin, changeStudentPassword } = useData(); const toast = useToast()
  const [q, setQ] = useState(''); const [show, setShow] = useState({}); const [busy, setBusy] = useState('')
  const [mode, setMode] = useState(null) // { kind: 'create' | 'change', s, c }
  const [fe, setFe] = useState(''); const [fp, setFp] = useState(''); const [er, setEr] = useState(''); const [wait, setWait] = useState(false)
  const rnd = () => { const a = 'abcdefghjkmnpqrstuvwxyz23456789'; return Array.from({ length: 8 }, () => a[Math.floor(Math.random() * a.length)]).join('') }
  const openCreate = (s) => { setFe(`${s.grn}@${school.studentDomain}`); setFp(rnd()); setEr(''); setMode({ kind: 'create', s }) }
  const openChange = (s, c) => { setFp(rnd()); setEr(''); setMode({ kind: 'change', s, c }) }
  const go = async () => {
    setEr(''); setWait(true)
    try {
      if (mode.kind === 'create') { if (!fe.trim() || fp.length < 6) throw new Error('Email and a password of at least 6 characters are required.'); await createStudentLogin(mode.s, { email: fe, password: fp }); toast('Login created') }
      else { await changeStudentPassword(mode.c, fp); toast('Password changed') }
      setMode(null)
    } catch (e) { setEr(e.message) } finally { setWait(false) }
  }
  const prof = (s) => db.profiles.find((p) => p.student_id === s.id)
  const toggleDisable = (s) => { const p = prof(s); if (!p) return; const to = !p.disabled; if (window.confirm(to ? `Disable login of ${s.name}?` : `Enable login of ${s.name} again?`)) { setProfile(p.id, { disabled: to }); toast(to ? 'Login disabled' : 'Login enabled') } }
  const cred = Object.fromEntries(db.credentials.map((c) => [c.id, c]))
  const rows = db.students.filter((s) => !q || (s.name + s.cls + s.grn + (cred[s.id]?.email || '')).toLowerCase().includes(q.toLowerCase()))
  const copy = (s) => { try { navigator.clipboard.writeText(s); toast('Copied') } catch {} }
  return (
    <Section title="Student logins" subtitle="Create a login only when a student needs one. Email and password are visible only to Super Admin and Principal." pad={false} className="mt-6">
      <Modal open={!!mode} onClose={() => setMode(null)} title={mode?.kind === 'create' ? 'Create student login' : 'Change student password'} footer={<><button className="btn-soft" onClick={() => setMode(null)}>Cancel</button><button className="btn-primary" disabled={wait} onClick={go}>{wait ? 'Please wait…' : mode?.kind === 'create' ? 'Create login' : 'Change password'}</button></>}>
        <div className="space-y-4">
          <div className="text-sm text-slate-600"><b>{mode?.s.name}</b> • Class {mode?.s.cls} • GRN-{mode?.s.grn}</div>
          <Field label="Login email">{mode?.kind === 'create' ? <input className="input" value={fe} onChange={(e) => setFe(e.target.value)} /> : <input className="input" disabled value={mode?.c.email} />}</Field>
          <Field label={mode?.kind === 'create' ? 'Password' : 'New password'} hint="Minimum 6 characters. You can type your own or keep the generated one."><div className="flex gap-2"><input className="input font-mono" value={fp} onChange={(e) => setFp(e.target.value)} /><button type="button" className="btn-soft" onClick={() => setFp(rnd())}>Generate</button></div></Field>
          {er && <div className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{er}</div>}
        </div>
      </Modal>
      <div className="p-5"><SearchBox value={q} onChange={setQ} placeholder="Search student, class, GRN or email…" className="max-w-sm" /></div>
      <TableWrap><THead cols={['Student', 'Class', 'Login email', 'Password', '']} /><tbody>{rows.map((s) => { const c = cred[s.id]; return (
        <tr key={s.id} className="border-b border-slate-100">
          <td className="td"><b>{s.name}</b><div className="text-xs text-slate-500">GRN-{s.grn}</div></td>
          <td className="td"><Badge tone="blue">{s.cls}</Badge></td>
          <td className="td font-mono text-xs">{c ? <span className="flex items-center gap-1">{c.email}<button onClick={() => copy(c.email)} className="rounded p-1 text-slate-400 hover:text-brand"><Copy size={13} /></button></span> : <span className="text-slate-300">No login yet</span>}</td>
          <td className="td font-mono text-xs">{c ? <span className="flex items-center gap-1">{show[s.id] ? c.password : '••••••••'}<button onClick={() => setShow({ ...show, [s.id]: !show[s.id] })} className="rounded p-1 text-slate-400 hover:text-brand">{show[s.id] ? <EyeOff size={13} /> : <Eye size={13} />}</button><button onClick={() => copy(c.password)} className="rounded p-1 text-slate-400 hover:text-brand"><Copy size={13} /></button></span> : null}</td>
          <td className="td">{c ? <div className="flex gap-2"><button className="btn-soft !py-1.5" onClick={() => openChange(s, c)}><KeyRound size={13} />Change password</button>{prof(s) && <button className={`btn-soft !py-1.5 ${prof(s).disabled ? '' : '!text-red-600'}`} onClick={() => toggleDisable(s)}><Ban size={13} />{prof(s).disabled ? 'Enable' : 'Disable'}</button>}</div> : <button className="btn-soft !py-1.5" onClick={() => openCreate(s)}><KeyRound size={13} />Create login</button>}</td>
        </tr>) })}</tbody></TableWrap>
      {!rows.length && <Empty text="No students yet." />}
    </Section>
  )
}

function Allocation({ value, onChange, defs, allSubjects, classOpts }) {
  const [c, setC] = useState(''); const [s, setS] = useState('')
  const subs = (defs.find((x) => x.name === c)?.subjects || []).length ? defs.find((x) => x.name === c).subjects : allSubjects
  const has = (cls, subject) => value.some((a) => a.cls === cls && a.subject === subject)
  const add = (list) => { const add = list.filter((x) => !has(c, x)).map((x) => ({ cls: c, subject: x })); if (add.length) onChange([...value, ...add]) }
  return (
    <Field label="Classes & subjects allotted" hint="The teacher can enter marks ONLY for these class + subject pairs.">
      <div className="mb-2 flex flex-wrap gap-2">{value.map((a) => <span key={a.cls + a.subject} className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-brand">{a.cls} • {a.subject}<button type="button" className="text-slate-400 hover:text-red-600" onClick={() => onChange(value.filter((x) => x !== a))}>×</button></span>)}{!value.length && <span className="text-xs text-slate-400">Nothing allotted yet</span>}</div>
      <div className="flex flex-wrap gap-2">
        <select className="input !w-auto" value={c} onChange={(e) => { setC(e.target.value); setS('') }}><option value="">Class…</option>{classOpts.map((x) => <option key={x}>{x}</option>)}</select>
        <select className="input !w-auto" disabled={!c} value={s} onChange={(e) => setS(e.target.value)}><option value="">Subject…</option>{subs.map((x) => <option key={x}>{x}</option>)}</select>
        <button type="button" className="btn-soft" disabled={!c || !s} onClick={() => { add([s]); setS('') }}>Add</button>
        <button type="button" className="btn-soft" disabled={!c} onClick={() => add(subs)}>Add all subjects of class</button>
      </div>
    </Field>
  )
}

const blank = { name: '', email: '', password: '', role: 'teacher', title: '', phone: '', cnic: '', address: '', assignments: [], classTeacherOf: [], permissions: {} }

// Shared by Super Admin and Principal. Principal cannot create / edit Super Admins.
export default function UsersPage() {
  const { user } = useAuth()
  const { db, setProfile, createUser, patch } = useData(); const toast = useToast()
  const isSuper = user.role === 'super'
  const roles = ROLES.filter(([k]) => isSuper || k !== 'super')
  const [q, setQ] = useState('')
  const [modal, setModal] = useState(null) // null | 'new' | profile row
  const [f, setF] = useState(blank); const [busy, setBusy] = useState(false); const [err, setErr] = useState('')
  const classOpts = (db.classes.length ? db.classes.map((c) => c.name) : [...new Set(db.students.map((s) => s.cls).filter(Boolean))]).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
  const toggleDisable = (p) => { const to = !p.disabled; if (window.confirm(to ? `Disable ${p.name || p.email}? They will be signed out and cannot log in until you enable the account again.` : `Enable ${p.name || p.email} again?`)) { setProfile(p.id, { disabled: to }); toast(to ? 'Account disabled' : 'Account enabled') } }
  const staffOf = (p) => db.staff.find((s) => s.id === p.teacher_id)
  const rows = db.profiles.filter((p) => !q || ((p.name || '') + p.email + p.role + (p.phone || '')).toLowerCase().includes(q.toLowerCase()))

  const openNew = () => { setF({ ...blank, permissions: effectivePerms({ role: 'teacher', permissions: {} }) }); setErr(''); setModal('new') }
  const openEdit = (p) => {
    const st = staffOf(p)
    setF({ ...blank, id: p.id, email: p.email, name: p.name || '', role: p.role, title: p.title || '', phone: p.phone || '', cnic: p.cnic || '', address: p.address || '', assignments: assignmentsOf(st), classTeacherOf: p.class_teacher_of || [], permissions: effectivePerms(p), teacher_id: p.teacher_id })
    setErr(''); setModal(p)
  }
  const setRole = (role) => setF((x) => ({ ...x, role, permissions: effectivePerms({ role, permissions: {} }) }))
  const isTeacher = f.role === 'teacher'

  const submit = async () => {
    setErr('')
    if (!f.name.trim()) return setErr('Name is required.')
    setBusy(true)
    try {
      if (modal === 'new') {
        if (!f.email.trim() || f.password.length < 6) throw new Error('Email and a password of at least 6 characters are required.')
        await createUser(f); toast('User created')
      } else {
        await setProfile(f.id, { name: f.name, title: f.title || null, phone: f.phone || null, cnic: f.cnic || null, address: f.address || null, role: f.role, class_teacher_of: isTeacher ? f.classTeacherOf : [], permissions: f.permissions })
        if (isTeacher && f.teacher_id) patch('staff', f.teacher_id, { name: f.name, phone: f.phone, assignments: f.assignments, classes: [...new Set(f.assignments.map((a) => a.cls))], subject: [...new Set(f.assignments.map((a) => a.subject))].join(', ') })
        toast('Saved')
      }
      setModal(null)
    } catch (e) { setErr(e.message) } finally { setBusy(false) }
  }

  return (
    <>
      <PageHeader eyebrow="Platform Governance" title="User Management" subtitle="Add teachers, accountants, front desk and students; set what each person is allowed to do." actions={<button className="btn-primary" onClick={openNew}><UserPlus size={15} />Add User</button>} />
      <Modal wide open={!!modal} onClose={() => setModal(null)} title={modal === 'new' ? 'Add User' : 'Edit User & Permissions'} footer={<><button className="btn-soft" onClick={() => setModal(null)}>Cancel</button><button className="btn-primary" disabled={busy} onClick={submit}>{busy ? 'Saving…' : modal === 'new' ? 'Create User' : 'Save changes'}</button></>}>
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Full name" required><input className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
            <Field label="Designation"><input className="input" placeholder="e.g. Computer Science Teacher" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field>
            <Field label="Email" required><input className="input" type="email" disabled={modal !== 'new'} value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
            {modal === 'new' && <Field label="Password" required hint="Minimum 6 characters. Share it with the user."><input className="input" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></Field>}
            <Field label="Phone"><input className="input" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></Field>
            <Field label="CNIC"><input className="input" placeholder="12345-1234567-1" value={f.cnic} onChange={(e) => setF({ ...f, cnic: e.target.value })} /></Field>
            <div className="sm:col-span-2"><Field label="Address"><input className="input" value={f.address} onChange={(e) => setF({ ...f, address: e.target.value })} /></Field></div>
            <Field label="Role" required><select className="input" value={f.role} onChange={(e) => setRole(e.target.value)}>{roles.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></Field>
          </div>
          {isTeacher && (
            <div className="space-y-4 rounded-xl bg-slate-50 p-4">
              <Allocation value={f.assignments} onChange={(v) => setF({ ...f, assignments: v })} defs={db.classes} allSubjects={db.subjects.map((s) => s.name)} classOpts={classOpts} />
              <Field label="Class teacher of" hint="As class teacher they take that class's attendance. Marks only for the subjects allotted above."><ChipPick options={classOpts} value={f.classTeacherOf} onChange={(v) => setF({ ...f, classTeacherOf: v })} empty="No classes yet." /></Field>
            </div>
          )}
          {f.role === 'student' && modal && modal !== 'new' && (
            <Field label="Linked student record"><select className="input" value={modal.student_id || ''} onChange={(e) => { setProfile(modal.id, { student_id: e.target.value || null }); setModal({ ...modal, student_id: e.target.value || null }) }}><option value="">Select student…</option>{db.students.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.cls})</option>)}</select></Field>
          )}
          {isTeacher && (
            <Field label="Permissions" hint="Ticked items are allowed. Applies to classes assigned above.">
              <div className="grid gap-2 sm:grid-cols-2">{PERMS.map(([k, n]) => <label key={k} className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm"><input type="checkbox" checked={!!f.permissions[k]} onChange={(e) => setF({ ...f, permissions: { ...f.permissions, [k]: e.target.checked } })} />{n}</label>)}</div>
            </Field>
          )}
          {err && <div className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{err}</div>}
        </div>
      </Modal>
      <Section pad={false}>
        <div className="p-5"><SearchBox value={q} onChange={setQ} placeholder="Search name, email, phone or role…" className="max-w-sm" /></div>
        <TableWrap><THead cols={['Name', 'Contact', 'Designation', 'Role', 'Class teacher of', '']} /><tbody>{rows.map((p) => {
          const locked = !isSuper && p.role === 'super'
          return (
            <tr key={p.id} className="border-b border-slate-100">
              <td className="td"><div className="font-semibold">{p.name || '—'} {p.disabled && <Badge tone="red">Disabled</Badge>}</div><div className="text-xs text-slate-500">{p.email}</div></td>
              <td className="td text-xs">{p.phone || '—'}{p.cnic ? <div className="text-slate-400">{p.cnic}</div> : null}</td>
              <td className="td text-sm">{p.title || '—'}</td>
              <td className="td"><Badge tone={p.role === 'pending' ? 'amber' : 'blue'}>{ROLES.find((r) => r[0] === p.role)?.[1] || 'Pending'}</Badge></td>
              <td className="td text-xs">{(p.class_teacher_of || []).join(', ') || '—'}</td>
              <td className="td">{!locked && <div className="flex gap-2"><button className="btn-soft !py-1.5" onClick={() => openEdit(p)}><Pencil size={13} />Edit</button>{p.id !== user.uid && <button className={`btn-soft !py-1.5 ${p.disabled ? '' : '!text-red-600'}`} onClick={() => toggleDisable(p)}><Ban size={13} />{p.disabled ? 'Enable' : 'Disable'}</button>}</div>}</td>
            </tr>)
        })}</tbody></TableWrap>
        {!rows.length && <Empty text="No accounts." />}
      </Section>
      <StudentLogins />
    </>
  )
}
