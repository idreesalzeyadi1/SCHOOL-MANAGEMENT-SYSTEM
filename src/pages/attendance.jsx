import ShareAttendance from '../components/ShareAttendance'
import { useMemo, useState } from 'react'
import { CheckCircle2, Lock, TrendingUp, UserX, CalendarX2 } from 'lucide-react'
import { useData } from '../context/DataContext'
import { Avatar, Badge, Empty, Field, PageHeader, Pager, Section, TableWrap, THead, useToast } from '../components/ui'
import { cn, fmtDate, today } from '../lib/utils'

const ST = { P: 'Present', A: 'Absent', L: 'Leave' }
export function AttendanceSheet({ classes, admin }) {
  const { db, saveAttendance } = useData(); const toast = useToast()
  const [cls, setCls] = useState(''); const [date, setDate] = useState(today()); const [page, setPage] = useState(1)
  const c = cls || classes[0] || ''
  const roster = useMemo(() => db.students.filter((s) => s.cls === c).sort((a, b) => a.roll - b.roll), [db.students, c])
  const key = `${date}|${c}`
  const saved = db.attendance[key]
  const [local, setLocal] = useState({})
  const recs = useMemo(() => { const base = {}; roster.forEach((s) => (base[s.id] = { status: 'P', remark: '' })); return { ...base, ...(saved?.recs || {}), ...(local[key] || {}) } }, [roster, saved, local, key])
  const locked = saved?.locked
  const upd = (id, p) => !locked && setLocal((l) => ({ ...l, [key]: { ...(l[key] || {}), [id]: { ...recs[id], ...p } } }))
  const cnt = (s) => roster.filter((r) => recs[r.id]?.status === s).length
  const rate = roster.length ? ((cnt('P') + cnt('L')) / roster.length) * 100 : 0
  const per = 10, pages = Math.max(1, Math.ceil(roster.length / per))
  const unlock = () => { saveAttendance(key, Object.fromEntries(Object.entries(saved.recs)), false); toast('Register unlocked — you can edit it now') }
  const save = (lock) => { const only = Object.fromEntries(roster.map((s) => [s.id, recs[s.id]])); saveAttendance(key, only, lock); setLocal((l) => ({ ...l, [key]: undefined })); toast(lock ? 'Attendance locked and sent to Admin' : 'Draft saved') }
  if (!classes.length) return <><PageHeader serif={false} title="Mark Student Attendance" /><Section><Empty text="No classes or students yet." /></Section></>
  return (
    <>
      <PageHeader serif={false} eyebrow={admin ? 'Administration › Take / Modify Attendance' : 'Teacher Portal › Attendance Roster'} title="Mark Student Attendance" subtitle="Select your class and verify roll call status for official academic logs."
        actions={<><button className="btn-soft" disabled={locked} onClick={() => roster.forEach((s) => upd(s.id, { status: 'P' }))}><CheckCircle2 size={15} />Mark All Present</button><button className="btn-primary" disabled={locked} onClick={() => save(false)}>Save Attendance</button></>} />
      <div className="card mb-4 grid gap-4 p-5 md:grid-cols-3">
        <Field label="Class"><select className="input" value={c} onChange={(e) => { setCls(e.target.value); setPage(1) }}>{classes.map((x) => <option key={x} value={x}>Class {x}</option>)}</select></Field>
        <Field label="Session date"><input className="input" type="date" value={date} max={today()} onChange={(e) => setDate(e.target.value)} /></Field>
        <div className="flex items-end"><div className="w-full rounded-lg bg-blue-50 px-4 py-2 text-sm">Class roster <b className="ml-2 text-base">{roster.length} pupils</b></div></div>
      </div>
      <div className="mb-4 grid gap-4 md:grid-cols-4">{[['Present', cnt('P'), 'text-emerald-700', CheckCircle2], ['Absentees', cnt('A'), 'text-red-600', UserX], ['Excused Leaves', cnt('L'), 'text-slate-900', CalendarX2], ['Attendance Rate', rate.toFixed(1) + '%', 'text-brand', TrendingUp]].map(([a, b, col, Ic]) => <div key={a} className="card flex items-center justify-between p-5"><div><div className="label">{a}</div><div className={cn('mt-1 text-3xl font-bold', col)}>{b}</div></div><span className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-soft text-brand"><Ic size={18} /></span></div>)}</div>
      <Section pad={false}>
        <div className="flex items-center justify-between rounded-t-xl bg-blue-50/70 px-5 py-3 font-semibold"><span>Registered Students ({roster.length})</span><Badge>Sorted by Roll No.</Badge></div>
        {roster.length ? <TableWrap><THead cols={['Roll No.', 'Student', 'Guardian Contact', 'Attendance Status', 'Remarks']} /><tbody>{roster.slice((page - 1) * per, page * per).map((s) => { const r = recs[s.id]; return (
          <tr key={s.id} className={cn('border-b border-slate-100', r.status === 'A' && 'bg-red-50/50')}><td className={cn('td font-bold', r.status === 'A' && 'text-red-600')}>#{s.roll}</td><td className="td"><div className="flex items-center gap-3"><Avatar name={s.name} photo={s.photo} size={36} tone={r.status === 'A' ? 'red' : 'blue'} /><div><div className="font-semibold">{s.name}</div><div className="text-xs text-slate-500">{s.gender} • Class {s.cls}</div></div></div></td><td className="td"><div className="font-mono text-xs">{s.phone}</div><div className="text-xs text-slate-500">{s.father}</div></td>
          <td className="td"><div className="inline-flex rounded-lg bg-blue-50 p-1">{['P', 'A', 'L'].map((k) => <button key={k} disabled={locked} onClick={() => upd(s.id, { status: k })} className={cn('rounded-md px-3 py-1 text-xs font-semibold transition', r.status === k ? (k === 'P' ? 'bg-emerald-700 text-white' : k === 'A' ? 'bg-red-600 text-white' : 'bg-slate-600 text-white') : 'text-slate-500 hover:text-slate-800')}>{ST[k]}</button>)}</div></td>
          <td className="td"><input disabled={locked} className="input !py-1.5" placeholder="Add remark…" value={r.remark} onChange={(e) => upd(s.id, { remark: e.target.value })} /></td></tr>) })}</tbody></TableWrap> : <Empty text="No students enrolled in this class yet." />}
        <Pager page={page} pages={pages} setPage={setPage} label={`${roster.length} pupils in Class ${c}`} />
      </Section>
      <div className="card mt-4 flex flex-wrap items-center gap-4 p-4"><Badge tone="blue" className="!py-2 !text-sm">Summary: {cnt('P')} Present • {cnt('A')} Absent • {cnt('L')} Leave</Badge><span className="flex-1 text-xs text-slate-500">{locked ? (admin ? '🔒 Locked. Use “Unlock to edit” to modify it.' : '🔒 This register is locked.') : 'Once locked, the register is sent to Admin and cannot be edited.'}</span>{locked && admin && <button className="btn-primary" onClick={unlock}>Unlock to edit</button>}<button className="btn-soft" disabled={locked} onClick={() => save(false)}>Save as Draft</button><button className="btn-primary" disabled={locked || !roster.length} onClick={() => save(true)}><Lock size={15} />Save & Lock Attendance</button></div>
    </>
  )
}

function Registers() {
  const { db } = useData()
  const keys = Object.entries(db.attendance)
  return <><PageHeader serif={false} eyebrow="Learning" title="Attendance" subtitle="Registers submitted by teachers." />
    <Section title="Registers from teachers" pad={false}><TableWrap><THead cols={['Date', 'Class', 'Present', 'Absent', 'Leave', 'State']} /><tbody>{keys.map(([k, v]) => { const [d, c] = k.split('|'); const r = Object.values(v.recs); const n = (s) => r.filter((x) => x.status === s).length; return <tr key={k} className="border-b border-slate-100"><td className="td">{fmtDate(d)}</td><td className="td">Class {c}</td><td className="td text-emerald-700">{n('P')}</td><td className="td text-red-600">{n('A')}</td><td className="td">{n('L')}</td><td className="td"><Badge tone={v.locked ? 'green' : 'amber'}>{v.locked ? 'Locked' : 'Draft'}</Badge></td></tr> })}</tbody></TableWrap>{!keys.length && <div className="p-8 text-center text-sm text-slate-400">No registers submitted yet. Teachers' saved registers appear here.</div>}</Section></>
}

// Principal / Super Admin: take or modify attendance for ANY class (and unlock locked registers), plus an overview of all registers.
export default function AdminAttendance() {
  const { db } = useData()
  const classes = [...new Set([...db.students.map((s) => s.cls), ...db.classes.map((c) => c.name)].filter(Boolean))].sort()
  return <><AttendanceSheet classes={classes} admin /><div className="mt-8"><ShareAttendance /></div><div className="mt-8"><Registers /></div></>
}
