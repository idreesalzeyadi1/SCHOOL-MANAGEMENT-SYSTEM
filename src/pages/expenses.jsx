import { useMemo, useState } from 'react'
import { Plus, Printer, Trash2, TrendingDown, TrendingUp, Wallet } from 'lucide-react'
import { useData } from '../context/DataContext'
import { useAuth } from '../context/AuthContext'
import { Badge, Empty, Field, Modal, PageHeader, Section, Stat, TableWrap, THead, useToast } from '../components/ui'
import { money, today, fmtDate } from '../lib/utils'
import { printTable } from '../lib/print'

const CATS = ['Utilities (electricity, gas, water)', 'Rent', 'Stationery & supplies', 'Maintenance & repairs', 'Transport / fuel', 'Events & activities', 'Internet & phone', 'Cleaning & security', 'Other']
const METHODS = ['Cash', 'Bank Transfer', 'Cheque', 'Easypaisa / JazzCash']
const blank = () => ({ date: today(), category: CATS[0], title: '', amount: '', paidTo: '', method: 'Cash', note: '' })

export default function Expenses() {
  const { db, add, remove, log } = useData(); const { user } = useAuth(); const toast = useToast()
  const [month, setMonth] = useState(today().slice(0, 7)); const [cat, setCat] = useState('all'); const [open, setOpen] = useState(false); const [f, setF] = useState(blank())
  const salaryRows = db.salaries.filter((r) => r.status === 'Paid' && (r.paidAt || '').slice(0, 7) === month).map((r) => ({ id: r.id, date: r.paidAt, category: 'Staff salaries', title: `Salary — ${r.name} (${r.monthLabel})`, amount: r.net, paidTo: r.name, method: r.method || 'Cash', auto: true }))
  const own = db.expenses.filter((e) => (e.date || '').slice(0, 7) === month).map((e) => ({ ...e, auto: false }))
  const all = useMemo(() => [...own, ...salaryRows].sort((a, b) => String(b.date).localeCompare(String(a.date))), [db.expenses, db.salaries, month])
  const shown = all.filter((e) => cat === 'all' || e.category === cat)
  const total = all.reduce((a, e) => a + Number(e.amount), 0)
  const income = db.payments.filter((p) => String(p.at).slice(0, 7) === month).reduce((a, p) => a + p.amount, 0)
  const net = income - total
  const byCat = useMemo(() => { const m = {}; all.forEach((e) => { m[e.category] = (m[e.category] || 0) + Number(e.amount) }); return Object.entries(m).sort((a, b) => b[1] - a[1]) }, [all])
  const cats = [...new Set([...CATS, ...db.expenses.map((e) => e.category), 'Staff salaries'])]
  const save = () => {
    if (!f.title.trim() || !(Number(f.amount) > 0)) return toast('Enter a description and a valid amount')
    add('expenses', { ...f, title: f.title.trim(), amount: Number(f.amount), by: user.name }); log(`Expense recorded: ${f.title.trim()} — ${money(Number(f.amount))}`, user.name); setOpen(false); setF(blank()); toast('Expense saved')
  }
  const del = (e) => { if (window.confirm(`Delete expense "${e.title}"?`)) remove('expenses', e.id) }
  const print = () => printTable({ title: 'Expense Report', subtitle: new Date(month + '-01').toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }), cols: [{ h: 'Date', k: 'date' }, { h: 'Category', k: 'category' }, { h: 'Description', k: 'title' }, { h: 'Paid to', k: 'paidTo' }, { h: 'Method', k: 'method' }, { h: 'Amount', k: 'amount', n: 1 }], rows: shown.map((e) => ({ ...e, date: fmtDate(e.date), amount: money(e.amount) })), summary: [['Fees collected', money(income)], ['Total expenses', money(total)], ['Net balance', money(net)]] })
  const max = Math.max(1, ...byCat.map((c) => c[1]))
  return (
    <>
      <PageHeader eyebrow="Accounts" title="Expenses" subtitle="Record school spending. Paid staff salaries are included automatically."
        actions={<><input type="month" className="input !w-auto" value={month} onChange={(e) => setMonth(e.target.value)} /><button className="btn-soft" disabled={!shown.length} onClick={print}><Printer size={15} />Print</button><button className="btn-accent" onClick={() => setOpen(true)}><Plus size={15} />Add expense</button></>} />
      <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4">
        <Stat label="Fees collected" value={money(income)} icon={TrendingUp} sub="This month" />
        <Stat label="Total expenses" value={money(total)} icon={TrendingDown} tone="red" sub={`${all.length} entries`} />
        <Stat label="Net balance" value={money(net)} icon={Wallet} tone={net < 0 ? 'red' : 'blue'} sub={net < 0 ? 'Spending exceeds collection' : 'Collection minus expenses'} />
      </div>
      <div className="mb-5 grid gap-5 lg:grid-cols-3">
        <div className="card p-5"><h3 className="mb-3 font-bold">Where the money went</h3>
          {byCat.length ? <div className="space-y-3">{byCat.map(([c, v]) => <div key={c}><div className="mb-1 flex justify-between text-xs"><span className="truncate pr-2">{c}</span><b>{money(v)}</b></div><div className="h-2.5 rounded-full bg-slate-100"><div className="h-full rounded-full bg-gradient-to-r from-brand to-accent" style={{ width: `${(v / max) * 100}%` }} /></div></div>)}</div> : <p className="py-6 text-center text-sm text-slate-400">No spending recorded.</p>}</div>
        <div className="lg:col-span-2"><Section pad={false} title="Expense entries" right={<select className="input !w-auto" value={cat} onChange={(e) => setCat(e.target.value)}><option value="all">All categories</option>{cats.map((c) => <option key={c}>{c}</option>)}</select>}>
          {shown.length ? <TableWrap><THead cols={['Date', 'Description', 'Category', 'Amount', '']} /><tbody>{shown.map((e) => (
            <tr key={e.id} className="border-b border-slate-100"><td className="td">{fmtDate(e.date)}</td><td className="td"><b>{e.title}</b><div className="text-xs text-slate-500">{e.paidTo ? e.paidTo + ' • ' : ''}{e.method}</div></td><td className="td"><Badge tone={e.auto ? 'blue' : 'slate'}>{e.category}</Badge></td>
              <td className="td font-bold">{money(e.amount)}</td><td className="td">{!e.auto && <button className="text-red-500" onClick={() => del(e)}><Trash2 size={15} /></button>}</td></tr>))}</tbody></TableWrap> : <Empty text="No expenses for this selection." />}
        </Section></div>
      </div>
      <Modal open={open} onClose={() => setOpen(false)} title="Add expense" footer={<button className="btn-primary" onClick={save}>Save expense</button>}>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Date"><input type="date" className="input" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></Field>
          <Field label="Category"><input list="exp-cats" className="input" value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })} /><datalist id="exp-cats">{CATS.map((c) => <option key={c} value={c} />)}</datalist></Field>
          <div className="sm:col-span-2"><Field label="Description" required><input className="input" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="e.g. Electricity bill — November" /></Field></div>
          <Field label="Amount" required><input type="number" className="input" value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} /></Field>
          <Field label="Paid to"><input className="input" value={f.paidTo} onChange={(e) => setF({ ...f, paidTo: e.target.value })} /></Field>
          <Field label="Method"><select className="input" value={f.method} onChange={(e) => setF({ ...f, method: e.target.value })}>{METHODS.map((m) => <option key={m}>{m}</option>)}</select></Field>
          <Field label="Note"><input className="input" value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} /></Field>
        </div>
      </Modal>
    </>
  )
}
