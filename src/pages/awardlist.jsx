import { useMemo, useState } from 'react'
import { Printer } from 'lucide-react'
import { useData } from '../context/DataContext'
import { PageHeader, Section, useToast } from '../components/ui'
import { school } from '../config'
import { printAwardLists } from '../lib/print'
import { useExams, examLabel } from './marks'

// Principal / Super Admin: print blank (or pre-filled) award lists for one subject or every subject of a class.
export default function AwardList() {
  const { db } = useData(); const toast = useToast(); const { ids } = useExams()
  const classes = useMemo(() => {
    const m = new Map()
    db.classes.forEach((c) => m.set(c.name, c.subjects || []))
    db.students.forEach((s) => { if (s.cls && !m.has(s.cls)) m.set(s.cls, []) })
    return [...m.entries()].map(([name, subjects]) => ({ name, subjects })).sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }))
  }, [db.classes, db.students])
  const [f, setF] = useState({ cls: '', subject: 'all', exam: 'mid', date: '', total: '', fill: false })
  const set = (k, v) => setF((x) => ({ ...x, [k]: v, ...(k === 'cls' ? { subject: 'all' } : {}) }))
  const rec = classes.find((c) => c.name === f.cls)
  const subjects = rec ? (rec.subjects.length ? rec.subjects : db.subjects.map((s) => s.name)) : []
  const roster = (cls) => db.students.filter((s) => s.cls === cls).sort((a, b) => (a.roll || 0) - (b.roll || 0))
  const run = () => {
    if (!rec) return toast('Select a class')
    const list = f.subject === 'all' ? subjects : [f.subject]
    if (!list.length) return toast('No subjects are set for this class — add them in Classes & Sections')
    const sheets = list.map((sub) => {
      const saved = db.marks[`${f.exam}|${f.cls}|${sub}`]
      return { cls: f.cls, subject: sub, rows: roster(f.cls).map((s) => ({ roll: s.roll, name: s.name, father: s.father, marks: f.fill ? (saved?.vals?.[s.id] ?? '') : '' })) }
    })
    const total = f.total || (f.fill && f.subject !== 'all' ? db.marks[`${f.exam}|${f.cls}|${f.subject}`]?.total : '') || ''
    if (!printAwardLists(sheets, { exam: examLabel(f.exam), date: f.date ? new Date(f.date).toLocaleDateString('en-GB') : '', total, session: school.session })) toast('Allow pop-ups to print')
  }
  return (
    <>
      <PageHeader serif={false} eyebrow="Assessment" title="Award Lists" subtitle="Print exam award lists (serial no, name, father name, marks, signature) for one subject or all subjects of a class." />
      <Section>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <label className="block"><span className="label mb-1.5 block">Class</span><select className="input" value={f.cls} onChange={(e) => set('cls', e.target.value)}><option value="">Select…</option>{classes.map((c) => <option key={c.name}>{c.name}</option>)}</select></label>
          <label className="block"><span className="label mb-1.5 block">Subject</span><select className="input" disabled={!rec} value={f.subject} onChange={(e) => set('subject', e.target.value)}><option value="all">All subjects{rec ? ` (${subjects.length})` : ''}</option>{subjects.map((s) => <option key={s}>{s}</option>)}</select></label>
          <label className="block"><span className="label mb-1.5 block">Exam</span><select className="input" value={f.exam} onChange={(e) => set('exam', e.target.value)}>{ids.map((id) => <option key={id} value={id}>{examLabel(id)}</option>)}</select></label>
          <label className="block"><span className="label mb-1.5 block">Exam date (optional)</span><input type="date" className="input" value={f.date} onChange={(e) => set('date', e.target.value)} /></label>
          <label className="block"><span className="label mb-1.5 block">Total marks (optional)</span><input type="number" className="input" placeholder="e.g. 100" value={f.total} onChange={(e) => set('total', e.target.value)} /></label>
          <label className="flex items-end gap-2 pb-2.5 text-sm font-semibold"><input type="checkbox" checked={f.fill} onChange={(e) => set('fill', e.target.checked)} />Fill in marks already entered</label>
        </div>
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button className="btn-primary" disabled={!rec} onClick={run}><Printer size={15} />{f.subject === 'all' ? 'Print all subjects' : 'Print this subject'}</button>
          {rec && <span className="text-sm text-slate-500">{roster(f.cls).length} students • {f.subject === 'all' ? subjects.length + ' subject page(s)' : '1 subject'}</span>}
        </div>
        {rec && !rec.subjects.length && <div className="mt-3 text-xs text-amber-700">No subject combination set for this class — all school subjects are listed. Set it in Classes &amp; Sections.</div>}
      </Section>
    </>
  )
}
