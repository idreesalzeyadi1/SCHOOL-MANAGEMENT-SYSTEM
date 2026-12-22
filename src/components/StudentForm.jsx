import { useEffect, useState } from 'react'
import { Copy } from 'lucide-react'
import { Field, Modal, useToast } from './ui'
import { useData } from '../context/DataContext'
import { offsetDay, today } from '../lib/utils'
import { school } from '../config'
import PhotoInput from './PhotoInput'
import { gradeOf, sectionOf } from '../pages/classes'

const blank = { name: '', gender: 'Male', dob: '', grade: '', section: '', father: '', fatherCnic: '', phone: '', address: '', admissionFee: '', monthlyFee: '', photo: '', issue: true }

// Admission form: class + section, guardian, address and fee set-up. Used by the Principal.
export default function StudentForm({ open, onClose, initial, onAdmitted, title, editing }) {
  const { db, patch, addStudent, issueVoucher, createStudentLogin } = useData(); const toast = useToast()
  const [f, setF] = useState(blank); const [done, setDone] = useState(null); const [busy, setBusy] = useState(false)
  useEffect(() => {
    const src = editing || initial
    if (!open || !src) return
    const c = String(src.cls || ''); const i = c.lastIndexOf('-')
    setF({ ...blank, ...src, grade: src.grade ?? (i > 0 ? c.slice(0, i) : c), section: src.section ?? (i > 0 ? c.slice(i + 1) : ''), issue: false })
  }, [open, initial, editing])
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const defs = db.classes.map((c) => ({ grade: gradeOf(c), section: sectionOf(c) }))
  const grades = [...new Set([...defs.map((d) => d.grade), ...(f.grade ? [f.grade] : [])])]
  const letters = [...new Set([...defs.filter((d) => d.grade === f.grade).map((d) => d.section).filter(Boolean), ...(f.section && f.section !== '-' ? [f.section] : [])])]
  const hasBase = defs.some((d) => d.grade === f.grade && !d.section)
  const sections = letters.length && hasBase ? ['-', ...letters] : letters
  const secVal = f.section === '-' ? '' : f.section
  const cls = f.grade && secVal ? `${f.grade.trim()}-${secVal.trim().toUpperCase()}` : f.grade.trim()
  const total = (Number(f.admissionFee) || 0) + (Number(f.monthlyFee) || 0)
  const save = async () => {
    if (!f.name.trim() || !f.grade.trim() || !f.father.trim()) return toast('Name, class and father / guardian are required')
    if (sections.length && !f.section) return toast('Please select a section')
    if (editing) {
      patch('students', editing.id, { name: f.name.trim(), gender: f.gender, dob: f.dob, grade: f.grade.trim(), section: secVal.trim().toUpperCase(), cls, father: f.father.trim(), fatherCnic: f.fatherCnic, phone: f.phone, address: f.address, admissionFee: Number(f.admissionFee) || 0, monthlyFee: Number(f.monthlyFee) || 0, photo: f.photo || '' })
      toast('Student updated'); close(); setF(blank); return
    }
    const n = db.students.length; const grn = String(100001 + n)
    const id = addStudent({ grn, roll: n + 1, name: f.name.trim(), gender: f.gender, dob: f.dob, grade: f.grade.trim(), section: secVal.trim().toUpperCase(), cls, father: f.father.trim(), fatherCnic: f.fatherCnic, phone: f.phone, address: f.address, admissionFee: Number(f.admissionFee) || 0, monthlyFee: Number(f.monthlyFee) || 0, photo: f.photo || '' })
    if (f.issue && total > 0) issueVoucher({ studentId: id, payable: total, label: 'Admission & first month', term: school.term, due: offsetDay(10), items: [...(Number(f.admissionFee) ? [{ head: 'Admission fee', amount: Number(f.admissionFee) }] : []), ...(Number(f.monthlyFee) ? [{ head: 'Monthly tuition fee', amount: Number(f.monthlyFee) }] : [])] })
    onAdmitted?.(id)
    const stu = { id, grn, name: f.name.trim(), cls }
    toast('Student admitted' + (f.issue && total > 0 ? ' and first voucher issued' : '') + '. Create a login later from User Management when needed.'); close()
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
    <Modal wide open={open} onClose={close} title={editing ? 'Edit Student' : (title || 'New Student Admission')} footer={<><button className="btn-soft" onClick={close}>Cancel</button><button className="btn-primary" disabled={busy} onClick={save}>{busy ? 'Creating login…' : editing ? 'Save changes' : initial ? 'Approve & admit' : 'Admit student'}</button></>}>
      <div className="space-y-5">
        <Field label="Student photo"><PhotoInput value={f.photo} onChange={(v) => setF((x) => ({ ...x, photo: v }))} /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Student full name" required><input className="input" value={f.name} onChange={set('name')} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Gender"><select className="input" value={f.gender} onChange={set('gender')}><option>Male</option><option>Female</option></select></Field>
            <Field label="Date of birth"><input className="input" type="date" max={today()} value={f.dob} onChange={set('dob')} /></Field>
          </div>
          <Field label="Class" required hint={grades.length ? 'Choose from your defined classes' : 'No classes defined yet — add them in Classes & Sections first'}><select className="input" value={f.grade} onChange={(e) => setF({ ...f, grade: e.target.value, section: '' })}><option value="">Select class…</option>{grades.map((g) => <option key={g} value={g}>{g}</option>)}</select></Field>
          <Field label="Section" hint={f.grade && !sections.length ? 'This class has no sections' : ''}><select className="input" value={f.section} onChange={set('section')} disabled={!sections.length}><option value="">{sections.length ? 'Select section…' : '—'}</option>{sections.map((s) => <option key={s} value={s}>{s === '-' ? '(No section)' : s}</option>)}</select></Field>
          <Field label="Father / guardian" required><input className="input" value={f.father} onChange={set('father')} /></Field>
          <Field label="Guardian CNIC"><input className="input" placeholder="12345-1234567-1" value={f.fatherCnic} onChange={set('fatherCnic')} /></Field>
          <Field label="Phone"><input className="input" value={f.phone} onChange={set('phone')} /></Field>
          <Field label="Address"><input className="input" value={f.address} onChange={set('address')} /></Field>
        </div>
        <div className="rounded-xl bg-slate-50 p-4">
          <div className="label mb-3">Fee set-up ({school.currency})</div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Admission fee (one time)"><input className="input" type="number" min="0" value={f.admissionFee} onChange={set('admissionFee')} /></Field>
            <Field label="Monthly tuition fee"><input className="input" type="number" min="0" value={f.monthlyFee} onChange={set('monthlyFee')} /></Field>
          </div>
          {!editing && <label className="mt-3 flex items-center gap-2 text-sm"><input type="checkbox" checked={f.issue} onChange={(e) => setF({ ...f, issue: e.target.checked })} />Issue first fee voucher now{total > 0 ? ` (${school.currency} ${total.toLocaleString('en-US')})` : ''}</label>}
        </div>
      </div>
    </Modal>
  )
}
