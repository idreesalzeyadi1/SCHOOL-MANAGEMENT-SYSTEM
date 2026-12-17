import { useMemo, useState } from 'react'
import { Lock, Plus, ShieldCheck } from 'lucide-react'
import { useData } from '../context/DataContext'
import { Badge, Empty, Field, PageHeader, Section, TableWrap, THead, useToast } from '../components/ui'
import { attendanceStats, cn, gradeOf, gradeTone } from '../lib/utils'
import { school } from '../config'
import { gradeOf as clsGrade, sectionOf as clsSection } from './classes'

const clean = (s) => String(s).replace(/\|/g, '-').trim()
export const examLabel = (id) => (id === 'mid' ? school.exam : id)

// Exam names: the default exam, any exam that already has marks, and ones added in this browser.
export function useExams() {
  const { db } = useData()
  const [extra, setExtra] = useState(() => { try { return JSON.parse(localStorage.getItem('exam-names') || '[]') } catch { return [] } })
  const scheduled = db.exams.map((e) => clean(e.subject || e.title || e.name || '')).filter(Boolean)
  const ids = [...new Set(['mid', ...scheduled, ...db.markRows.map((m) => m.exam).filter(Boolean), ...extra])]
  const addExam = () => {
    const n = clean(window.prompt('New exam name (e.g. Final Term, Monthly Test 1)') || '')
    if (!n) return null
    const next = [...new Set([...extra, n])]; setExtra(next)
    try { localStorage.setItem('exam-names', JSON.stringify(next)) } catch {}
    return n
  }
  return { ids, addExam }
}

