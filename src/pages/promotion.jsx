import { useMemo, useState } from 'react'
import { ArrowUpRight } from 'lucide-react'
import { useData } from '../context/DataContext'
import { Badge, Empty, Field, PageHeader, Section, TableWrap, THead, useToast } from '../components/ui'

const byName = (a, b) => a.localeCompare(b, undefined, { numeric: true })

// Move students from one class to another at the end of the academic year.
export default function Promotion() {
  const { db, patch, log } = useData(); const toast = useToast()
  const classes = useMemo(() => db.classes.map((c) => c.name).sort(byName), [db.classes])
  const [from, setFrom] = useState(''); const [to, setTo] = useState(''); const [picked, setPicked] = useState(null)
  const rows = useMemo(() => db.students.filter((s) => s.cls === from).sort((a, b) => (a.roll || 0) - (b.roll || 0)), [db.students, from])
  const sel = picked ?? rows.map((s) => s.id)
  const chosen = rows.filter((s) => sel.includes(s.id))
  const toggle = (id) => setPicked(sel.includes(id) ? sel.filter((x) => x !== id) : [...sel, id])
  const change = (setter) => (e) => { setter(e.target.value); setPicked(null) }
  const nextRoll = (cls, i) => db.students.filter((s) => s.cls === cls).length + i + 1

  const run = (mode) => {
    if (!from) return toast('Select the class to move students from')
    if (mode === 'move' && !to) return toast('Select the class to move students to')
    if (mode === 'move' && to === from) return toast('Source and target class are the same')
    if (!chosen.length) return toast('No students selected')
    const msg = mode === 'move' ? `Move ${chosen.length} student(s) from ${from} to ${to}?` : `Mark ${chosen.length} student(s) of ${from} as Passed Out / Graduated? They will no longer be active.`
    if (!window.confirm(msg)) return
    chosen.forEach((s, i) => mode === 'move' ? patch('students', s.id, { cls: to, roll: nextRoll(to, i) }) : patch('students', s.id, { status: 'Graduated' }))
    log(mode === 'move' ? `Promoted ${chosen.length} students: ${from} → ${to}` : `${chosen.length} students of ${from} marked graduated`, 'Registrar Office')
    toast(mode === 'move' ? `${chosen.length} student(s) moved to ${to}` : `${chosen.length} student(s) marked graduated`); setPicked(null)
  }
  return (
    <>
      <PageHeader eyebrow="Academics" title="Promote Students" subtitle="At the end of the year move a whole class (or selected students) to the next class. Students who failed can be un-ticked and stay in their class." />
      <div className="card mb-5 grid gap-4 p-5 md:grid-cols-2">
        <Field label="Promote from"><select className="input" value={from} onChange={change(setFrom)}><option value="">Select class…</option>{classes.map((c) => <option key={c}>{c}</option>)}</select></Field>
        <Field label="Move to"><select className="input" value={to} onChange={change(setTo)}><option value="">Select class…</option>{classes.filter((c) => c !== from).map((c) => <option key={c}>{c}</option>)}</select></Field>
      </div>
      <Section pad={false} title={from ? `Class ${from} — ${rows.length} students` : 'Students'}>
        {!from ? <Empty text="Select the class you want to promote." /> : !rows.length ? <Empty text="This class has no students." /> : (
          <>
            <TableWrap><THead cols={['', 'Roll', 'Student', 'GRN', 'Status']} /><tbody>
              {rows.map((s) => <tr key={s.id} className="border-t border-slate-100"><td className="p-3"><input type="checkbox" checked={sel.includes(s.id)} onChange={() => toggle(s.id)} /></td><td className="p-3">{s.roll}</td><td className="p-3 font-medium">{s.name}</td><td className="p-3">{s.grn}</td><td className="p-3"><Badge tone={s.status === 'Enrolled' ? 'green' : 'slate'}>{s.status}</Badge></td></tr>)}
            </tbody></TableWrap>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 p-4">
              <span className="text-sm text-slate-500">{chosen.length} of {rows.length} selected</span>
              <div className="flex gap-2"><button className="btn-soft" onClick={() => run('grad')}>Mark as Graduated</button><button className="btn-accent" onClick={() => run('move')}><ArrowUpRight size={16} />Promote to {to || '…'}</button></div>
            </div>
          </>
        )}
      </Section>
    </>
  )
}
