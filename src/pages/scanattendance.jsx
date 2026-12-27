import { useEffect, useMemo, useRef, useState } from 'react'
import { CheckCircle2, Lock, Save, ScanLine, UserX, X } from 'lucide-react'
import { useData } from '../context/DataContext'
import { useAuth } from '../context/AuthContext'
import { Avatar, Badge, Empty, PageHeader, Section, useToast } from '../components/ui'
import QrScanner, { beep } from '../components/QrScanner'
import { school } from '../config'
import { today } from '../lib/utils'

const hm = () => { const d = new Date(); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0') }
const t12 = (t) => { const [h, m] = t.split(':').map(Number); return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}` }

// The GRN printed in the ID-card QR ("School|GRN 100001|Name|Class") — also accepts a plain GRN typed by hand.
const grnOf = (t) => { const m = String(t).match(/GRN\s*[:#-]?\s*([A-Za-z0-9-]+)/i); return (m ? m[1] : String(t)).trim() }

// Teacher / Admin: scan student ID-card QR codes with the phone camera to mark them present for today.
export default function ScanAttendance({ admin }) {
  const { db, saveAttendance } = useData(); const { user } = useAuth(); const toast = useToast()
  const classes = useMemo(() => (admin ? [...new Set([...db.students.map((s) => s.cls), ...db.classes.map((c) => c.name)].filter(Boolean))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true })) : (user?.classTeacherOf || [])), [admin, db.students, db.classes, user])
  const [cls, setCls] = useState(''); const c = cls || classes[0] || ''
  const key = `${today()}|${c}`; const saved = db.attendance[key]; const locked = !!saved?.locked
  const roster = useMemo(() => db.students.filter((s) => s.cls === c).sort((a, b) => a.roll - b.roll), [db.students, c])
  const [present, setPresent] = useState({}); const [flash, setFlash] = useState(null); const [manual, setManual] = useState(''); const [rest, setRest] = useState(true); const [lock, setLock] = useState(false); const [on, setOn] = useState(true)
  const seeded = useRef('')
  useEffect(() => { if (seeded.current === key) return; seeded.current = key; setPresent(Object.fromEntries(Object.entries(saved?.recs || {}).filter(([, r]) => r.status === 'P').map(([id]) => [id, true]))); setFlash(null) }, [key, saved])

  const from = school.attFrom || '04:00'; const until = school.attUntil || '14:00'
  const closed = () => { const n = hm(); return n < from || n > until }
  const handle = (text) => {
    if (locked && !admin) return
    if (closed()) { beep(false); setFlash({ bad: true, msg: `Scan time is over — attendance scanning is only allowed between ${t12(from)} and ${t12(until)}` }); return }
    const grn = grnOf(text); const s = db.students.find((x) => String(x.grn) === grn)
    if (!s) { beep(false); setFlash({ bad: true, msg: `No student found for “${grn}” in your classes` }); return }
    if (s.cls !== c) { beep(false); setFlash({ bad: true, s, msg: `${s.name} is in Class ${s.cls}, not Class ${c}` }); return }
    if (present[s.id]) { setFlash({ s, dup: true, msg: 'Already marked present' }); return }
    beep(true); setPresent((p) => ({ ...p, [s.id]: true })); setFlash({ s, msg: 'Marked present' })
  }
  const add = () => { const v = manual.trim(); if (!v) return; const byRoll = roster.find((s) => String(s.roll) === v); handle(byRoll ? `GRN ${byRoll.grn}` : v); setManual('') }
  const undo = (id) => setPresent((p) => { const n = { ...p }; delete n[id]; return n })
  const n = roster.filter((s) => present[s.id]).length
  const save = () => {
    const recs = { ...(saved?.recs || {}) }
    roster.forEach((s) => { if (present[s.id]) recs[s.id] = { status: 'P', remark: recs[s.id]?.remark || '' }; else if (rest) { const old = recs[s.id]; recs[s.id] = old && old.status !== 'P' ? old : { status: 'A', remark: '' } } })
    saveAttendance(key, recs, lock); toast(`Attendance saved — ${n} present${rest ? `, ${roster.length - n} absent` : ''}`)
  }
  if (!classes.length) return <><PageHeader serif={false} title="Scan Attendance" /><Section><Empty text={admin ? 'No classes or students yet.' : 'You are not the class teacher of any class.'} /></Section></>
  return (
    <>
      <PageHeader serif={false} eyebrow="Attendance" title="Scan Attendance" subtitle="Point the camera at each student's ID card QR. Students you scan are marked present; the rest can be marked absent when you save." />
      <div className="mb-4 flex flex-wrap items-center gap-3"><select className="input !w-auto" value={c} onChange={(e) => { setCls(e.target.value) }}>{classes.map((x) => <option key={x} value={x}>Class {x}</option>)}</select>
        <Badge tone="slate">Scan time {t12(from)} – {t12(until)}</Badge><Badge tone={n === roster.length && n ? 'green' : 'blue'} className="!py-2 !text-sm">{n} / {roster.length} present</Badge>{locked && <Badge tone="red"><Lock size={12} className="mr-1 inline" />Register locked{admin ? '' : ' — ask the principal to unlock'}</Badge>}</div>
      <div className="grid gap-5 lg:grid-cols-[minmax(0,420px)_1fr]">
        <div>
          {on ? <QrScanner onScan={handle} paused={locked && !admin} /> : <button className="btn-soft flex aspect-square w-full items-center justify-center" onClick={() => setOn(true)}><ScanLine size={22} />Start camera</button>}
          <div className={`mt-3 min-h-[76px] rounded-xl p-3 ${flash ? (flash.bad ? 'bg-red-50 text-red-700' : flash.dup ? 'bg-amber-50 text-amber-800' : 'bg-emerald-50 text-emerald-800') : 'bg-slate-50 text-slate-400'}`}>
            {flash ? <div className="flex items-center gap-3">{flash.s ? <Avatar name={flash.s.name} photo={flash.s.photo} size={48} /> : <UserX size={30} />}<div className="min-w-0"><div className="truncate font-bold">{flash.s?.name || 'Not found'}</div><div className="text-sm">{flash.s ? `Roll #${flash.s.roll} • ` : ''}{flash.msg}</div></div></div> : <div className="text-sm">Waiting for a card…</div>}</div>
          <div className="mt-3 flex gap-2"><input className="input" placeholder="Type GRN or roll number" value={manual} onChange={(e) => setManual(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()} /><button className="btn-soft" onClick={add}>Add</button></div>
        </div>
        <Section pad={false} title={`Class ${c} — ${today()}`}>
          <div className="grid max-h-[60vh] gap-px overflow-y-auto bg-slate-100 sm:grid-cols-2">{roster.map((s) => <div key={s.id} className={`flex items-center gap-3 bg-white p-3 ${present[s.id] ? '' : 'opacity-60'}`}><Avatar name={s.name} photo={s.photo} size={34} /><div className="min-w-0 flex-1"><div className="truncate text-sm font-semibold">{s.name}</div><div className="text-xs text-slate-500">Roll #{s.roll}</div></div>
            {present[s.id] ? <button title="Undo" onClick={() => !locked && undo(s.id)} className="flex items-center gap-1 text-xs font-bold text-emerald-600"><CheckCircle2 size={16} />Present<X size={12} className="text-slate-400" /></button> : <span className="text-xs text-slate-400">Not scanned</span>}</div>)}{!roster.length && <div className="col-span-2 bg-white"><Empty text="No students in this class." /></div>}</div>
          <div className="flex flex-wrap items-center gap-4 border-t border-slate-100 px-5 py-3 text-sm">
            <label className="flex items-center gap-2 font-semibold"><input type="checkbox" checked={rest} onChange={(e) => setRest(e.target.checked)} />Mark everyone not scanned as Absent</label>
            <label className="flex items-center gap-2 font-semibold"><input type="checkbox" checked={lock} onChange={(e) => setLock(e.target.checked)} />Lock the register</label>
            <button className="btn-primary ml-auto" disabled={(locked && !admin) || !roster.length} onClick={save}><Save size={15} />Save attendance</button></div>
        </Section>
      </div>
    </>
  )
}
