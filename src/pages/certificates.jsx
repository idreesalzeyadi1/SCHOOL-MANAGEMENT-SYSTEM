import { useEffect, useMemo, useRef, useState } from 'react'
import { Printer } from 'lucide-react'
import { useData } from '../context/DataContext'
import { PageHeader, useToast } from '../components/ui'
import { CERT_TYPES, certType, pron } from '../lib/certificates'
import { certificateDoc, printCertificates } from '../lib/print'
import { fmtDate } from '../lib/utils'

const today = () => new Date().toISOString().slice(0, 10)
const natural = (a, b) => String(a).localeCompare(String(b), undefined, { numeric: true })

function Preview({ html, land }) {
  const box = useRef(null); const [w, setW] = useState(600)
  useEffect(() => { const el = box.current; if (!el) return; const ro = new ResizeObserver(() => setW(el.clientWidth)); ro.observe(el); setW(el.clientWidth); return () => ro.disconnect() }, [])
  const PW = land ? 1123 : 794, PH = land ? 794 : 1123, k = Math.min(1, w / PW)
  return <div ref={box} className="w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100" style={{ height: PH * k }}>
    <iframe title="Certificate preview" srcDoc={html} style={{ width: PW, height: PH, border: 0, transform: `scale(${k})`, transformOrigin: 'top left', background: '#fff', pointerEvents: 'none' }} /></div>
}

