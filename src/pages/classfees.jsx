import DuesReminders from '../components/DuesReminders'
import { useMemo, useState } from 'react'
import { Printer, Download } from 'lucide-react'
import { exportClassFees } from '../lib/exports'
import { useData } from '../context/DataContext'
import { Avatar, Badge, Empty, PageHeader, Progress, SearchBox, Section, Stat, Tabs, TableWrap, THead } from '../components/ui'
import { money, today } from '../lib/utils'
import { printFeeReport } from '../lib/print'
import { Wallet, Users, AlertTriangle, CheckCircle2 } from 'lucide-react'

const TABS = [{ value: 'all', label: 'All' }, { value: 'paid', label: 'Paid' }, { value: 'unpaid', label: 'Unpaid' }, { value: 'overdue', label: 'Overdue' }]
const LABEL = { all: 'All students', paid: 'Paid only', unpaid: 'Unpaid / partial only', overdue: 'Overdue only' }

// Per-student fee position (optionally for one voucher period)
function build(db, cls, period) {
  const students = db.students.filter((s) => cls === 'all' || s.cls === cls).sort((a, b) => a.cls.localeCompare(b.cls) || a.roll - b.roll)
  const t = today()
  return students.map((s) => {
    const vs = db.vouchers.filter((v) => v.studentId === s.id && (period === 'all' || v.label === period))
    const billed = vs.reduce((a, v) => a + v.payable, 0), paid = vs.reduce((a, v) => a + v.paid, 0), bal = Math.max(0, billed - paid)
    const overdue = vs.some((v) => v.payable > v.paid && v.due && v.due < t)
    const statusKey = !vs.length ? 'none' : bal <= 0 ? 'paid' : paid > 0 ? 'partial' : 'unpaid'
    const status = !vs.length ? 'No voucher' : bal <= 0 ? 'Paid' : (paid > 0 ? 'Partial' : 'Unpaid') + (overdue ? ' • Overdue' : '')
    return { id: s.id, cls: s.cls, roll: s.roll, grn: s.grn, name: s.name, photo: s.photo, father: s.father, phone: s.phone, billed, paid, bal, overdue, statusKey, status }
  })
}
const summarize = (rows) => ({
  students: rows.length, billed: rows.reduce((a, r) => a + r.billed, 0), paid: rows.reduce((a, r) => a + r.paid, 0), bal: rows.reduce((a, r) => a + r.bal, 0),
  paidCount: rows.filter((r) => r.statusKey === 'paid').length, unpaidCount: rows.filter((r) => r.bal > 0).length, overdueCount: rows.filter((r) => r.overdue).length,
})
const pick = (rows, tab) => rows.filter((r) => (tab === 'all' ? true : tab === 'paid' ? r.statusKey === 'paid' : tab === 'unpaid' ? r.bal > 0 : r.overdue))