// One mark sheet: every student of the class, obtained marks, and the total marks chosen once at the top.
export function MarksSheet({ cls, subject, exam, admin }) {
  const { db, saveMarks } = useData(); const toast = useToast()
  const key = `${exam}|${cls}|${subject}`
  const saved = db.marks[key]; const locked = !!saved?.submitted && !admin
  const roster = db.students.filter((s) => s.cls === cls).sort((a, b) => a.roll - b.roll)
  const [local, setLocal] = useState({}); const [tot, setTot] = useState({})
  const total = tot[key] ?? saved?.total ?? 100
  const T = Number(total) || 0
  const vals = { ...(saved?.vals || {}), ...(local[key] || {}) }
  const entered = roster.filter((s) => vals[s.id] !== undefined && vals[s.id] !== '')
  const nums = entered.map((s) => Number(vals[s.id]))
  const avg = nums.length && T ? (nums.reduce((a, b) => a + b, 0) / nums.length / T) * 100 : 0
  const setVal = (id, v) => { if (locked) return; if (v !== '' && (Number(v) < 0 || Number(v) > T)) return toast(`Marks must be between 0 and ${T}`); setLocal((l) => ({ ...l, [key]: { ...(l[key] || {}), [id]: v } })) }
  const submit = (final) => {
    if (!(T > 0)) return toast('Enter total marks first')
    if (nums.some((n) => n > T)) return toast('Some marks are higher than the total')
    if (final && entered.length < roster.length) return toast(`Enter marks for all ${roster.length} students before final submission`)
    saveMarks(key, vals, final, T); setLocal((l) => ({ ...l, [key]: undefined })); toast(final ? 'Marks submitted and locked' : 'Draft saved')
  }
  return (
    <Section pad={false}>
      <div className="flex flex-wrap items-center gap-4 bg-blue-50/70 px-5 py-3">
        <div><div className="label">{examLabel(exam)} • Class {cls}</div><div className="text-lg font-bold">{subject}</div></div>
        <label className="ml-auto flex items-center gap-2 text-sm font-semibold">Total marks
          <input type="number" min="1" disabled={locked} value={total} onChange={(e) => setTot((t) => ({ ...t, [key]: e.target.value }))} className="input !w-24 text-center font-bold" /></label>
        <Badge tone="blue">{entered.length} of {roster.length} entered</Badge>
        <Badge tone={saved?.submitted ? 'green' : 'amber'}>{saved?.submitted ? 'Submitted' : saved ? 'Draft' : 'Not started'}</Badge>
      </div>
      {roster.length ? <TableWrap><THead cols={['Roll', 'Student', 'Attendance', 'Obtained', 'Total', '%', 'Grade']} /><tbody>{roster.map((s) => {
        const v = vals[s.id]; const has = v !== undefined && v !== ''; const pct = has && T ? (Number(v) / T) * 100 : null; const g = pct == null ? null : gradeOf(pct); const st = attendanceStats(db, s.id)
        return (
          <tr key={s.id} className="border-b border-slate-100">
            <td className="td font-bold text-brand">#{s.roll}</td>
            <td className="td"><div className="font-semibold">{s.name}</div><div className="text-xs text-slate-500">GRN-{s.grn}</div></td>
            <td className="td">{st.pct == null ? '—' : Math.round(st.pct) + '%'}</td>
            <td className="td"><input type="number" min="0" max={T} disabled={locked} value={has ? v : ''} onChange={(e) => setVal(s.id, e.target.value)} className={cn('input !w-24 text-center font-bold', locked && 'bg-slate-100')} /></td>
            <td className="td text-slate-500">{T}</td>
            <td className="td">{pct == null ? '—' : pct.toFixed(1) + '%'}</td>
            <td className="td">{g ? <Badge tone={gradeTone(g)}>{g}</Badge> : '—'}</td>
          </tr>)
      })}</tbody></TableWrap> : <Empty text={`No students in class ${cls} yet.`} />}
      <div className="grid gap-4 border-t border-slate-100 bg-blue-50/70 px-5 py-4 text-sm sm:grid-cols-4">{[['Progress', `${entered.length}/${roster.length}`], ['Class average', avg.toFixed(1) + '%'], ['Highest', nums.length ? `${Math.max(...nums)} / ${T}` : '—'], ['Lowest', nums.length ? `${Math.min(...nums)} / ${T}` : '—']].map(([a, b]) => <div key={a}><div className="label">{a}</div><b className="text-lg">{b}</b></div>)}</div>
      <div className="flex flex-wrap items-center gap-3 border-t border-slate-100 p-4">
        {locked ? <span className="flex items-center gap-2 text-sm text-red-700"><Lock size={16} />This sheet is submitted and locked. Ask the administrator to change it.</span>
          : <span className="flex items-center gap-2 text-sm text-slate-500"><ShieldCheck size={16} />{admin ? 'Administrators can edit submitted marks.' : 'Final submission locks the sheet.'}</span>}
        <div className="ml-auto flex gap-2"><button className="btn-soft" disabled={locked} onClick={() => submit(false)}>Save draft</button><button className="btn-primary" disabled={locked} onClick={() => submit(true)}>{admin ? 'Save & submit' : 'Submit & lock'}</button></div>
      </div>
    </Section>
  )
}

