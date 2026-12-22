import { useMemo, useState } from 'react'
import { Printer } from 'lucide-react'
import { useData } from '../context/DataContext'
import { Avatar, Badge, Empty, PageHeader, SearchBox, Section, TableWrap, THead, useToast } from '../components/ui'
import { printIdCards } from '../lib/print'

// Student ID cards: pick a class (or individual students) and print.
export default function IdCards() {
  const { db } = useData(); const toast = useToast()
  const [cls, setCls] = useState('all'); const [q, setQ] = useState(''); const [pick, setPick] = useState({})
  const classes = useMemo(() => [...new Set(db.students.map((s) => s.cls).filter(Boolean))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true })), [db.students])
  const rows = db.students.filter((s) => (cls === 'all' || s.cls === cls) && (!q || (s.name + s.grn).toLowerCase().includes(q.toLowerCase()))).sort((a, b) => a.cls.localeCompare(b.cls, undefined, { numeric: true }) || (a.roll || 0) - (b.roll || 0))
  const chosen = rows.filter((s) => pick[s.id])
  const run = (list) => { if (!list.length) return toast('No students to print'); if (!printIdCards(list)) toast('Allow pop-ups to print') }
  return (
    <>
      <PageHeader eyebrow="Students" title="ID Cards" subtitle="Print student identity cards (credit-card size, 10 per A4 page, front and back)."
        actions={<><button className="btn-soft" disabled={!chosen.length} onClick={() => run(chosen)}><Printer size={15} />Print selected ({chosen.length})</button><button className="btn-accent" disabled={!rows.length} onClick={() => run(rows)}><Printer size={15} />Print all shown ({rows.length})</button></>} />
      <div className="mb-4 flex flex-wrap gap-3"><select className="input !w-auto" value={cls} onChange={(e) => setCls(e.target.value)}><option value="all">All classes</option>{classes.map((c) => <option key={c}>{c}</option>)}</select><div className="min-w-[220px] max-w-sm flex-1"><SearchBox value={q} onChange={setQ} placeholder="Search name or GRN…" /></div></div>
      <Section pad={false}>{rows.length ? <TableWrap><THead cols={['', 'Student', 'Class', 'GRN', 'Roll']} /><tbody>{rows.map((s) => (
        <tr key={s.id} className="border-b border-slate-100"><td className="td"><input type="checkbox" checked={!!pick[s.id]} onChange={() => setPick({ ...pick, [s.id]: !pick[s.id] })} /></td>
          <td className="td"><div className="flex items-center gap-3"><Avatar name={s.name} photo={s.photo} size={32} /><b>{s.name}</b></div></td><td className="td"><Badge tone="blue">{s.cls}</Badge></td><td className="td">{s.grn}</td><td className="td">{s.roll}</td></tr>))}</tbody></TableWrap> : <Empty text="No students found." />}</Section>
    </>
  )
}
