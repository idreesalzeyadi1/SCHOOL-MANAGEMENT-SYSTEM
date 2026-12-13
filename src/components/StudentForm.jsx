import { useEffect, useState } from 'react'
import { Copy } from 'lucide-react'
import { Field, Modal, useToast } from './ui'
import { useData } from '../context/DataContext'
import { offsetDay, today } from '../lib/utils'
import { school } from '../config'

const blank = { makeLogin: true, name: '', gender: 'Male', dob: '', grade: '', section: '', father: '', fatherCnic: '', phone: '', address: '', admissionFee: '', monthlyFee: '', issue: true }

// Admission form: class + section, guardian, address and fee set-up. Used by the Principal.
export default function StudentForm({ open, onClose, initial, onAdmitted, title }) {
  const { db, addStudent, issueVoucher, createStudentLogin } = useData(); const toast = useToast()
  const [f, setF] = useState(blank); const [done, setDone] = useState(null); const [busy, setBusy] = useState(false)
  useEffect(() => {
    if (!open || !initial) return
    const c = String(initial.cls || ''); const i = c.lastIndexOf('-')
    setF({ ...blank, ...initial, grade: initial.grade ?? (i > 0 ? c.slice(0, i) : c), section: initial.section ?? (i > 0 ? c.slice(i + 1) : '') })
  }, [open, initial])
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const grades = [...new Set([...db.classes.map((c) => String(c.name).split('-')[0]), ...db.students.map((s) => s.grade || String(s.cls).split('-')[0])].filter(Boolean))]
  const cls = f.grade && f.section ? `${f.grade.trim()}-${f.section.trim().toUpperCase()}` : f.grade.trim()
  const total = (Number(f.admissionFee) || 0) + (Number(f.monthlyFee) || 0)
  const save = async () => {
    if (!f.name.trim() || !f.grade.trim() || !f.father.trim()) return toast('Name, class and father / guardian are required')
    const n = db.students.length; const grn = String(100001 + n)
    const id = addStudent({ grn, roll: n + 1, name: f.name.trim(), gender: f.gender, dob: f.dob, grade: f.grade.trim(), section: f.section.trim().toUpperCase(), cls, father: f.father.trim(), fatherCnic: f.fatherCnic, phone: f.phone, address: f.address, admissionFee: Number(f.admissionFee) || 0, monthlyFee: Number(f.monthlyFee) || 0 })
    if (f.issue && total > 0) issueVoucher({ studentId: id, payable: total, label: 'Admission & first month', term: school.term, due: offsetDay(10), items: [...(Number(f.admissionFee) ? [{ head: 'Admission fee', amount: Number(f.admissionFee) }] : []), ...(Number(f.monthlyFee) ? [{ head: 'Monthly tuition fee', amount: Number(f.monthlyFee) }] : [])] })
    onAdmitted?.(id)
    const stu = { id, grn, name: f.name.trim(), cls }
    let login = null
    if (f.makeLogin) {
      setBusy(true)
      try { login = await createStudentLogin(stu) } catch (e) { toast('Student admitted, but login failed: ' + e.message) } finally { setBusy(false) }
    }
    if (login) setDone({ name: stu.name, ...login }); else { toast('Student admitted'); close() }
    setF(blank)
  }
  const close = () => { setDone(null); onClose() }
  const copy = (s) => { try { navigator.clipboard.writeText(s); toast('Copied') } catch {} }
  if (done) return (
    <Modal open={open} onClose={close} title="Student admitted" footer={<button className="btn-primary" onClick={close}>Done</button>}>
      <p className="mb-3 text-sm text-slate-600"><b>{done.name}</b> has been admitted and a login was created. These details stay available to Super Admin and Principal under <b>User Management › Student logins</b>.</p>
      <div className="space-y-2 rounded-xl bg-slate-50 p-4 text-sm">
        {[['Email', done.email], ['Password', done.password]].map(([a, b]) => <div key={a} className="flex items-center justify-between gap-3"><span className="text-slate-500">{a}</span><span className="flex items-center gap-2 font-mono font-semibold">{b}<button onClick={() => copy(b)} className="rounded p-1 text-slate-400 hover:bg-white hover:text-brand"><Copy size={14} /></button></span></div>)}
      </div>
    </Modal>
  )
  return (
    <Modal wide open={open} onClose={close} title={title || 'New Student Admission'} footer={<><button className="btn-soft" onClick={close}>Cancel</button><button className="btn-primary" disabled={busy} onClick={save}>{busy ? 'Creating login…' : initial ? 'Approve & admit' : 'Admit student'}</button></>}>
      <div className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Student full name" required><input className="input" value={f.name} onChange={set('name')} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Gender"><select className="input" value={f.gender} onChange={set('gender')}><option>Male</option><option>Female</option></select></Field>
            <Field label="Date of birth"><input className="input" type="date" max={today()} value={f.dob} onChange={set('dob')} /></Field>
          </div>
          <Field label="Class" required hint="e.g. 9, 10, Nursery"><input className="input" list="grade-list" value={f.grade} onChange={set('grade')} /><datalist id="grade-list">{grades.map((g) => <option key={g} value={g} />)}</datalist></Field>
          <Field label="Section" hint="e.g. A, B — leave empty if none"><input className="input" value={f.section} onChange={set('section')} /></Field>
          <Field label="Father / guardian" required><input className="input" value={f.father} onChange={set('father')} /></Field>
          <Field label="Guardian CNIC"><input className="input" placeholder="12345-1234567-1" value={f.fatherCnic} onChange={set('fatherCnic')} /></Field>
          <Field label="Phone"><input className="input" value={f.phone} onChange={set('phone')} /></Field>
          <Field label="Address"><input className="input" value={f.address} onChange={set('address')} /></Field>
        </div>
        <label className="flex items-center gap-2 rounded-xl bg-blue-50/60 p-3 text-sm"><input type="checkbox" checked={f.makeLogin} onChange={(e) => setF({ ...f, makeLogin: e.target.checked })} />Create student login (email &amp; password are generated automatically)</label>
        <div className="rounded-xl bg-slate-50 p-4">
          <div className="label mb-3">Fee set-up ({school.currency})</div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Admission fee (one time)"><input className="input" type="number" min="0" value={f.admissionFee} onChange={set('admissionFee')} /></Field>
            <Field label="Monthly tuition fee"><input className="input" type="number" min="0" value={f.monthlyFee} onChange={set('monthlyFee')} /></Field>
          </div>
          <label className="mt-3 flex items-center gap-2 text-sm"><input type="checkbox" checked={f.issue} onChange={(e) => setF({ ...f, issue: e.target.checked })} />Issue first fee voucher now{total > 0 ? ` (${school.currency} ${total.toLocaleString('en-US')})` : ''}</label>
        </div>
      </div>
    </Modal>
  )
}
