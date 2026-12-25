import { useMemo, useState } from 'react'
import { Printer } from 'lucide-react'
import { useData } from '../context/DataContext'
import { Badge, Empty, PageHeader, Section, TableWrap, THead, useToast } from '../components/ui'
import { gradeOf } from '../lib/utils'
import { school } from '../config'
import { printMasterSheets, printStandings } from '../lib/print'
import { examLabel, useExams } from './marks'

const natural = (a, b) => String(a).localeCompare(String(b), undefined, { numeric: true })

// Builds per-class result data from every entered mark (drafts included, flagged) — used for cross-checking and standings.
function useResultData(exam) {
  const { db } = useData()
  return useMemo(() => {
    const classes = [...new Set(db.students.map((s) => s.cls).filter(Boolean))].sort(natural)
    const out = {}
    classes.forEach((cls) => {
      const studs = db.students.filter((s) => s.cls === cls).sort((a, b) => (a.roll || 0) - (b.roll || 0))
      const ids = new Set(studs.map((s) => s.id))
      const mr = db.markRows.filter((m) => m.exam === exam && ids.has(m.studentId) && m.value !== '' && m.value != null)
      const subs = new Map(); mr.forEach((m) => { if (!subs.has(m.subject)) subs.set(m.subject, m.total || 100) })
      const subjects = [...subs.entries()].map(([name, total]) => ({ name, total })).sort((a, b) => a.name.localeCompare(b.name))
      out[cls] = { cls, studs, mr, subjects }
    })
    return { classes, byCls: out }
  }, [db.students, db.markRows, exam])
}
function buildSheet(d, picked) {
  const subjects = d.subjects.filter((s) => picked.includes(s.name))
  const rows = d.studs.map((s) => {
    const marks = {}; let sum = 0, max = 0
    subjects.forEach((sub) => { const m = d.mr.find((x) => x.studentId === s.id && x.subject === sub.name); if (m) { marks[sub.name] = { value: Number(m.value), draft: !m.submitted }; sum += Number(m.value); max += sub.total } })
    const pct = max ? (sum / max) * 100 : null
    return { id: s.id, roll: s.roll, name: s.name, father: s.father, marks, sum, max, pct, grade: pct == null ? '' : gradeOf(pct) }
  })
  rows.forEach((r) => { r.position = r.pct == null ? null : 1 + rows.filter((o) => o.pct != null && o.pct > r.pct + 1e-9).length })
  return { cls: d.cls, subjects, rows }
}

export function MasterSheetPage() {
  const toast = useToast(); const { ids } = useExams()
  const [exam, setExam] = useState('mid'); const [cls, setCls] = useState(''); const [sel, setSel] = useState(null)
  const { classes, byCls } = useResultData(exam)
  const d = byCls[cls]
  const picked = sel && d ? sel.filter((n) => d.subjects.some((s) => s.name === n)) : d ? d.subjects.map((s) => s.name) : []
  const sheet = d ? buildSheet(d, picked) : null
  const toggle = (n) => setSel(picked.includes(n) ? picked.filter((x) => x !== n) : [...picked, n])
  const print = (all) => {
    const list = all ? classes.map((c) => buildSheet(byCls[c], byCls[c].subjects.map((s) => s.name))).filter((s) => s.subjects.length) : [sheet]
    if (!list.length || (!all && !picked.length)) return toast('No marks to print')
    if (!printMasterSheets(list, { exam: examLabel(exam), passMark: school.passMark })) toast('Allow pop-ups to print')
  }
  return (
    <>
      <PageHeader serif={false} eyebrow="Assessment" title="Master Sheet" subtitle="Cross-check sheet for class teachers: every student's marks in every subject on one page, with total, percentage and position."
        actions={<><button className="btn-soft" onClick={() => print(true)}><Printer size={15} />All classes</button><button className="btn-primary" disabled={!sheet || !picked.length} onClick={() => print(false)}><Printer size={15} />Print master sheet</button></>} />
      <div className="card mb-5 p-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block"><span className="label mb-1.5 block">Exam</span><select className="input" value={exam} onChange={(e) => { setExam(e.target.value); setSel(null) }}>{ids.map((id) => <option key={id} value={id}>{examLabel(id)}</option>)}</select></label>
          <label className="block"><span className="label mb-1.5 block">Class</span><select className="input" value={cls} onChange={(e) => { setCls(e.target.value); setSel(null) }}><option value="">Select…</option>{classes.map((c) => <option key={c}>{c}</option>)}</select></label>
        </div>
        {d && <div className="mt-4"><div className="label mb-2 flex items-center gap-3">Subjects to include
          <button className="text-xs font-semibold text-brand" onClick={() => setSel(d.subjects.map((s) => s.name))}>All</button><button className="text-xs font-semibold text-slate-500" onClick={() => setSel([])}>None</button></div>
          <div className="flex flex-wrap gap-2">{d.subjects.map((s) => <label key={s.name} className={`flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-semibold ${picked.includes(s.name) ? 'border-brand bg-brand/10 text-brand' : 'border-slate-200 text-slate-500'}`}><input type="checkbox" className="hidden" checked={picked.includes(s.name)} onChange={() => toggle(s.name)} />{s.name} <span className="text-xs opacity-60">/{s.total}</span></label>)}
            {!d.subjects.length && <span className="text-sm text-slate-500">No marks entered for this class in this exam.</span>}</div></div>}
      </div>
      <Section pad={false} title={sheet ? `Preview • ${cls}` : 'Preview'} subtitle="Red = below pass mark. * = draft, not yet submitted.">
        {sheet && picked.length ? <TableWrap><THead cols={['Roll', 'Student', ...sheet.subjects.map((s) => `${s.name} /${s.total}`), 'Total', '%', 'Grade', 'Pos.']} /><tbody>{sheet.rows.map((r) => (
          <tr key={r.id} className="border-b border-slate-100"><td className="td font-bold text-brand">#{r.roll}</td><td className="td font-semibold">{r.name}</td>
            {sheet.subjects.map((s) => { const m = r.marks[s.name]; return <td key={s.name} className={`td ${m && m.value / s.total * 100 < school.passMark ? 'font-bold text-red-600' : ''}`}>{m ? <>{m.value}{m.draft && <sup className="text-amber-600">*</sup>}</> : '—'}</td> })}
            <td className="td font-bold">{r.sum}</td><td className="td">{r.pct == null ? '—' : r.pct.toFixed(1) + '%'}</td><td className="td">{r.grade ? <Badge tone="blue">{r.grade}</Badge> : '—'}</td><td className="td font-bold">{r.position || '—'}</td></tr>))}</tbody></TableWrap> : <Empty text="Select an exam and class to preview the master sheet." />}
      </Section>
    </>
  )
}

