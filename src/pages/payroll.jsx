import { useMemo, useState } from 'react'
import { Banknote, Printer, Receipt, Settings2, Users } from 'lucide-react'
import { useData } from '../context/DataContext'
import { useAuth } from '../context/AuthContext'
import { Avatar, Badge, Empty, Field, Modal, PageHeader, Section, Stat, Tabs, TableWrap, THead, useToast } from '../components/ui'
import { money, today } from '../lib/utils'
import { printPayslip, printTable } from '../lib/print'

const monthLabel = (m) => new Date(m + '-01').toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })
const netOf = (r) => (Number(r.basic) || 0) + (Number(r.allowances) || 0) + (Number(r.bonus) || 0) - (Number(r.deductions) || 0)
const METHODS = ['Cash', 'Bank Transfer', 'Cheque', 'Easypaisa / JazzCash']

export default function Payroll() {
  const { db, add, patch, log } = useData(); const { user } = useAuth(); const toast = useToast()
  const [tab, setTab] = useState('Monthly Payroll'); const [month, setMonth] = useState(today().slice(0, 7))
  const [scale, setScale] = useState(null); const [row, setRow] = useState(null); const [pay, setPay] = useState(null); const [method, setMethod] = useState('Cash')
  const staff = db.staff.filter((s) => s.status !== 'Left')
  const scaleOf = (id) => db.payScales.find((x) => x.id === id) || { basic: 0, allowances: 0, deductions: 0 }
  const rows = useMemo(() => db.salaries.filter((r) => r.month === month).sort((a, b) => a.name.localeCompare(b.name)), [db.salaries, month])
  const paid = rows.filter((r) => r.status === 'Paid'), unpaid = rows.filter((r) => r.status !== 'Paid')
  const sum = (l) => l.reduce((a, r) => a + r.net, 0)

  const generate = () => {
    const todo = staff.filter((s) => Number(scaleOf(s.id).basic) > 0 && !db.salaries.some((r) => r.id === `SAL-${month}-${s.id}`))
    if (!todo.length) return toast(staff.some((s) => Number(scaleOf(s.id).basic) > 0) ? 'Payroll already generated for this month' : 'Set salaries in "Salary Structure" first')
    if (!window.confirm(`Generate ${monthLabel(month)} payroll for ${todo.length} staff member(s)?`)) return
    todo.forEach((s) => { const sc = scaleOf(s.id); const r = { id: `SAL-${month}-${s.id}`, staffId: s.id, name: s.name, role: s.role || '', month, monthLabel: monthLabel(month), basic: Number(sc.basic), allowances: Number(sc.allowances) || 0, bonus: 0, deductions: Number(sc.deductions) || 0, status: 'Unpaid' }; add('salaries', { ...r, net: netOf(r) }) })
    log(`Payroll generated for ${monthLabel(month)} (${todo.length} staff)`, user.name); toast(`${todo.length} salary record(s) created`)
  }
  const markPaid = (list, m) => { list.forEach((r) => patch('salaries', r.id, { status: 'Paid', paidAt: today(), method: m, by: user.name })); log(`Salary paid: ${list.length} staff, ${monthLabel(month)} — ${money(sum(list))}`, user.name); toast(`${list.length} salary payment(s) recorded`) }
  const saveScale = () => { const v = { basic: Number(scale.basic) || 0, allowances: Number(scale.allowances) || 0, deductions: Number(scale.deductions) || 0 }; if (db.payScales.some((x) => x.id === scale.id)) patch('payScales', scale.id, v); else add('payScales', { id: scale.id, ...v }); setScale(null); toast('Salary saved') }
  const saveRow = () => { const n = { ...row, bonus: Number(row.bonus) || 0, allowances: Number(row.allowances) || 0, deductions: Number(row.deductions) || 0, basic: Number(row.basic) || 0 }; patch('salaries', row.id, { ...n, net: netOf(n) }); setRow(null); toast('Updated') }
  const sheet = () => printTable({ title: `Salary Sheet — ${monthLabel(month)}`, subtitle: 'Staff payroll', cols: [{ h: 'Staff', k: 'name' }, { h: 'Role', k: 'role' }, { h: 'Basic', k: 'basic', n: 1 }, { h: 'Allow.', k: 'allowances', n: 1 }, { h: 'Bonus', k: 'bonus', n: 1 }, { h: 'Deduct.', k: 'deductions', n: 1 }, { h: 'Net', k: 'net', n: 1 }, { h: 'Status', k: 'status' }], rows: rows.map((r) => ({ ...r, basic: money(r.basic), allowances: money(r.allowances), bonus: money(r.bonus), deductions: money(r.deductions), net: money(r.net) })), summary: [['Staff', rows.length], ['Total payable', money(sum(rows))], ['Paid', money(sum(paid))], ['Pending', money(sum(unpaid))]] })

  return (
    <>
      <PageHeader eyebrow="Accounts" title="Staff Salaries" subtitle="Set each employee's pay, generate the monthly payroll, mark salaries paid and print payslips."
        actions={tab === 'Monthly Payroll' && <><input type="month" className="input !w-auto" value={month} onChange={(e) => setMonth(e.target.value)} /><button className="btn-soft" disabled={!rows.length} onClick={sheet}><Printer size={15} />Print sheet</button><button className="btn-accent" onClick={generate}><Users size={15} />Generate payroll</button></>} />
      <div className="mb-5"><Tabs tabs={['Monthly Payroll', 'Salary Structure']} value={tab} onChange={setTab} /></div>
      {tab === 'Monthly Payroll' ? <>
        <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4">
          <Stat label="Total Payroll" value={money(sum(rows))} icon={Banknote} sub={`${rows.length} employees • ${monthLabel(month)}`} />
          <Stat label="Paid" value={money(sum(paid))} icon={Receipt} sub={`${paid.length} paid`} />
          <Stat label="Pending" value={money(sum(unpaid))} icon={Banknote} tone="red" sub={`${unpaid.length} unpaid`} />
        </div>
        <Section pad={false} title={monthLabel(month)} right={unpaid.length > 0 && <button className="btn-primary" onClick={() => setPay({ list: unpaid })}>Pay all unpaid ({unpaid.length})</button>}>
          {rows.length ? <TableWrap><THead cols={['Employee', 'Basic', 'Allowances', 'Bonus', 'Deductions', 'Net pay', 'Status', '']} /><tbody>{rows.map((r) => (
            <tr key={r.id} className="border-b border-slate-100">
              <td className="td"><div className="flex items-center gap-3"><Avatar name={r.name} size={32} /><div><b>{r.name}</b><div className="text-xs text-slate-500">{r.role}</div></div></div></td>
              <td className="td">{money(r.basic)}</td><td className="td">{money(r.allowances)}</td><td className="td">{money(r.bonus)}</td><td className="td text-red-600">{r.deductions ? '- ' + money(r.deductions) : '—'}</td>
              <td className="td font-bold">{money(r.net)}</td><td className="td"><Badge tone={r.status === 'Paid' ? 'green' : 'amber'} dot>{r.status}{r.paidAt ? ' • ' + r.paidAt : ''}</Badge></td>
              <td className="td"><div className="flex gap-1.5">{r.status !== 'Paid' && <><button className="btn-soft !py-1.5" onClick={() => setRow({ ...r })}>Edit</button><button className="btn-primary !py-1.5" onClick={() => setPay({ list: [r] })}>Pay</button></>}<button className="btn-soft !py-1.5" onClick={() => printPayslip(r)}><Printer size={13} />Slip</button></div></td>
            </tr>))}</tbody></TableWrap> : <Empty text={`No payroll for ${monthLabel(month)} yet. Click "Generate payroll".`} />}
        </Section></> : <Section pad={false} title="Salary Structure" subtitle="Monthly pay of each employee. It is copied into every new payroll.">
        {staff.length ? <TableWrap><THead cols={['Employee', 'Role', 'Basic salary', 'Allowances', 'Deductions', '']} /><tbody>{staff.map((s) => { const sc = scaleOf(s.id); return (
          <tr key={s.id} className="border-b border-slate-100"><td className="td"><div className="flex items-center gap-3"><Avatar name={s.name} size={32} /><b>{s.name}</b></div></td><td className="td">{s.role || '—'}</td>
            <td className="td font-semibold">{Number(sc.basic) ? money(sc.basic) : <Badge tone="red">Not set</Badge>}</td><td className="td">{money(sc.allowances || 0)}</td><td className="td">{money(sc.deductions || 0)}</td>
            <td className="td"><button className="btn-soft !py-1.5" onClick={() => setScale({ id: s.id, name: s.name, basic: sc.basic || '', allowances: sc.allowances || '', deductions: sc.deductions || '' })}><Settings2 size={13} />Set salary</button></td></tr>) })}</tbody></TableWrap> : <Empty text="No staff yet. Add employees from Teachers & Staff." />}
      </Section>}

      <Modal open={!!scale} onClose={() => setScale(null)} title={`Salary — ${scale?.name || ''}`} footer={<button className="btn-primary" onClick={saveScale}>Save</button>}>
        {scale && <div className="space-y-3"><Field label="Basic salary (monthly)" required><input type="number" className="input" value={scale.basic} onChange={(e) => setScale({ ...scale, basic: e.target.value })} /></Field>
          <Field label="Allowances"><input type="number" className="input" value={scale.allowances} onChange={(e) => setScale({ ...scale, allowances: e.target.value })} /></Field>
          <Field label="Regular deductions"><input type="number" className="input" value={scale.deductions} onChange={(e) => setScale({ ...scale, deductions: e.target.value })} /></Field></div>}
      </Modal>
      <Modal open={!!row} onClose={() => setRow(null)} title={`Adjust — ${row?.name || ''}`} footer={<button className="btn-primary" onClick={saveRow}>Save</button>}>
        {row && <div className="space-y-3"><div className="grid grid-cols-2 gap-3"><Field label="Basic"><input type="number" className="input" value={row.basic} onChange={(e) => setRow({ ...row, basic: e.target.value })} /></Field><Field label="Allowances"><input type="number" className="input" value={row.allowances} onChange={(e) => setRow({ ...row, allowances: e.target.value })} /></Field>
          <Field label="Bonus"><input type="number" className="input" value={row.bonus} onChange={(e) => setRow({ ...row, bonus: e.target.value })} /></Field><Field label="Deductions (advance, absence…)"><input type="number" className="input" value={row.deductions} onChange={(e) => setRow({ ...row, deductions: e.target.value })} /></Field></div>
          <Field label="Note"><input className="input" value={row.note || ''} onChange={(e) => setRow({ ...row, note: e.target.value })} /></Field><div className="text-right text-sm">Net: <b>{money(netOf(row))}</b></div></div>}
      </Modal>
      <Modal open={!!pay} onClose={() => setPay(null)} title="Pay salary" footer={<button className="btn-primary" onClick={() => { markPaid(pay.list, method); setPay(null) }}>Confirm payment</button>}>
        {pay && <div className="space-y-3"><p className="text-sm text-slate-600">{pay.list.length} employee(s) • total <b>{money(sum(pay.list))}</b></p><Field label="Payment method"><select className="input" value={method} onChange={(e) => setMethod(e.target.value)}>{METHODS.map((m) => <option key={m}>{m}</option>)}</select></Field></div>}
      </Modal>
    </>
  )
}
