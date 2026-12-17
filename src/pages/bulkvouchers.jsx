import { useMemo, useState } from 'react'
import { FilePlus2 } from 'lucide-react'
import { useData } from '../context/DataContext'
import { Badge, Empty, Field, PageHeader, Section, Stat, TableWrap, THead, useToast } from '../components/ui'
import { money, offsetDay } from '../lib/utils'
import { school } from '../config'
import { Users, Wallet } from 'lucide-react'

const monthLabel = () => new Date().toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })

// Generate fee vouchers for a whole class (or the whole school) in one go.
export default function BulkVouchers() {
  const { db, issueVouchers } = useData(); const toast = useToast()
  const classes = useMemo(() => [...new Set(db.students.map((s) => s.cls).filter(Boolean))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true })), [db.students])
  const [cls, setCls] = useState('all'); const [label, setLabel] = useState(monthLabel()); const [due, setDue] = useState(offsetDay(10))
  const [extraHead, setExtraHead] = useState(''); const [extraAmt, setExtraAmt] = useState(''); const [override, setOverride] = useState({}); const [busy, setBusy] = useState(false)

  const rows = useMemo(() => db.students.filter((s) => cls === 'all' || s.cls === cls).sort((a, b) => a.cls.localeCompare(b.cls) || a.roll - b.roll).map((s) => {
    const tuition = override[s.id] !== undefined && override[s.id] !== '' ? Number(override[s.id]) : Number(s.monthlyFee) || 0
    const extra = extraHead.trim() && Number(extraAmt) > 0 ? Number(extraAmt) : 0
    const exists = db.vouchers.some((v) => v.studentId === s.id && v.label === label.trim())
    return { s, tuition, extra, total: tuition + extra, exists }
  }), [db, cls, override, extraHead, extraAmt, label])

  const todo = rows.filter((r) => !r.exists && r.total > 0)
  const grand = todo.reduce((a, r) => a + r.total, 0)
  const generate = () => {
    if (!label.trim()) return toast('Enter the voucher period, e.g. March 2026')
    if (!due) return toast('Choose a due date')
    if (!todo.length) return toast('Nothing to generate')
    if (!window.confirm(`Generate ${todo.length} voucher(s) for "${label.trim()}" — total ${money(grand)}?`)) return
    setBusy(true)
    const n = issueVouchers(todo.map((r) => ({ studentId: r.s.id, label: label.trim(), term: school.term, due, payable: r.total, items: [...(r.tuition ? [{ head: 'Monthly tuition fee', amount: r.tuition }] : []), ...(r.extra ? [{ head: extraHead.trim(), amount: r.extra }] : [])] })))
    toast(`${n} voucher(s) generated`); setBusy(false)
  }
  return (
    <>
      <PageHeader eyebrow="Fee Collection" title="Generate Vouchers" subtitle="Create the fee vouchers of a whole class (or the whole school) in one click. Students who already have a voucher for the same period are skipped." />
      <div className="card mb-5 grid gap-4 p-5 md:grid-cols-4">
        <Field label="Class"><select className="input" value={cls} onChange={(e) => setCls(e.target.value)}><option value="all">All classes</option>{classes.map((c) => <option key={c} value={c}>Class {c}</option>)}</select></Field>
        <Field label="Voucher period" hint="e.g. March 2026"><input className="input" value={label} onChange={(e) => setLabel(e.target.value)} /></Field>
        <Field label="Due date"><input className="input" type="date" value={due} onChange={(e) => setDue(e.target.value)} /></Field>
        <div className="grid grid-cols-2 gap-2">
          <Field label="Extra charge (optional)"><input className="input" placeholder="e.g. Exam fee" value={extraHead} onChange={(e) => setExtraHead(e.target.value)} /></Field>
          <Field label={`Amount (${school.currency})`}><input className="input" type="number" min="0" value={extraAmt} onChange={(e) => setExtraAmt(e.target.value)} /></Field>
        </div>
      </div>
      <div className="mb-5 grid gap-4 sm:grid-cols-3">
        <Stat label="Students in selection" value={rows.length} icon={Users} sub={`${rows.filter((r) => r.exists).length} already have this voucher`} />
        <Stat label="Vouchers to create" value={todo.length} icon={FilePlus2} tone="green" sub={`${rows.filter((r) => !r.exists && !r.total).length} skipped — no fee set`} />
        <Stat label="Total amount" value={money(grand)} icon={Wallet} />
      </div>
      <Section pad={false} title="Preview" subtitle="Change a student's tuition here only for this batch. Set the permanent monthly fee in the student's record.">
        {rows.length ? <TableWrap><THead cols={['Class', 'Student', 'Tuition', 'Extra', 'Total', 'Status']} /><tbody>{rows.map((r) => (
          <tr key={r.s.id} className="border-b border-slate-100">
            <td className="td">{r.s.cls}</td><td className="td"><b>{r.s.name}</b><div className="text-xs text-slate-500">GRN-{r.s.grn}</div></td>
            <td className="td"><input type="number" min="0" disabled={r.exists} className="input !w-28" value={override[r.s.id] ?? (r.s.monthlyFee || '')} placeholder="0" onChange={(e) => setOverride({ ...override, [r.s.id]: e.target.value })} /></td>
            <td className="td">{r.extra ? money(r.extra) : '—'}</td><td className="td font-bold">{money(r.total)}</td>
            <td className="td">{r.exists ? <Badge tone="slate">Already issued</Badge> : r.total > 0 ? <Badge tone="green" dot>Will be created</Badge> : <Badge tone="amber">No fee set</Badge>}</td>
          </tr>))}</tbody></TableWrap> : <Empty text="No students in this selection." />}
        <div className="flex justify-end border-t border-slate-100 p-4"><button className="btn-accent" disabled={busy || !todo.length} onClick={generate}><FilePlus2 size={16} />Generate {todo.length} voucher(s)</button></div>
      </Section>
    </>
  )
}