export function StandingsPage() {
  const toast = useToast(); const { ids } = useExams()
  const [exam, setExam] = useState('mid'); const [top, setTop] = useState(3); const [chosen, setChosen] = useState(null)
  const { classes, byCls } = useResultData(exam)
  const use = chosen || classes
  const groups = use.filter((c) => byCls[c]).map((c) => { const d = byCls[c]; const s = buildSheet(d, d.subjects.map((x) => x.name)); return { cls: c, rows: s.rows.filter((r) => r.pct != null && r.position <= top).sort((a, b) => a.position - b.position || (a.roll || 0) - (b.roll || 0)).map((r) => ({ ...r })) } })
  const toggle = (c) => setChosen(use.includes(c) ? use.filter((x) => x !== c) : [...use, c].sort(natural))
  const print = () => { if (!groups.length) return toast('Select at least one class'); if (!printStandings(groups, { exam: examLabel(exam), top })) toast('Allow pop-ups to print') }
  return (
    <>
      <PageHeader serif={false} eyebrow="Assessment" title="Top Positions" subtitle="See and print the top 3, 5 or 10 students of one class or many classes."
        actions={<button className="btn-primary" disabled={!groups.length} onClick={print}><Printer size={15} />Print standings</button>} />
      <div className="card mb-5 p-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block"><span className="label mb-1.5 block">Exam</span><select className="input" value={exam} onChange={(e) => setExam(e.target.value)}>{ids.map((id) => <option key={id} value={id}>{examLabel(id)}</option>)}</select></label>
          <div><span className="label mb-1.5 block">Show top</span><div className="flex gap-2">{[3, 5, 10].map((n) => <button key={n} onClick={() => setTop(n)} className={`btn-soft flex-1 ${top === n ? '!bg-brand !text-white' : ''}`}>Top {n}</button>)}</div></div>
        </div>
        <div className="mt-4"><div className="label mb-2 flex items-center gap-3">Classes<button className="text-xs font-semibold text-brand" onClick={() => setChosen(classes)}>All</button><button className="text-xs font-semibold text-slate-500" onClick={() => setChosen([])}>None</button></div>
          <div className="flex flex-wrap gap-2">{classes.map((c) => <label key={c} className={`cursor-pointer rounded-full border px-3 py-1.5 text-sm font-semibold ${use.includes(c) ? 'border-brand bg-brand/10 text-brand' : 'border-slate-200 text-slate-500'}`}><input type="checkbox" className="hidden" checked={use.includes(c)} onChange={() => toggle(c)} />{c}</label>)}</div></div>
      </div>
      {groups.length ? <div className="grid gap-4 lg:grid-cols-2">{groups.map((g) => (
        <Section key={g.cls} title={`Class ${g.cls}`} pad={false}>
          {g.rows.length ? <ul>{g.rows.map((r) => <li key={r.id} className="flex items-center gap-3 border-b border-slate-100 px-5 py-3">
            <span className={`grid h-8 w-8 place-items-center rounded-full text-sm font-extrabold text-white ${r.position === 1 ? 'bg-amber-500' : r.position === 2 ? 'bg-slate-400' : r.position === 3 ? 'bg-amber-700' : 'bg-brand'}`}>{r.position}</span>
            <div className="min-w-0 flex-1"><div className="truncate font-semibold">{r.name}</div><div className="text-xs text-slate-500">Roll #{r.roll}{r.father ? ` • S/o ${r.father}` : ''}</div></div>
            <div className="text-right"><div className="font-bold">{r.pct.toFixed(1)}%</div><div className="text-xs text-slate-500">{r.sum}/{r.max} • {r.grade}</div></div></li>)}</ul> : <Empty text="No results yet." />}
        </Section>))}</div> : <Empty text="Select at least one class." />}
    </>
  )
}