export default function ClassFees() {
  const { db } = useData()
  const classes = useMemo(() => [...new Set(db.students.map((s) => s.cls))].sort(), [db.students])
  const periods = useMemo(() => [...new Set(db.vouchers.map((v) => v.label).filter(Boolean))], [db.vouchers])
  const [cls, setCls] = useState('all'); const [period, setPeriod] = useState('all'); const [tab, setTab] = useState('all'); const [q, setQ] = useState('')
  const all = useMemo(() => build(db, cls, period), [db, cls, period])
  const sum = summarize(all)
  const rows = pick(all, tab).filter((r) => !q || (r.name + r.grn + r.father).toLowerCase().includes(q.toLowerCase()))
  const periodLabel = period === 'all' ? 'All vouchers' : period
  const printCurrent = () => printFeeReport({ sections: [{ cls: cls === 'all' ? 'All classes' : cls, rows: pick(all, tab), summary: summarize(pick(all, tab)) }], filterLabel: LABEL[tab], periodLabel })
  const printEveryClass = () => printFeeReport({ sections: classes.map((c) => { const r = pick(build(db, c, period), tab); return { cls: c, rows: r, summary: summarize(r) } }), filterLabel: LABEL[tab], periodLabel })
  const rate = sum.billed ? (sum.paid / sum.billed) * 100 : 0
  return (
    <>
      <PageHeader eyebrow="Fee Collection" title="Class-wise Fee Status" subtitle="Pick a class to see who has paid, who has not and who is overdue — then print the list."
        actions={<><DuesReminders defaultClass={cls === 'all' ? 'all' : cls} /><button className="btn-soft" disabled={!all.length} onClick={() => exportClassFees(all, periodLabel).catch((e) => alert('Export failed: ' + e.message))}><Download size={15} />Export Excel</button><button className="btn-soft" onClick={printEveryClass} disabled={!classes.length}><Printer size={15} />Print every class</button><button className="btn-primary" onClick={printCurrent} disabled={!rows.length && !all.length}><Printer size={15} />Print this list</button></>} />
      <div className="card mb-5 grid gap-4 p-5 md:grid-cols-3">
        <label className="block"><span className="label mb-1.5 block">Class</span><select className="input" value={cls} onChange={(e) => setCls(e.target.value)}><option value="all">All classes</option>{classes.map((c) => <option key={c} value={c}>Class {c}</option>)}</select></label>
        <label className="block"><span className="label mb-1.5 block">Voucher period</span><select className="input" value={period} onChange={(e) => setPeriod(e.target.value)}><option value="all">All vouchers</option>{periods.map((p) => <option key={p}>{p}</option>)}</select></label>
        <div className="flex items-end"><SearchBox className="w-full" value={q} onChange={setQ} placeholder="Search student, GRN or father…" /></div>
      </div>
      <div className="grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-4">
        <Stat label="Students" value={sum.students} icon={Users} sub={`${sum.paidCount} fully paid`} />
        <Stat label="Total billed" value={money(sum.billed)} icon={Wallet} sub={`Collected ${money(sum.paid)}`} tone="green" />
        <Stat label="Outstanding" value={money(sum.bal)} icon={AlertTriangle} tone="red" sub={`${sum.unpaidCount} students unpaid`} />
        <Stat label="Overdue" value={sum.overdueCount} icon={CheckCircle2} tone="red" sub="Past due date" />
      </div>
      <div className="card mt-5 flex flex-wrap items-center gap-4 p-4"><div className="text-sm font-semibold">Collection rate</div><div className="min-w-[200px] flex-1"><Progress value={rate} /></div><b>{rate.toFixed(0)}%</b></div>
      <Section pad={false} className="mt-5">
        <div className="p-4"><Tabs value={tab} onChange={setTab} tabs={TABS.map((t) => ({ ...t, label: `${t.label} (${pick(all, t.value).length})` }))} /></div>
        {rows.length ? <TableWrap><THead cols={['Roll', 'Student', 'Class', 'Guardian', 'Billed', 'Paid', 'Balance', 'Status']} /><tbody>{rows.map((r) => (
          <tr key={r.id} className="border-b border-slate-100">
            <td className="td">#{r.roll}</td>
            <td className="td"><div className="flex items-center gap-3"><Avatar name={r.name} photo={r.photo} size={32} tone={r.overdue ? 'red' : 'blue'} /><div><b>{r.name}</b><div className="text-xs text-slate-500">GRN-{r.grn}</div></div></div></td>
            <td className="td"><Badge tone="blue">{r.cls}</Badge></td>
            <td className="td text-sm">{r.father}<div className="font-mono text-xs text-slate-500">{r.phone}</div></td>
            <td className="td">{money(r.billed)}</td><td className="td text-emerald-700">{money(r.paid)}</td><td className="td font-bold">{money(r.bal)}</td>
            <td className="td"><Badge tone={r.statusKey === 'paid' ? 'green' : r.statusKey === 'none' ? 'slate' : r.overdue ? 'red' : 'amber'} dot>{r.status}</Badge></td>
          </tr>))}</tbody></TableWrap> : <Empty text="No students match this view." />}
      </Section>
    </>
  )
}