// Principal / Super Admin: pick class → section → subject → exam, then manage the marks.
export default function AdminMarks() {
  const { db } = useData(); const { ids, addExam } = useExams()
  const defs = useMemo(() => (db.classes.length ? db.classes.map((c) => ({ name: c.name, grade: clsGrade(c), section: clsSection(c), subjects: c.subjects || [] })) : [...new Set(db.students.map((s) => s.cls).filter(Boolean))].map((n) => ({ name: n, grade: n, section: '', subjects: [] }))).sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true })), [db.classes, db.students])
  const grades = [...new Set(defs.map((d) => d.grade))]
  const [f, setF] = useState({ grade: '', section: '', subject: '', exam: 'mid' }); const [active, setActive] = useState(null)
  const secRecs = defs.filter((d) => d.grade === f.grade)
  const letters = secRecs.filter((d) => d.section).map((d) => d.section)
  const needChoice = letters.length > 0                       // grade has sections → pick one ('-' = students with no section)
  const secOptions = secRecs.some((d) => !d.section) ? ['-', ...letters] : letters
  const rec = needChoice ? secRecs.find((d) => d.section === (f.section === '-' ? '' : f.section)) : secRecs.find((d) => !d.section)
  const subjectOpts = rec ? (rec.subjects.length ? rec.subjects : db.subjects.map((s) => s.name)) : []
  const ready = !!(rec && f.subject.trim() && f.exam)
  const set = (k, v) => setF((x) => ({ ...x, [k]: v, ...(k === 'grade' ? { section: '', subject: '' } : k === 'section' ? { subject: '' } : {}) }))
  const sheets = Object.entries(db.marks).map(([k, v]) => { const [e, c, s] = k.split('|'); const n = Object.values(v.vals).filter((x) => x !== '').map(Number); return { k, e, c, s, n: n.length, avg: n.length ? (n.reduce((a, b) => a + b, 0) / n.length / (v.total || 100)) * 100 : null, total: v.total || 100, submitted: v.submitted } })
  const open = (cls, subject, exam) => { setActive({ cls, subject, exam }); setTimeout(() => document.getElementById('marks-sheet')?.scrollIntoView({ behavior: 'smooth' }), 50) }
  return (
    <>
      <PageHeader serif={false} eyebrow="Assessment" title="Marks Management" subtitle="Choose the class, section, subject and exam, then manage the marks of every student." />
      <div className="card mb-5 p-4">
        <div className="flex flex-wrap items-end gap-3">
          <label className="block min-w-[130px] flex-1"><span className="label mb-1.5 block">Class</span><select className="input" value={f.grade} onChange={(e) => set('grade', e.target.value)}><option value="">Select…</option>{grades.map((g) => <option key={g}>{g}</option>)}</select></label>
          <label className="block min-w-[110px] flex-1"><span className="label mb-1.5 block">Section</span><select className="input" disabled={!needChoice} value={f.section} onChange={(e) => set('section', e.target.value)}><option value="">{f.grade && !needChoice ? 'Not needed' : 'Select…'}</option>{secOptions.map((s) => <option key={s} value={s}>{s === '-' ? '(No section)' : s}</option>)}</select></label>
          <label className="block min-w-[160px] flex-1"><span className="label mb-1.5 block">Subject</span>{subjectOpts.length || !rec ? <select className="input" disabled={!rec} value={f.subject} onChange={(e) => set('subject', e.target.value)}><option value="">Select…</option>{subjectOpts.map((s) => <option key={s}>{s}</option>)}</select> : <input className="input" placeholder="Type subject, e.g. English" value={f.subject} onChange={(e) => set('subject', e.target.value)} />}</label>
          <div className="block min-w-[200px] flex-1"><span className="label mb-1.5 block">Exam</span><div className="flex gap-2"><select className="input" value={f.exam} onChange={(e) => set('exam', e.target.value)}>{ids.map((id) => <option key={id} value={id}>{examLabel(id)}</option>)}</select><button type="button" title="Add exam" className="btn-soft !px-3" onClick={() => { const n = addExam(); if (n) set('exam', n) }}><Plus size={16} /></button></div></div>
          <button className="btn-primary" disabled={!ready} onClick={() => open(rec.name, f.subject, f.exam)}>Manage marks</button>
        </div>
        {rec && !rec.subjects.length && <div className="mt-3 text-xs text-amber-700">No subjects are set for this class yet{subjectOpts.length ? ' — showing all subjects' : ' — type the subject name'}. Set the class's subject combination in Classes & Sections.</div>}
      </div>

      {active && <div id="marks-sheet" className="mb-6"><MarksSheet key={`${active.exam}|${active.cls}|${active.subject}`} {...active} admin /></div>}

      <Section pad={false} title="All mark sheets" subtitle="Everything teachers and admins have entered so far.">
        {sheets.length ? <TableWrap><THead cols={['Exam', 'Class', 'Subject', 'Entered', 'Total', 'Average', 'State', '']} /><tbody>{sheets.map((r) => (
          <tr key={r.k} className="border-b border-slate-100"><td className="td">{examLabel(r.e)}</td><td className="td">{r.c}</td><td className="td">{r.s}</td><td className="td">{r.n}</td><td className="td">{r.total}</td><td className="td">{r.avg == null ? '—' : r.avg.toFixed(1) + '%'}</td>
            <td className="td"><Badge tone={r.submitted ? 'green' : 'amber'}>{r.submitted ? 'Submitted' : 'Draft'}</Badge></td><td className="td"><button className="btn-soft !py-1.5" onClick={() => open(r.c, r.s, r.e)}>Open</button></td></tr>))}</tbody></TableWrap> : <Empty text="No mark sheets yet." />}
      </Section>
    </>
  )
}
