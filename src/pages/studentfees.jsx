import { useMemo, useState } from 'react'
import { Copy, CreditCard, Printer, Wallet, Clock, CheckCircle2, XCircle } from 'lucide-react'
import { useData } from '../context/DataContext'
import { useAuth } from '../context/AuthContext'
import { Badge, Empty, Field, Modal, PageHeader, Section, Stat, TableWrap, THead, useToast } from '../components/ui'
import { accountsOf, METHODS } from '../lib/payaccounts'
import { printReceipt } from '../lib/print'
import { daysBetween, fmtDate, money, today } from '../lib/utils'
import { school } from '../config'

const copy = (t, toast) => { try { navigator.clipboard.writeText(t); toast('Copied') } catch { toast(t) } }

export default function StudentFees() {
  const { db, submitClaim } = useData(); const { user } = useAuth(); const toast = useToast()
  const me = db.students.find((s) => s.id === user.studentId)
  const accounts = accountsOf(db)
  const vs = useMemo(() => db.vouchers.filter((v) => v.studentId === user.studentId).sort((a, b) => String(b.due).localeCompare(String(a.due))), [db.vouchers, user.studentId])
  const claims = db.claims.filter((c) => c.studentId === user.studentId).sort((a, b) => String(b.at).localeCompare(String(a.at)))
  const pays = db.payments.filter((p) => p.studentId === user.studentId).sort((a, b) => String(b.at).localeCompare(String(a.at)))
  const pendingIds = new Set(claims.filter((c) => c.status === 'pending').flatMap((c) => c.voucherIds || []))
  const unpaid = vs.filter((v) => v.payable > v.paid)
  const payable = unpaid.filter((v) => !pendingIds.has(v.id))
  const due = unpaid.reduce((a, v) => a + v.payable - v.paid, 0)
  const waiting = claims.filter((c) => c.status === 'pending').reduce((a, c) => a + Number(c.amount), 0)

  const [sel, setSel] = useState(null) // voucher ids being paid
  const [f, setF] = useState({ method: '', txnId: '', sender: '', amount: '', note: '' })
  const picked = sel ? vs.filter((v) => sel.includes(v.id)) : []
  const total = picked.reduce((a, v) => a + v.payable - v.paid, 0)
  const methods = accounts.length ? [...new Set(accounts.map((a) => a.method))] : METHODS
  const open = (ids) => { setSel(ids); setF({ method: methods[0] || 'JazzCash', txnId: '', sender: '', amount: '', note: '' }) }
  const submit = () => {
    const amt = f.amount === '' ? total : Number(f.amount)
    if (!f.txnId.trim() || f.txnId.trim().length < 6) return toast('Enter the transaction ID from your payment message')
    if (!(amt > 0) || amt > total) return toast('Amount must be between 1 and ' + money(total))
    if (db.claims.some((c) => c.status !== 'rejected' && String(c.txnId).toLowerCase() === f.txnId.trim().toLowerCase())) return toast('This transaction ID was already submitted')
    submitClaim({ studentId: user.studentId, voucherIds: sel, amount: amt, method: f.method, txnId: f.txnId.trim(), sender: f.sender.trim(), note: f.note.trim() })
    setSel(null); toast('Sent to the accounts office for verification')
  }
  const st = (v) => v.paid >= v.payable ? <Badge tone="green" dot>Paid</Badge> : pendingIds.has(v.id) ? <Badge tone="amber" dot>Verification pending</Badge> : v.due && daysBetween(v.due, today()) > 0 ? <Badge tone="red" dot>Overdue</Badge> : <Badge tone="blue" dot>Unpaid</Badge>

  return (<>
    <PageHeader title="My Fees" subtitle="Your fee vouchers, online payment and receipts."
      actions={payable.length > 0 && <button className="btn-primary" onClick={() => open(payable.map((v) => v.id))}><CreditCard size={16} />Pay all dues ({money(payable.reduce((a, v) => a + v.payable - v.paid, 0))})</button>} />
    <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-3">
      <Stat label="Total due" value={money(due)} icon={Wallet} tone={due ? 'red' : 'green'} />
      <Stat label="Waiting for verification" value={money(waiting)} icon={Clock} tone="amber" />
      <Stat label="Receipts" value={pays.length} icon={CheckCircle2} tone="green" />
    </div>
    <Section title="Fee vouchers">
      {vs.length ? <TableWrap><THead cols={['Voucher', 'For', 'Due date', 'Amount', 'Paid', 'Balance', 'Status', '']} /><tbody>{vs.map((v) => (
        <tr key={v.id} className="border-b border-slate-100 text-sm"><td className="td font-mono text-xs">{v.id}</td><td className="td">{v.label || v.term}</td><td className="td">{fmtDate(v.due)}</td><td className="td">{money(v.payable)}</td><td className="td">{money(v.paid)}</td><td className="td font-bold">{money(v.payable - v.paid)}</td><td className="td">{st(v)}</td>
          <td className="td text-right">{v.payable > v.paid && !pendingIds.has(v.id) && <button className="btn-soft !py-1" onClick={() => open([v.id])}>Pay online</button>}</td></tr>))}</tbody></TableWrap> : <Empty text="No fee vouchers yet." />}
    </Section>
    {claims.length > 0 && <Section className="mt-5" title="My online payments">
      <div className="space-y-2">{claims.map((c) => (
        <div key={c.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 p-3 text-sm">
          <div><b>{money(c.amount)}</b> via {c.method} <span className="text-slate-400">• Txn {c.txnId} • {fmtDate(c.at)}</span>{c.status === 'rejected' && c.reason && <div className="mt-1 text-xs text-red-600">Reason: {c.reason}</div>}</div>
          {c.status === 'pending' ? <Badge tone="amber" dot>Waiting for verification</Badge> : c.status === 'approved' ? <Badge tone="green" dot>Approved</Badge> : <Badge tone="red" dot>Rejected</Badge>}
        </div>))}</div>
    </Section>}
    {pays.length > 0 && <Section className="mt-5" title="Receipts">
      <TableWrap><THead cols={['Receipt', 'Date', 'Amount', 'Channel', '']} /><tbody>{pays.map((p) => (
        <tr key={p.id} className="border-b border-slate-100 text-sm"><td className="td font-mono text-xs">{p.id}</td><td className="td">{fmtDate(p.at)}</td><td className="td font-bold">{money(p.amount)}</td><td className="td">{p.channel}</td>
          <td className="td text-right"><button className="btn-soft !py-1" onClick={() => printReceipt({ rec: p, student: me, voucher: db.vouchers.find((x) => x.id === p.voucherId) })}><Printer size={13} />Print</button></td></tr>))}</tbody></TableWrap>
    </Section>}

    <Modal open={!!sel} onClose={() => setSel(null)} title="Pay fee online" footer={<><button className="btn-soft" onClick={() => setSel(null)}>Cancel</button><button className="btn-primary" disabled={!accounts.length} onClick={submit}>I have paid — submit</button></>}>
      <div className="space-y-4 text-sm">
        <div className="rounded-xl bg-emerald-50 p-3"><div className="text-xs text-slate-500">Amount to pay</div><div className="text-2xl font-extrabold text-emerald-800">{money(total)}</div><div className="mt-1 text-xs text-slate-500">{picked.map((v) => v.label || v.id).join(', ')}</div></div>
        {accounts.length ? <>
          <div><div className="label mb-1.5">Step 1 — send the money to one of these accounts</div>
            <div className="space-y-2">{accounts.map((a) => (
              <div key={a.id} className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 p-3"><div><div className="font-bold">{a.method}</div><div className="text-xs text-slate-500">{a.title}{a.bank ? ' • ' + a.bank : ''}</div><div className="font-mono text-base font-bold">{a.number}</div>{a.note && <div className="text-xs text-slate-400">{a.note}</div>}</div>
                <button className="btn-soft !py-1.5" onClick={() => copy(a.number, toast)}><Copy size={13} />Copy</button></div>))}</div></div>
          <div className="label">Step 2 — enter the payment details</div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Paid via" required><select className="input" value={f.method} onChange={(e) => setF({ ...f, method: e.target.value })}>{methods.map((m) => <option key={m}>{m}</option>)}</select></Field>
            <Field label="Amount paid" hint={'Max ' + money(total)}><input className="input" type="number" placeholder={String(total)} value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} /></Field>
            <Field label="Transaction ID" required><input className="input" placeholder="From the SMS / app" value={f.txnId} onChange={(e) => setF({ ...f, txnId: e.target.value })} /></Field>
            <Field label="Sender mobile / account"><input className="input" value={f.sender} onChange={(e) => setF({ ...f, sender: e.target.value })} /></Field>
          </div>
          <Field label="Note (optional)"><input className="input" value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} /></Field>
          <p className="text-xs text-slate-500">The accounts office will verify the payment and your voucher will be marked paid. You will get a receipt here.</p>
        </> : <p className="rounded-xl bg-amber-50 p-3 text-amber-800">{school.name} has not set up online payment accounts yet. Please pay at the school office.</p>}
      </div>
    </Modal>
  </>)
}