// Principal / Super Admin: pick a certificate type + recipient, fill the details, preview and print.
export default function Certificates() {
  const { db } = useData(); const toast = useToast()
  const [typeId, setTypeId] = useState('achievement'); const t = certType(typeId)
  const [mode, setMode] = useState('pick')                 // pick | class | manual
  const [cls, setCls] = useState(''); const [rid, setRid] = useState('')
  const [man, setMan] = useState({ name: '', father: '', cls: '', grn: '', dob: '', role: '', gender: 'Male' })
  const [gender, setGender] = useState('')
  const [x, setX] = useState({}); const [date, setDate] = useState(today()); const [serial, setSerial] = useState(() => 'CERT-' + new Date().getFullYear() + '-' + String(Math.floor(Math.random() * 900) + 100))
  const [sig1, setSig1] = useState(''); const [sig2, setSig2] = useState('Principal'); const [ov, setOv] = useState({})
  const isStaff = t.group === 'Staff'
  const classes = useMemo(() => [...new Set(db.students.map((s) => s.cls).filter(Boolean))].sort(natural), [db.students])
  const people = useMemo(() => (isStaff ? db.staff.map((s) => ({ id: s.id, label: `${s.name}${s.role ? ' • ' + s.role : ''}`, rec: { name: s.name, role: s.role, subject: s.subject, joined: s.joined, gender: s.gender } })) : db.students.slice().sort((a, b) => a.cls.localeCompare(b.cls, undefined, { numeric: true }) || (a.roll || 0) - (b.roll || 0)).map((s) => ({ id: s.id, label: `${s.name} • ${s.cls} • GRN ${s.grn}`, rec: { name: s.name, father: s.father, cls: s.cls, grn: s.grn, dob: s.dob, gender: s.gender } }))), [db.students, db.staff, isStaff])
  const pickType = (id) => { setTypeId(id); setX({}); setOv({}); setRid(''); if (certType(id).group !== certType(typeId).group) setMode('pick'); setSig1(''); setSig2('Principal') }
  const setF = (k, v) => { setX((o) => ({ ...o, [k]: v })); setOv({}) }
  const val = (f) => x[f.k] ?? f.def ?? ''
  const xs = Object.fromEntries(t.fields.map((f) => [f.k, val(f)]))

  const recs = mode === 'class' ? db.students.filter((s) => s.cls === cls).sort((a, b) => (a.roll || 0) - (b.roll || 0)).map((s) => ({ name: s.name, father: s.father, cls: s.cls, grn: s.grn, dob: s.dob, gender: s.gender })) : mode === 'manual' ? [man] : [people.find((p) => p.id === rid)?.rec || { name: '' }]
  const build = (r) => {
    const c = { ...r, gender: gender || r.gender || 'Male' }; c.p = pron(c.gender)
    return { design: t.id, badge: t.badge?.(c, xs), style: t.style, title: t.title, sub: t.sub, ribbon: t.ribbon, name: c.name, heading: ov.heading ?? t.heading?.(c, xs), body: ov.body ?? t.body(c, xs), details: t.details?.(c, xs), leaveDate: t.leaveDate?.(c, xs), serial, date: fmtDate(date), sig1: sig1 || undefined, sig2: sig2 || undefined }
  }
  const first = build(recs[0] || { name: '' })
  const html = useMemo(() => certificateDoc([first]), [JSON.stringify(first)])   // eslint-disable-line
  const run = () => {
    if (mode === 'class' && !recs.length) return toast('No students in this class')
    if (mode === 'pick' && !rid) return toast(isStaff ? 'Select a staff member' : 'Select a student')
    if (mode === 'manual' && !man.name.trim()) return toast('Enter the name')
    const list = recs.map((r, i) => { const c = build(r); if (recs.length > 1) c.serial = `${serial}-${i + 1}`; if (recs.length > 1 && (ov.body || ov.heading)) { /* keep edited text as typed */ } return c })
    if (!printCertificates(list)) toast('Allow pop-ups to print')
  }
  const groups = ['Student', 'Staff']
  return (
    <>
      <PageHeader serif={false} eyebrow="Assessment" title="Certificates" subtitle="Achievement, merit, sports, SLC, bonafide, character, experience, training and more — choose a type, fill the details and print."
        actions={<button className="btn-primary" onClick={run}><Printer size={15} />{mode === 'class' ? `Print for class (${recs.length})` : 'Print certificate'}</button>} />
      <div className="mb-5 space-y-3">{groups.map((g) => <div key={g}><div className="label mb-2">{g} certificates</div><div className="flex flex-wrap gap-2">{CERT_TYPES.filter((c) => c.group === g).map((c) => <button key={c.id} onClick={() => pickType(c.id)} className={`rounded-full border px-4 py-1.5 text-sm font-semibold ${typeId === c.id ? 'border-brand bg-brand text-white' : 'border-slate-200 bg-white text-slate-600 hover:border-brand'}`}>{c.label}</button>)}</div></div>)}</div>
      <div className="grid gap-5 xl:grid-cols-[420px_1fr]">
        <div className="card space-y-4 p-4">
          <div><div className="label mb-1.5">{isStaff ? 'Staff member' : 'Student'}</div>
            <div className="mb-2 flex gap-2 text-xs font-semibold">{[['pick', isStaff ? 'Select staff' : 'Select student'], ...(isStaff ? [] : [['class', 'Whole class']]), ['manual', 'Type manually']].map(([m, l]) => <button key={m} onClick={() => setMode(m)} className={`rounded-lg px-3 py-1.5 ${mode === m ? 'bg-brand/10 text-brand' : 'bg-slate-100 text-slate-500'}`}>{l}</button>)}</div>
            {mode === 'pick' && <select className="input" value={rid} onChange={(e) => { setRid(e.target.value); setGender('') }}><option value="">Select…</option>{people.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}</select>}
            {mode === 'class' && <select className="input" value={cls} onChange={(e) => setCls(e.target.value)}><option value="">Select class…</option>{classes.map((c) => <option key={c}>{c}</option>)}</select>}
            {mode === 'manual' && <div className="grid gap-2 sm:grid-cols-2"><input className="input" placeholder="Full name" value={man.name} onChange={(e) => setMan({ ...man, name: e.target.value })} />
              {!isStaff && <input className="input" placeholder="Father name" value={man.father} onChange={(e) => setMan({ ...man, father: e.target.value })} />}
              {!isStaff && <input className="input" placeholder="Class" value={man.cls} onChange={(e) => setMan({ ...man, cls: e.target.value })} />}
              {!isStaff && <input className="input" placeholder="GRN" value={man.grn} onChange={(e) => setMan({ ...man, grn: e.target.value })} />}
              {!isStaff && <input className="input" type="date" title="Date of birth" value={man.dob} onChange={(e) => setMan({ ...man, dob: e.target.value })} />}
              {isStaff && <input className="input" placeholder="Designation" value={man.role} onChange={(e) => setMan({ ...man, role: e.target.value })} />}</div>}
          </div>
          <label className="block"><span className="label mb-1.5 block">Gender (for he / she in the text)</span><select className="input" value={gender || recs[0]?.gender || 'Male'} onChange={(e) => setGender(e.target.value)}><option>Male</option><option>Female</option></select></label>
          {t.fields.map((f) => <label key={f.k} className="block"><span className="label mb-1.5 block">{f.label}</span>
            {f.type === 'select' ? <select className="input" value={val(f)} onChange={(e) => setF(f.k, e.target.value)}>{f.opts.map((o) => <option key={o}>{o}</option>)}</select> : <input className="input" type={f.type || 'text'} placeholder={f.ph} value={x[f.k] ?? ''} onChange={(e) => setF(f.k, e.target.value)} />}</label>)}
          <div className="grid grid-cols-2 gap-3"><label className="block"><span className="label mb-1.5 block">Date</span><input className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} /></label>
            <label className="block"><span className="label mb-1.5 block">Certificate no.</span><input className="input" value={serial} onChange={(e) => setSerial(e.target.value)} /></label>
            <label className="block"><span className="label mb-1.5 block">Left signature</span><input className="input" placeholder={t.style === 'award' ? 'Class Teacher' : 'Prepared by'} value={sig1} onChange={(e) => setSig1(e.target.value)} /></label>
            <label className="block"><span className="label mb-1.5 block">Right signature</span><input className="input" value={sig2} onChange={(e) => setSig2(e.target.value)} /></label></div>
          {t.style === 'award' && <label className="block"><span className="label mb-1.5 block">Heading line</span><input className="input" value={first.heading || ''} onChange={(e) => setOv({ ...ov, heading: e.target.value, body: ov.body })} /></label>}
          <label className="block"><span className="label mb-1.5 block">Certificate text (editable)</span><textarea className="input min-h-[130px]" value={first.body} onChange={(e) => setOv({ ...ov, body: e.target.value })} /></label>
          {(ov.body || ov.heading) && <button className="text-xs font-semibold text-brand" onClick={() => setOv({})}>Reset text to template</button>}
          {mode === 'class' && <div className="rounded-lg bg-amber-50 p-2 text-xs text-amber-800">One certificate per student ({recs.length}). Each uses their own name{t.style === 'award' ? '' : ', father name and details'}; the text above is the template shown for the first student.</div>}
        </div>
        <div><Preview html={html} land={t.style === 'award'} />
          <p className="mt-2 text-xs text-slate-500">Preview is scaled. Print uses A4 {t.style === 'award' ? 'landscape' : 'portrait'}; in the print dialog set margins to “None” and tick “Background graphics”.</p></div>
      </div>
    </>
  )
}
