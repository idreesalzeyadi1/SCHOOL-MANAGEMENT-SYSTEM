import { useMemo, useState } from 'react'
import { Printer } from 'lucide-react'
import { useData } from '../context/DataContext'
import { Avatar, Badge, Empty, PageHeader, Section, SearchBox, TableWrap, THead } from '../components/ui'
import { attendanceStats, gradeOf, gradeTone } from '../lib/utils'
import { printReportCards } from '../lib/print'
import { school } from '../config'
import { examLabel } from './marks'
import ResultsWhatsApp from '../components/ResultsWhatsApp'

const ord = (n) => { const v = n % 100; return n + (['th', 'st', 'nd', 'rd'][(v - 20) % 10] || ['th', 'st', 'nd', 'rd'][v] || 'th') }
// Results & Report Cards (Principal / Super Admin): pick exam + class, view every student's result, print report cards.
export default function ReportCards() {
  const { db } = useData()
  const exams = useMemo(() => [...new Set(db.markRows.filter((m) => m.submitted).map((m) => m.exam))], [db.markRows])
  const classes = useMemo(() => [...new Set(db.students.map((s) => s.cls).filter(Boolean))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true })), [db.students])
  const [exam, setExam] = useState(''); const [cls, setCls] = useState('all'); const [q, setQ] = useState('')
  const ex = exam || exams[0] || ''

  const cards = useMemo(() => { const all = db.students.slice().sort((a, b) => a.cls.localeCompare(b.cls) || a.roll - b.roll).map((s) => {
    const rows = db.markRows.filter((m) => m.studentId === s.id && m.submitted && m.exam === ex).map((m) => { const total = m.total || 100; const pct = (m.value / total) * 100; return { subject: m.subject, total, obtained: m.value, pct, grade: gradeOf(pct) } }).sort((a, b) => a.subject.localeCompare(b.subject))
    if (!rows.length) return null
    const sum = rows.reduce((a, r) => a + r.obtained, 0), max = rows.reduce((a, r) => a + r.total, 0), pct = (sum / max) * 100
    return { student: s, exam: examLabel(ex), rows, sum, max, pct, grade: gradeOf(pct), passed: rows.every((r) => r.pct >= school.passMark), attendance: attendanceStats(db, s.id).pct }
  }).filter(Boolean)
    // class position: rank by percentage inside the whole class (ties share a position), independent of filters
    const byCls = {}; all.forEach((c) => { (byCls[c.student.cls] ||= []).push(c) })
    Object.values(byCls).forEach((g) => g.forEach((c) => { c.position = 1 + g.filter((o) => o.pct > c.pct + 1e-9).length; c.classSize = g.length }))
    return all.filter((c) => (cls === 'all' || c.student.cls === cls) && (!q || (c.student.name + c.student.grn).toLowerCase().includes(q.toLowerCase())))
  }, [db, ex, cls, q])

  return (
    <>
      <PageHeader eyebrow="Assessment" title="Results & Report Cards" subtitle="Published results from submitted mark sheets. Print a single report card or a whole class."
        actions={<><ResultsWhatsApp cards={cards} passMark={school.passMark} /><button className="btn-primary" disabled={!cards.length} onClick={() => printReportCards(cards, school.passMark)}><Printer size={15} />Print all ({cards.length})</button></>} />
      <div className="card mb-5 grid gap-4 p-4 md:grid-cols-3">
        <label className="block"><span className="label mb-1.5 block">Exam</span><select className="input" value={ex} onChange={(e) => setExam(e.target.value)}>{exams.length ? exams.map((e) => <option key={e} value={e}>{examLabel(e)}</option>) : <option value="">No submitted results</option>}</select></label>
        <label className="block"><span className="label mb-1.5 block">Class</span><select className="input" value={cls} onChange={(e) => setCls(e.target.value)}><option value="all">All classes</option>{classes.map((c) => <option key={c} value={c}>Class {c}</option>)}</select></label>
        <div className="flex items-end"><SearchBox className="w-full" value={q} onChange={setQ} placeholder="Search student or GRN…" /></div>
      </div>
      <Section pad={false}>
        {cards.length ? <TableWrap><THead cols={['Student', 'Class', 'Subjects', 'Marks', 'Percentage', 'Position', 'Grade', 'Result', '']} /><tbody>{cards.map((c) => (
          <tr key={c.student.id} className="border-b border-slate-100">
            <td className="td"><div className="flex items-center gap-3"><Avatar name={c.student.name} photo={c.student.photo} size={32} /><div><b>{c.student.name}</b><div className="text-xs text-slate-500">GRN-{c.student.grn} • Roll #{c.student.roll}</div></div></div></td>
            <td className="td"><Badge tone="blue">{c.student.cls}</Badge></td><td className="td">{c.rows.length}</td><td className="td">{c.sum} / {c.max}</td><td className="td">{c.pct.toFixed(1)}%</td><td className="td"><Badge tone={c.position === 1 ? 'amber' : 'slate'}>{ord(c.position)} / {c.classSize}</Badge></td>
            <td className="td"><Badge tone={gradeTone(c.grade)}>{c.grade}</Badge></td><td className="td"><Badge tone={c.passed ? 'green' : 'red'} dot>{c.passed ? 'Pass' : 'Fail'}</Badge></td>
            <td className="td"><button className="btn-soft !py-1.5" onClick={() => printReportCards([c], school.passMark)}><Printer size={13} />Report card</button></td>
          </tr>))}</tbody></TableWrap> : <Empty text={exams.length ? 'No results for this selection.' : 'No submitted mark sheets yet. Results appear after marks are submitted.'} />}
      </Section>
    </>
  )
}
