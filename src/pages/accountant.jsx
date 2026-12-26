import OnlinePayments from './onlinepayments'
import ScanAttendance from './scanattendance'
import MyAttendance from './myattendance'
import StaffAttendance from './staffattendance'
import AccountDash from './accountdash'
import { exportReceipts } from '../lib/exports'
import { downloadWorkbook } from '../lib/excel'
import DuesReminders from '../components/DuesReminders'
import Payroll from './payroll'
import Expenses from './expenses'
import Announcements from './announcements'
import { useMemo, useState } from 'react'
import { Link, Route, useNavigate, useSearchParams } from 'react-router-dom'
import { AlertTriangle, Banknote, BellRing, CheckCircle2, Download, FileText, History, Landmark, Printer, Receipt as RcIcon, RefreshCw, Send, Wallet, MessageSquare, Search, ShieldCheck, Users, Filter } from 'lucide-react'
import { useData } from '../context/DataContext'
import { useAuth } from '../context/AuthContext'
import { Avatar, Badge, Empty, Field, Modal, PageHeader, Pager, Progress, SearchBox, Section, Stat, Tabs, TableWrap, THead, useToast } from '../components/ui'
import { ProfilePage } from './shared'
import ClassFees from './classfees'
import BulkVouchers from './bulkvouchers'
import { daysBetween, fmtDate, fmtTime, money, today, voucherStatus, cn } from '../lib/utils'
import { printReceipt, printFeeSlips } from '../lib/print'
import { school } from '../config'

const sBadge = (v) => {
  const s = voucherStatus(v)
  const late = daysBetween(v.due, today())
  return { paid: <Badge tone="green" dot>Paid Full</Badge>, critical: <Badge tone="red" dot>Critical Defaulter</Badge>, 'partial-overdue': <Badge tone="red" dot>Partial / Overdue</Badge>, overdue: <Badge tone="amber" dot>Overdue {late}d</Badge>, 'due-soon': <Badge tone="blue" dot>Due Soon</Badge>, partial: <Badge tone="blue" dot>Partial</Badge>, unpaid: <Badge tone="slate" dot>Unpaid</Badge> }[s]
}
const useLookup = () => { const { db } = useData(); return { stu: (id) => db.students.find((s) => s.id === id) || { id, name: 'Deleted student', grn: '—', cls: '—', roll: '—', father: '', phone: '' }, vch: (id) => db.vouchers.find((v) => v.id === id) } }
const monthPaid = (db) => db.payments.filter((p) => new Date(p.at).getMonth() === new Date().getMonth()).reduce((a, p) => a + p.amount, 0)

function Dashboard() {
  const { db } = useData(); const { stu } = useLookup(); const nav = useNavigate()
  const todayPays = db.payments.filter((p) => p.at.slice(0, 10) === today())
  const todayTotal = todayPays.reduce((a, p) => a + p.amount, 0)
  const open = db.vouchers.filter((v) => v.payable > v.paid && daysBetween(v.due, today()) > 0)
  const outstanding = open.reduce((a, v) => a + v.payable - v.paid, 0)
  const month = monthPaid(db)
  const TARGET = db.vouchers.filter((v) => v.issue.slice(0, 7) === today().slice(0, 7)).reduce((a, v) => a + v.payable, 0) || month || 1
  const cash = db.payments.filter((p) => p.at.slice(0, 10) === today() && p.channel === 'Cash Counter').reduce((a, p) => a + p.amount, 0)
  return (
    <>
      <PageHeader eyebrow={`Bursar Central Hub • Session ${school.session}`} title="Accountant Dashboard" subtitle="Daily school fee collection, reconciliation, and pending student dues overview."
        actions={<><button className="btn-primary" onClick={() => nav('fee-collection')}><Wallet size={16} />Collect Fee</button><button className="btn-soft" onClick={() => nav('vouchers')}><FileText size={16} />Generate Voucher</button><button className="btn-soft" onClick={() => nav('receipts')}><RcIcon size={16} />View Receipts</button></>} />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4">
        <Stat label="Today's Collection" value={money(todayTotal)} icon={Banknote} serif sub={`${todayPays.length} transactions processed today`} badge="Live" />
        <div className="card p-5"><span className="label">Monthly Collection</span><div className="mt-3 flex items-baseline justify-between"><span className="font-serif text-3xl font-bold">{money(month)}</span><span className="text-xs text-slate-500">Billed this month: {money(TARGET)}</span></div><Progress value={(month / TARGET) * 100} className="mt-3" /><div className="mt-2 text-xs font-semibold text-brand">{Math.round((month / TARGET) * 100)}% of this month's billing</div></div>
        <Stat label="Total Outstanding Fees" value={money(outstanding)} icon={AlertTriangle} tone="red" serif sub={`${open.length} students with overdue balances`} />
      </div>
      <div className="mt-5 grid gap-5 xl:grid-cols-3">
        <Section title="Recent Fee Transactions" subtitle="Verified fee receipts issued across all grade sections" className="xl:col-span-2" pad={false}>
          <TableWrap><THead cols={['Student / GRN', 'Grade', 'Amount (PKR)', 'Channel', 'Timestamp', 'Receipt ID', 'Status']} />
            <tbody>{db.payments.slice(0, 6).map((p) => { const s = stu(p.studentId); return (
              <tr key={p.id} className="border-b border-slate-100"><td className="td"><div className="font-semibold">{s?.name}</div><div className="text-xs text-slate-500">GRN-{s?.grn}</div></td><td className="td"><Badge tone="blue">{s?.cls}</Badge></td><td className="td font-semibold">{p.amount.toLocaleString()}</td><td className="td text-slate-600">{p.channel}</td><td className="td text-slate-500">{fmtDate(p.at, { month: 'short', day: 'numeric' })}, {fmtTime(p.at)}</td><td className="td font-mono text-xs">#{p.id}</td><td className="td"><Badge tone="green" dot>Paid</Badge></td></tr>) })}</tbody></TableWrap>
          <Pager page={1} pages={1} setPage={() => {}} label={`Showing ${Math.min(6, db.payments.length)} of ${db.payments.length} transactions`} />
        </Section>
        <div className="space-y-5">
          <Section title="Outstanding Dues" right={<Badge tone="red">Urgent</Badge>} subtitle={`${open.length} Pending Accounts • Total ${money(outstanding)}`}>
            <div className="space-y-3">{open.slice(0, 4).map((v) => { const s = stu(v.studentId); return (
              <div key={v.id} className="rounded-xl border border-red-100 bg-red-50/50 p-3"><div className="flex justify-between"><div><div className="font-semibold">{s?.name}</div><div className="text-xs text-red-600">Due {fmtDate(v.due, { month: 'short', day: 'numeric' })} • {daysBetween(v.due, today())}d overdue</div></div><div className="font-bold">{money(v.payable - v.paid)}</div></div>
                <div className="mt-2 text-right"><button className="btn-primary !px-3 !py-1" onClick={() => nav(`fee-collection?grn=${s.grn}`)}>Collect</button></div></div>) })}
              {!open.length && <Empty text="No overdue accounts 🎉" />}
              <Link to="dues" className="block text-center text-sm font-semibold text-brand">View All Outstanding Dues ({open.length}) →</Link></div>
          </Section>
          <Section title="Daily Cash Counter" right={<Badge tone="green" dot>Active</Badge>}>
            <div className="space-y-2 text-sm">{[['Cash collected today', money(cash)], ['Bank / digital today', money(todayTotal - cash)], ['Total today', money(todayTotal)]].map(([a, b]) => <div key={a} className="flex justify-between rounded-lg bg-blue-50/60 px-3 py-2"><span className="text-slate-500">{a}</span><b>{b}</b></div>)}</div>
          </Section>
        </div>
      </div>
    </>
  )
}

function StudentFees() {
  const { db, add } = useData(); const toast = useToast(); const nav = useNavigate(); const { user } = useAuth()
  const [sp] = useSearchParams()
  const [q, setQ] = useState(sp.get('q') || '')
  const [sel, setSel] = useState('')
  const [tab, setTab] = useState('vouchers')
  const [note, setNote] = useState('')
  const [noteOpen, setNoteOpen] = useState(false)
  const found = db.students.filter((s) => q && (s.name.toLowerCase().includes(q.toLowerCase()) || s.grn.includes(q.replace(/\D/g, '') || '@@')))
  const s = (q && found[0]) || db.students.find((x) => x.id === sel) || db.students[0]
  if (!s) return <><PageHeader eyebrow={`Institutional Ledger • Academic Session ${school.session}`} title="Student Fees Directory" /><Section><Empty text="No students yet. Add students first (Front Desk › New Admission or Principal › Students)." /></Section></>
  const vs = db.vouchers.filter((v) => v.studentId === s.id).sort((a, b) => b.issue.localeCompare(a.issue))
  const pays = db.payments.filter((p) => p.studentId === s.id)
  const payable = vs.reduce((a, v) => a + v.payable, 0), paid = vs.reduce((a, v) => a + v.paid, 0)
  const rem = payable - paid
  const sibs = db.students.filter((x) => x.phone === s.phone)
  const worst = vs.find((v) => v.payable > v.paid)
  const lateDays = worst ? Math.max(0, daysBetween(worst.due, today())) : 0
  const notes = db.notes.filter((n) => n.studentId === s.id)
  const monthly = vs[0]?.payable || 0
  return (
    <>
      <PageHeader eyebrow={`Institutional Ledger • Academic Session ${school.session}`} title="Student Fees Directory" subtitle="Individual student financial accounts, payment histories, and voucher archives." actions={<><button className="btn-tint" onClick={() => toast('Register exported')}><Download size={15} />Export Register</button><button className="btn-tint" onClick={() => nav('/accountant/reports')}><History size={15} />Audit Log</button></>} />
      <div className="card mb-5 flex flex-wrap items-center gap-3 p-3">
        <SearchBox className="min-w-[240px] flex-1" value={q} onChange={setQ} placeholder="Search by name or GRN…" />
        <select className="input !w-auto" value={s.id} onChange={(e) => { setSel(e.target.value); setQ('') }}>{db.students.map((x) => <option key={x.id} value={x.id}>{x.name} (GRN-{x.grn})</option>)}</select>
        <span className="flex items-center gap-2 text-xs text-slate-500"><span className="h-2 w-2 rounded-full bg-emerald-500" />Showing {db.students.length} enrolled accounts</span>
      </div>
      <div className="card overflow-hidden">
        <div className="bg-blue-50/70 p-5">
          <div className="flex flex-wrap items-center gap-4"><Avatar name={s.name} photo={s.photo} size={64} />
            <div className="min-w-[220px] flex-1"><div className="flex flex-wrap items-center gap-2"><h2 className="font-serif text-2xl font-bold">{s.name}</h2><Badge tone="slate">GRN: {s.grn}</Badge><Badge tone="slate">Roll #{s.roll}</Badge>{rem > 0 && lateDays > 0 && <Badge tone="red" dot>OVERDUE ({lateDays} Days)</Badge>}</div>
              <div className="mt-1 text-sm text-slate-600">Class {s.cls} • Father: {s.father} • {s.phone}</div></div>
            <div className="flex gap-2"><button className="btn-primary" onClick={() => nav(`/accountant/fee-collection?grn=${s.grn}`)}><Wallet size={15} />Collect Fee Now</button><button className="btn-soft" onClick={() => toast('Statement PDF generated')}><FileText size={15} />Statement PDF</button><button className="btn-soft" onClick={() => toast('SMS reminder sent to ' + s.father)}><MessageSquare size={15} />SMS Reminder</button></div></div>
          <div className="mt-5 grid gap-3 md:grid-cols-4">
            {[['Scheduled Monthly Fee', money(monthly), sibs.length > 1 ? `${sibs.length} siblings on file` : 'Standard schedule', ''], ['Previous Arrears', money(0), 'Carried over from earlier sessions', ''], ['Paid This Term', money(paid), `${pays.length} Transactions logged`, 'green'], ['Total Remaining Balance', money(rem), rem ? 'Outstanding' : 'Cleared', rem ? 'red' : 'green']].map(([a, b, c, t]) => (
              <div key={a} className={cn('rounded-xl border bg-white p-4', t === 'red' ? 'border-red-200 bg-red-50' : 'border-slate-200')}><div className="label">{a}</div><div className={cn('mt-2 text-2xl font-bold', t === 'red' && 'text-red-600', t === 'green' && 'text-emerald-700')}>{b}</div><div className="mt-1 text-xs text-slate-500">{c}</div></div>))}
          </div>
        </div>
        <div className="p-5">
          <Tabs value={tab} onChange={setTab} tabs={[{ value: 'vouchers', label: 'Fee Vouchers', count: vs.length }, { value: 'history', label: 'Payment History', count: pays.length }, { value: 'concess', label: 'Concessions & Waivers' }]} />
          <div className="mt-4 overflow-hidden rounded-xl border border-slate-200">
            {tab === 'vouchers' && <TableWrap><THead cols={['Voucher #', 'Billing Term', 'Issue', 'Due', 'Payable', 'Paid', 'Outstanding', 'Status', '']} /><tbody>{vs.map((v) => (
              <tr key={v.id} className={cn('border-b border-slate-100', voucherStatus(v).includes('overdue') && 'bg-red-50/40')}><td className="td font-mono text-xs font-semibold text-brand">#{v.id}</td><td className="td"><div className="font-semibold">{v.label}</div><div className="text-xs text-slate-500">{v.term}</div></td><td className="td">{fmtDate(v.issue)}</td><td className="td">{fmtDate(v.due)}</td><td className="td">{v.payable.toLocaleString()}</td><td className="td font-semibold text-emerald-700">{v.paid.toLocaleString()}</td><td className="td font-semibold text-red-600">{(v.payable - v.paid).toLocaleString()}</td><td className="td">{sBadge(v)}</td><td className="td">{v.payable > v.paid ? <button className="btn-primary !px-3 !py-1" onClick={() => nav(`/accountant/fee-collection?grn=${s.grn}&v=${v.id}`)}>Pay Now</button> : <Printer size={16} className="text-slate-400" />}</td></tr>))}</tbody></TableWrap>}
            {tab === 'history' && (pays.length ? <TableWrap><THead cols={['Receipt', 'Date', 'Amount', 'Channel', 'By', '']} /><tbody>{pays.map((p) => <tr key={p.id} className="border-b border-slate-100"><td className="td font-mono text-xs">#{p.id}</td><td className="td">{fmtDate(p.at)}</td><td className="td font-semibold">{money(p.amount)}</td><td className="td">{p.channel}</td><td className="td">{p.by}</td><td className="td"><button onClick={() => printReceipt({ rec: p, student: s, voucher: db.vouchers.find((v) => v.id === p.voucherId) })} className="text-brand"><Printer size={16} /></button></td></tr>)}</tbody></TableWrap> : <Empty text="No payments yet" />)}
            {tab === 'concess' && <div className="p-6 text-sm text-slate-600">'No concessions or waivers recorded for this student.'</div>}
          </div>
          <div className="mt-5 grid gap-5 lg:grid-cols-3">
            <div className="rounded-xl border border-slate-200 p-4"><div className="font-serif text-base font-bold">Payment Cadence</div><div className="mt-4 flex h-28 items-end gap-5">{vs.slice(0, 4).reverse().map((v) => <div key={v.id} className="flex flex-1 flex-col items-center gap-1"><div className="relative flex h-24 w-full items-end rounded bg-blue-100"><div className={cn('w-full rounded', v.paid >= v.payable ? 'bg-brand' : 'bg-red-600')} style={{ height: `${(v.paid / v.payable) * 100}%` }} /></div><span className="text-[10px] text-slate-500">{new Date(v.issue).toLocaleString('en-US', { month: 'short' })}</span></div>)}</div></div>
            <div className="rounded-xl border border-slate-200 p-4"><div className="font-serif text-base font-bold">Bursar Ledger Remarks</div><div className="mt-3 max-h-44 space-y-2 overflow-y-auto">{notes.map((n) => <div key={n.id} className="rounded-lg bg-blue-50/60 p-3 text-xs"><div className="flex justify-between text-slate-500"><span>{fmtDate(n.at)} • {n.by}</span><b className="text-brand">{n.tag}</b></div><p className="mt-1 text-slate-700">{n.text}</p></div>)}{!notes.length && <Empty text="No remarks" />}</div><button className="btn-tint mt-3 w-full" onClick={() => setNoteOpen(true)}>Add Account Note</button></div>
            <div className="rounded-xl border border-slate-200 p-4"><div className="font-serif text-base font-bold">Family Grouping & Siblings</div><div className="mt-3 space-y-2">{sibs.map((x) => { const r = db.vouchers.filter((v) => v.studentId === x.id).reduce((a, v) => a + v.payable - v.paid, 0); return <div key={x.id} className="flex items-center justify-between rounded-lg bg-blue-50/60 p-3"><div className="flex items-center gap-2"><Avatar name={x.name} photo={x.photo} size={30} /><div className="text-sm"><div className="font-semibold">{x.name}</div><div className="text-xs text-slate-500">Class {x.cls} • GRN-{x.grn}</div></div></div><b className={r ? 'text-red-600' : 'text-emerald-700'}>{r ? money(r) : 'Settled'}</b></div> })}</div></div>
          </div>
        </div>
      </div>
      <Modal open={noteOpen} onClose={() => setNoteOpen(false)} title="Add Account Note" footer={<button className="btn-primary" onClick={() => { if (!note.trim()) return; add('notes', { studentId: s.id, at: today(), by: user.name, tag: 'Remark', text: note }); setNote(''); setNoteOpen(false); toast('Note added') }}>Save note</button>}><textarea className="input min-h-[110px]" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Administrative note visible to accounting staff…" /></Modal>
    </>
  )
}

function FeeCollection() {
  const { db, collectPayment } = useData(); const { user } = useAuth(); const toast = useToast(); const [sp] = useSearchParams()
  const [grn, setGrn] = useState(sp.get('grn') || '')
  const [looked, setLooked] = useState(sp.get('grn') || '')
  const s = db.students.find((x) => x.grn === looked.replace(/\D/g, ''))
  const pending = db.vouchers.filter((v) => s && v.studentId === s.id && v.payable > v.paid)
  const [vid, setVid] = useState(sp.get('v') || '')
  const v = pending.find((x) => x.id === vid) || pending[0]
  const [amount, setAmount] = useState('')
  const [channel, setChannel] = useState('Bank Transfer')
  const [ref, setRef] = useState('')
  const [remarks, setRemarks] = useState('')
  const [ack, setAck] = useState(false)
  const [done, setDone] = useState(null)
  const due = v ? v.payable - v.paid : 0
  const amt = amount === '' ? due : Number(amount)
  const confirm = () => {
    if (!v) return toast('No pending voucher for this student')
    if (!ack) return toast('Please tick the verification acknowledgement')
    if (!(amt > 0) || amt > due) return toast('Enter a valid amount (max ' + money(due) + ')')
    if (channel !== 'Cash Desk' && !ref) return toast('Transaction reference is required')
    const rec = collectPayment({ voucherId: v.id, amount: amt, channel: channel === 'Cash Desk' ? 'Cash Counter' : channel, ref, remarks, by: user.name })
    setDone(rec); setAck(false); setAmount(''); toast(`Payment recorded: ${rec.id}`)
  }
  const chans = [['Cash Desk', Banknote], ['Bank Challan', FileText], ['Bank Transfer', Landmark], ['KuickPay / Card', Wallet]]
  const todayLog = db.payments.filter((p) => p.at.slice(0, 10) === today())
  const net = done ? done.amount : amt
  return (
    <>
      <PageHeader eyebrow="Accounts Bursar Portal • Register Desk 04" title="Fee Collection & Counter Desk" subtitle="Record student tuition fees, select voucher items, and print instant official receipts."
        actions={<><Badge tone="green" dot className="!py-2">Cash today: {money(todayLog.filter((p) => p.channel === 'Cash Counter').reduce((a, p) => a + p.amount, 0))}</Badge><Badge tone="slate" className="!py-2">Today's Log ({todayLog.length})</Badge></>} />
      <div className="grid gap-5 xl:grid-cols-[1.35fr_1fr]">
        <div className="space-y-5">
          <Section title="1. Search & Select Student" right={<Badge tone="blue">Quick Find (F2)</Badge>}>
            <div className="flex gap-2"><div className="relative flex-1"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input className="input pl-9" value={grn} onChange={(e) => setGrn(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && setLooked(grn)} placeholder="Enter GRN" /></div><button className="btn-primary" onClick={() => { setLooked(grn); setDone(null); setVid('') }}>Lookup</button></div>
            {s ? <div className="mt-4 flex items-center gap-4 rounded-xl bg-blue-50/70 p-4"><Avatar name={s.name} photo={s.photo} size={56} /><div className="flex-1"><div className="flex items-center gap-2"><span className="font-serif text-xl font-bold">{s.name}</span><Badge tone="green" dot>Enrolled</Badge></div><div className="text-sm text-slate-600">GRN: {s.grn} • Roll #{s.roll}</div><div className="text-sm text-brand">Class {s.cls}</div><div className="text-xs text-slate-500">Guardian: {s.father} ({s.phone})</div></div><div className="text-right"><div className="text-[11px] font-bold uppercase text-red-600">{pending.length} Pending Voucher</div><div className="text-2xl font-bold">{money(pending.reduce((a, x) => a + x.payable - x.paid, 0))}</div>{v && <div className="text-xs text-slate-500">Due: {fmtDate(v.due)}</div>}</div></div> : <div className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">No student found for that GRN.</div>}
          </Section>
          <Section title="2. Voucher & Counter Processing" right={<span className="font-mono text-[11px] text-slate-400">CODE: PAY-FORM-V2</span>}>
            {v ? <div className="space-y-5">
              <Field label="Select Pending Month / Challan Voucher"><select className="input" value={v.id} onChange={(e) => { setVid(e.target.value); setAmount('') }}>{pending.map((x) => <option key={x.id} value={x.id}>Voucher #{x.id} — {x.label} (PKR {(x.payable - x.paid).toLocaleString()})</option>)}</select></Field>
              <div className="overflow-hidden rounded-xl border border-slate-200"><div className="flex justify-between bg-blue-50 px-4 py-2 text-[11px] font-bold uppercase tracking-wider text-slate-500"><span>Billing Head / Breakdown</span><span>Payable Amount</span></div>{v.items.map((i) => <div key={i.head} className="flex justify-between border-t border-slate-100 px-4 py-2.5 text-sm"><span>{i.head}</span><b className="font-mono">PKR {i.amount.toLocaleString()}</b></div>)}<div className="flex justify-between border-t border-slate-100 px-4 py-2.5 text-sm text-slate-500"><span>Previous Arrears / Late Fine Penalty</span><span className="font-mono">PKR 0</span></div><div className="flex items-center justify-between bg-white px-4 py-3"><div><div className="font-bold">Total Assessed Payable</div><div className="text-xs text-slate-500">Payable on or before {fmtDate(v.due)}</div></div><b className="font-serif text-xl text-brand">{money(due)}</b></div></div>
              <div className="grid gap-4 sm:grid-cols-2"><Field label="Amount Received (PKR)" hint="Partial settlement enabled"><input className="input font-semibold" type="number" value={amount === '' ? due : amount} onChange={(e) => setAmount(e.target.value)} /></Field><Field label="Transaction Reference / Cheque #" hint="Required for digital"><input className="input" value={ref} onChange={(e) => setRef(e.target.value)} disabled={channel === 'Cash Desk'} /></Field></div>
              <div><span className="label mb-2 block">Selected Payment Channel</span><div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{chans.map(([c, Ic]) => <button key={c} onClick={() => setChannel(c)} className={cn('flex flex-col items-center gap-1 rounded-xl border-2 py-3 text-sm font-semibold transition', channel === c ? 'border-brand bg-brand text-white' : 'border-transparent bg-blue-50/70 text-slate-600 hover:bg-blue-100')}><Ic size={18} />{c}</button>)}</div></div>
              <Field label="Bursar Remarks / Counter Memo"><input className="input" value={remarks} onChange={(e) => setRemarks(e.target.value)} placeholder="Optional note" /></Field>
              <label className="flex cursor-pointer gap-3 rounded-xl bg-blue-50/70 p-4"><input type="checkbox" className="mt-1 h-4 w-4" checked={ack} onChange={(e) => setAck(e.target.checked)} /><span><span className="block font-semibold">Verification & Custody Acknowledgement</span><span className="text-xs text-slate-600">I confirm that {money(amt)} has been verified, reconciled, and credited into the school's main fee ledger.</span></span></label>
              <div className="flex gap-3"><button className="btn-primary flex-1 !py-3" onClick={confirm}><CheckCircle2 size={18} />Confirm & Record Payment ({money(amt)})</button><button className="btn-soft" onClick={() => { setAmount(''); setRemarks(''); setAck(false); setDone(null) }}>Clear Form</button></div>
            </div> : <Empty text={s ? 'All vouchers for this student are fully paid ✔' : 'Look up a student to begin.'} />}
          </Section>
        </div>
        <div className="space-y-4 xl:sticky xl:top-0 xl:self-start">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-500"><span className="flex items-center gap-2"><ShieldCheck size={14} className="text-emerald-600" />Live Counter Document</span><span className="text-emerald-600">● Syncing Real-time</span></div>
          <div className="card space-y-4 p-6">
            <div className="text-center"><span className="mx-auto mb-2 flex h-14 w-14 items-center justify-center rounded-xl bg-blue-50 text-brand"><Landmark /></span><div className="font-serif text-xl font-bold tracking-wide">{school.name.toUpperCase()}</div><div className="text-[11px] uppercase text-slate-500">Accounts & Bursar Office</div></div>
            <div className="flex justify-between rounded-lg bg-blue-50/70 p-3 text-sm"><div><div className="label">Receipt Number</div><b className="font-mono text-brand">#{done?.id || `REC-${new Date().getFullYear()}-${String(db.payments.length + 1).padStart(4, '0')}`}</b></div><div className="text-right"><div className="label">Issued On</div><b>{fmtDate(done?.at || new Date())}</b></div></div>
            {s && <div className="grid grid-cols-2 gap-3 rounded-lg bg-blue-50/70 p-3 text-sm"><div><div className="label">Student</div><b>{s.name}</b></div><div><div className="label">GRN / Roll</div><b>{s.grn} / #{s.roll}</b></div><div><div className="label">Class</div><b>{s.cls}</b></div><div><div className="label">Guardian</div><b>{s.father}</b></div></div>}
            <div className="rounded-lg bg-blue-50/70 p-3 text-sm"><div className="flex justify-between"><span className="text-slate-500">Gross Payable:</span><span className="font-mono">{money(due)}</span></div><div className="my-1 flex justify-between text-base"><b>Net Amount Paid:</b><b className="font-mono text-brand">{money(net)}</b></div><div className="flex justify-between text-slate-500"><span>Payment Mode:</span><span>{channel}{channel !== 'Cash Desk' && ref ? ` (${ref})` : ''}</span></div><div className="flex justify-between text-slate-500"><span>Outstanding Balance:</span><span className="font-mono">{money(Math.max(0, due - net))}</span></div></div>
            <div className="flex items-end justify-between"><Badge tone={done ? 'green' : 'slate'} className="!py-1.5 !text-sm"><CheckCircle2 size={14} />{done ? 'PAID' : 'DRAFT'}</Badge><div className="text-right text-sm"><div className="text-[10px] uppercase text-slate-400">Digitally signed stamp</div><b>{user.name}</b><div className="text-[11px] text-slate-500">Authorized Bursar</div></div></div>
          </div>
          <button className="btn-soft w-full !text-brand" disabled={!done} onClick={() => printReceipt({ rec: done, student: s, voucher: v || db.vouchers.find((x) => x.id === done.voucherId) })}><Printer size={16} />Print Thermal / A4 Receipt</button>
          <div className="grid grid-cols-2 gap-2"><button className="btn-soft" disabled={!done} onClick={() => printReceipt({ rec: done, student: s, voucher: db.vouchers.find((x) => x.id === done.voucherId) })}><Download size={15} />Download PDF</button><button className="btn-soft" disabled={!done} onClick={() => toast('SMS sent to ' + s.father)}><MessageSquare size={15} />SMS to Parent</button></div>
        </div>
      </div>
    </>
  )
}

function Vouchers() {
  const { db, issueVoucher } = useData(); const { stu } = useLookup(); const toast = useToast(); const nav = useNavigate()
  const [tab, setTab] = useState('all'); const [q, setQ] = useState(''); const [open, setOpen] = useState(false)
  const [slipOpen, setSlipOpen] = useState(false); const [sc, setSc] = useState({ cls: 'all', status: 'unpaid', label: 'all', copies: 'student' })
  const slipList = useMemo(() => {
    const by = {}
    db.vouchers.forEach((v) => { const s = stu(v.studentId); if (s && (sc.cls === 'all' || s.cls === sc.cls) && (sc.label === 'all' || (v.label || v.term) === sc.label) && (sc.status === 'all' || v.paid < v.payable)) (by[s.id] ||= { s, vs: [] }).vs.push(v) })
    return Object.values(by).map(({ s, vs }) => { const m = vs.length > 1; const v = m ? { id: vs.map((x) => x.id).join(' + '), label: vs.map((x) => x.label || x.term).join(' + '), due: vs.map((x) => x.due).sort()[0], payable: vs.reduce((a, x) => a + x.payable, 0), paid: vs.reduce((a, x) => a + x.paid, 0), items: vs.flatMap((x) => (x.items || []).map((i) => ({ ...i, head: `${x.label || x.term} — ${i.head}` }))) } : vs[0]; return { v, s } })
      .sort((a, b) => a.s.cls.localeCompare(b.s.cls, undefined, { numeric: true }) || (a.s.roll || 0) - (b.s.roll || 0))
  }, [db.vouchers, db.students, sc])
  const slipClasses = [...new Set(db.students.map((s) => s.cls).filter(Boolean))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true })); const slipLabels = [...new Set(db.vouchers.map((v) => v.label || v.term).filter(Boolean))]
  const hist = useMemo(() => { const out = {}; const now = new Date(); const ms = Array.from({ length: 12 }, (_, i) => { const d = new Date(now.getFullYear(), now.getMonth() - 11 + i, 1); return { k: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`, m: d.toLocaleDateString('en-GB', { month: 'short' }) } })
    db.students.forEach((s) => { const vs = db.vouchers.filter((v) => v.studentId === s.id); out[s.id] = ms.map(({ k, m }) => { const l = vs.filter((v) => String(v.issue).slice(0, 7) === k); const st = !l.length ? '' : l.every((v) => v.paid >= v.payable) ? 'paid' : l.some((v) => v.paid > 0) ? 'part' : 'due'; return { m, st } }) }); return out }, [db.students, db.vouchers])
  const [f, setF] = useState({ studentId: '', term: 'Special Challan', payable: '', due: today() })
  const list = db.vouchers.filter((v) => (tab === 'all' || (tab === 'paid' ? v.paid >= v.payable : v.paid < v.payable)) && (!q || stu(v.studentId)?.name.toLowerCase().includes(q.toLowerCase()) || v.id.toLowerCase().includes(q.toLowerCase())))
  return (
    <>
      <PageHeader eyebrow="Billing" title="Fee Vouchers" subtitle="All challans issued for the academic session." actions={<><button className="btn-soft" onClick={() => setSlipOpen(true)}><Printer size={16} />Print Fee Slips</button><button className="btn-primary" onClick={() => setOpen(true)}><FileText size={16} />Issue Special Challan</button></>} />
      <Section pad={false}><div className="flex flex-wrap items-center gap-3 p-5"><SearchBox value={q} onChange={setQ} className="w-72" placeholder="Search voucher or student…" /><Tabs value={tab} onChange={setTab} tabs={[{ value: 'all', label: 'All' }, { value: 'open', label: 'Unpaid' }, { value: 'paid', label: 'Paid' }]} /></div>
        <TableWrap><THead cols={['Voucher', 'Student', 'Cycle', 'Due', 'Payable', 'Paid', 'Status', '']} /><tbody>{list.map((v) => { const s = stu(v.studentId); return <tr key={v.id} className="border-b border-slate-100"><td className="td font-mono text-xs font-semibold text-brand">#{v.id}</td><td className="td"><div className="font-semibold">{s?.name}</div><div className="text-xs text-slate-500">Class {s?.cls}</div></td><td className="td">{v.label}</td><td className="td">{fmtDate(v.due)}</td><td className="td">{v.payable.toLocaleString()}</td><td className="td">{v.paid.toLocaleString()}</td><td className="td">{sBadge(v)}</td><td className="td">{v.payable > v.paid && <button className="btn-primary !px-3 !py-1" onClick={() => nav(`/accountant/fee-collection?grn=${s.grn}&v=${v.id}`)}>Collect</button>}</td></tr> })}</tbody></TableWrap></Section>
      <Modal open={slipOpen} onClose={() => setSlipOpen(false)} title="Print Fee Slips" footer={<button className="btn-primary" disabled={!slipList.length} onClick={() => { if (!printFeeSlips(slipList, hist, { single: sc.copies === 'student' })) toast('Allow pop-ups to print'); else setSlipOpen(false) }}><Printer size={15} />Print {slipList.length} slip(s)</button>}>
        <div className="space-y-4"><Field label="Class"><select className="input" value={sc.cls} onChange={(e) => setSc({ ...sc, cls: e.target.value })}><option value="all">All classes</option>{slipClasses.map((c) => <option key={c}>{c}</option>)}</select></Field>
          <Field label="Fee period / purpose"><select className="input" value={sc.label} onChange={(e) => setSc({ ...sc, label: e.target.value })}><option value="all">All</option>{slipLabels.map((l) => <option key={l}>{l}</option>)}</select></Field>
          <Field label="Which vouchers"><select className="input" value={sc.status} onChange={(e) => setSc({ ...sc, status: e.target.value })}><option value="unpaid">Unpaid / partly paid only</option><option value="all">All (including paid)</option></select></Field>
          <Field label="Slip layout"><select className="input" value={sc.copies} onChange={(e) => setSc({ ...sc, copies: e.target.value })}><option value="student">Student slip only — 3 students per page</option><option value="three">Bank + School + Parent copies — 1 student per page</option></select></Field>
          <p className="text-xs text-slate-500">Each student gets one slip (several unpaid vouchers are combined into one total). Sorted by class and roll number. Set the late fee and bank details in Super Admin › System Settings.</p></div>
      </Modal>
      <Modal open={open} onClose={() => setOpen(false)} title="Issue Special Challan" footer={<button className="btn-primary" onClick={() => { if (!f.studentId) return toast('Select a student'); if (!(Number(f.payable) > 0)) return toast('Enter amount'); issueVoucher({ ...f, label: f.term }); setOpen(false); toast('Challan issued') }}>Issue</button>}>
        <div className="grid gap-4 sm:grid-cols-2"><Field label="Student"><select className="input" value={f.studentId} onChange={(e) => setF({ ...f, studentId: e.target.value })}><option value="">Select student…</option>{db.students.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></Field><Field label="Purpose"><input className="input" value={f.term} onChange={(e) => setF({ ...f, term: e.target.value })} /></Field><Field label="Amount (PKR)"><input className="input" type="number" value={f.payable} onChange={(e) => setF({ ...f, payable: e.target.value })} /></Field><Field label="Due date"><input className="input" type="date" value={f.due} onChange={(e) => setF({ ...f, due: e.target.value })} /></Field></div>
      </Modal>
    </>
  )
}

function Receipts() {
  const { db } = useData(); const { stu, vch } = useLookup(); const [q, setQ] = useState('')
  const list = db.payments.filter((p) => !q || p.id.toLowerCase().includes(q.toLowerCase()) || stu(p.studentId)?.name.toLowerCase().includes(q.toLowerCase()))
  return (
    <>
      <PageHeader eyebrow="Records" title="Payment Receipts" subtitle="Official receipts issued by the accounts office." actions={<button className="btn-soft" disabled={!list.length} onClick={() => exportReceipts(list, stu).catch((e) => alert('Export failed: ' + e.message))}><Download size={15} />Export Excel</button>} />
      <Section pad={false}><div className="p-5"><SearchBox value={q} onChange={setQ} className="max-w-sm" placeholder="Search receipt or student…" /></div>
        <TableWrap><THead cols={['Receipt', 'Student', 'Amount', 'Channel', 'Date', 'Received by', '']} /><tbody>{list.map((p) => { const s = stu(p.studentId); return <tr key={p.id} className="border-b border-slate-100"><td className="td font-mono text-xs font-semibold">#{p.id}</td><td className="td"><div className="font-semibold">{s?.name}</div><div className="text-xs text-slate-500">GRN-{s?.grn}</div></td><td className="td font-semibold">{money(p.amount)}</td><td className="td">{p.channel}</td><td className="td">{fmtDate(p.at)} {fmtTime(p.at)}</td><td className="td">{p.by}</td><td className="td"><button className="btn-tint !px-3 !py-1" onClick={() => printReceipt({ rec: p, student: s, voucher: vch(p.voucherId) })}><Printer size={14} />Print</button></td></tr> })}</tbody></TableWrap></Section>
    </>
  )
}

function Dues() {
  const { db } = useData(); const { stu } = useLookup(); const toast = useToast(); const nav = useNavigate()
  const [bracket, setBracket] = useState('all'); const [q, setQ] = useState(''); const [page, setPage] = useState(1)
  const open = db.vouchers.filter((v) => v.payable > v.paid && daysBetween(v.due, today()) > -5)
  const late = (v) => daysBetween(v.due, today())
  const total = open.reduce((a, v) => a + v.payable - v.paid, 0)
  const od = open.filter((v) => late(v) > 0)
  const b1 = od.filter((v) => late(v) <= 10).length, b2 = od.filter((v) => late(v) > 10 && late(v) <= 30).length, b3 = od.filter((v) => late(v) > 30).length
  const crit = od.filter((v) => late(v) > 30)
  const rows = open.filter((v) => (bracket === 'all' ? late(v) > -5 : bracket === '1' ? late(v) > 0 && late(v) <= 10 : bracket === '2' ? late(v) > 10 && late(v) <= 30 : late(v) > 30) && (!q || stu(v.studentId)?.name.toLowerCase().includes(q.toLowerCase())))
  const per = 6, pages = Math.max(1, Math.ceil(rows.length / per))
  const tot = Math.max(1, b1 + b2 + b3)
  const exportDefaulters = async () => {
    const list = open
    if (!list.length) return toast('No outstanding vouchers to export')
    const byCls = {}
    list.forEach((v) => {
      const s = stu(v.studentId) || {}; const cls = s.cls || 'Unknown'
      ;(byCls[cls] = byCls[cls] || []).push({ roll: s.roll ?? '', grn: s.grn || '', name: s.name || 'Deleted student', father: s.father || '', phone: s.phone || '', voucher: v.id, label: v.label || '', due: v.due || '', late: Math.max(0, late(v)), billed: v.payable, paid: v.paid || 0, bal: v.payable - (v.paid || 0), status: late(v) > 30 ? 'Critical' : late(v) > 0 ? 'Overdue' : 'Due soon' })
    })
    const cols = [{ header: 'Roll', key: 'roll', width: 7, align: 'center' }, { header: 'GRN', key: 'grn', width: 11 }, { header: 'Student', key: 'name', width: 26 }, { header: 'Father / Guardian', key: 'father', width: 24 }, { header: 'Phone', key: 'phone', width: 15 }, { header: 'Voucher', key: 'voucher', width: 12 }, { header: 'Fee for', key: 'label', width: 22 }, { header: 'Due date', key: 'due', width: 12, align: 'center' }, { header: 'Days late', key: 'late', width: 10, align: 'center', flag: (r) => r.late > 0 }, { header: 'Billed', key: 'billed', width: 12, money: true }, { header: 'Paid', key: 'paid', width: 12, money: true }, { header: 'Balance', key: 'bal', width: 13, money: true }, { header: 'Status', key: 'status', width: 12, align: 'center' }]
    const keys = Object.keys(byCls).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
    const sum = keys.map((k) => ({ cls: k, students: new Set(byCls[k].map((r) => r.grn || r.name)).size, vouchers: byCls[k].length, overdue: byCls[k].filter((r) => r.late > 0).length, billed: byCls[k].reduce((a, r) => a + r.billed, 0), paid: byCls[k].reduce((a, r) => a + r.paid, 0), bal: byCls[k].reduce((a, r) => a + r.bal, 0) }))
    const stamp = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
    const sheets = [{ name: 'Summary', title: 'Outstanding fees — class-wise summary', subtitle: `${school.term} • Generated ${stamp}`, columns: [{ header: 'Class', key: 'cls', width: 14 }, { header: 'Students', key: 'students', width: 11, align: 'center' }, { header: 'Vouchers', key: 'vouchers', width: 11, align: 'center' }, { header: 'Overdue', key: 'overdue', width: 11, align: 'center' }, { header: 'Billed', key: 'billed', width: 14, money: true }, { header: 'Paid', key: 'paid', width: 14, money: true }, { header: 'Balance due', key: 'bal', width: 15, money: true }], rows: sum, totals: { cls: 'TOTAL', students: 'sum', vouchers: 'sum', overdue: 'sum', billed: 'sum', paid: 'sum', bal: 'sum' } },
      ...keys.map((k) => ({ name: 'Class ' + k, title: `Class ${k} — outstanding fee vouchers`, subtitle: `${school.term} • Generated ${stamp} • ${byCls[k].length} voucher(s)`, columns: cols, rows: byCls[k].sort((a, b) => Number(a.roll) - Number(b.roll)), totals: { name: 'TOTAL', billed: 'sum', paid: 'sum', bal: 'sum' } }))]
    try { await downloadWorkbook(`Defaulters ${new Date().toISOString().slice(0, 10)}.xlsx`, sheets, { sub: 'Outstanding Fees & Defaulters' }); toast('Excel downloaded — one sheet per class') } catch (e) { toast('Export failed: ' + e.message) }
  }
  return (
    <>
      <PageHeader eyebrow={`Institutional Recovery Desk • ${school.term} Defaulters Ledger`} title="Outstanding Fees & Defaulters" subtitle="Monitor unpaid tuition vouchers, aging receivables across scholastic levels, and trigger instant WhatsApp/SMS recovery dispatches to verified guardians."
        actions={<><DuesReminders /><button className="btn-soft" onClick={exportDefaulters}><Download size={15} />Export Defaulters</button><button className="btn-primary" onClick={() => nav('/accountant/reports')}><ShieldCheck size={15} />Audit Reconciliation</button></>} />
      <div className="grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-4">
        <Stat label="Total Overdue Amount" value={money(total)} icon={Wallet} sub="Across all overdue vouchers" />
        <Stat label="Overdue Accounts" value={`${od.length} Students`} icon={Users} sub={`Enrollment base: ${db.students.length}`} />
        <Stat label="30+ Days Overdue (Critical)" value={money(crit.reduce((a, v) => a + v.payable - v.paid, 0))} icon={AlertTriangle} tone="red" sub={`${crit.length} students • Requires Bursar Action`} />
        <Stat label="Total Billed (all vouchers)" value={money(db.vouchers.reduce((a, v) => a + v.payable, 0))} icon={MessageSquare} tone="green" sub={`${db.vouchers.length} vouchers issued`} />
      </div>
      <div className="card mt-5 flex flex-wrap items-center gap-5 p-4"><div><div className="font-semibold">Defaulter Bracket Distribution</div><div className="text-xs text-slate-500">Aging composition of outstanding ledger</div></div><div className="flex h-2 min-w-[240px] flex-1 overflow-hidden rounded-full"><div className="bg-slate-500" style={{ width: (b1 / tot) * 100 + '%' }} /><div className="bg-amber-500" style={{ width: (b2 / tot) * 100 + '%' }} /><div className="bg-red-600" style={{ width: (b3 / tot) * 100 + '%' }} /></div><div className="flex gap-4 text-xs"><span>● 1–10 Days ({b1})</span><span className="text-amber-600">● 11–30 Days ({b2})</span><span className="text-red-600">● 30+ Critical ({b3})</span></div></div>
      <Section pad={false} className="mt-5">
        <div className="flex flex-wrap items-center gap-3 p-4"><SearchBox className="w-72" value={q} onChange={setQ} placeholder="Search by student name…" /><Tabs value={bracket} onChange={(v) => { setBracket(v); setPage(1) }} tabs={[{ value: 'all', label: 'All Overdue' }, { value: '1', label: '1–10 Days' }, { value: '2', label: '11–30 Days' }, { value: '3', label: '30+ Days Critical' }]} /></div>
        <TableWrap><THead cols={['Student & Roll', 'Class', 'Parent / Contact', 'Outstanding', 'Aging & Due Date', 'Last Settled', 'Status', 'Actions']} /><tbody>{rows.slice((page - 1) * per, page * per).map((v) => { const s = stu(v.studentId); const l = late(v); const last = db.payments.find((p) => p.studentId === s.id); return (
          <tr key={v.id} className="border-b border-slate-100"><td className="td"><div className="flex items-center gap-3"><Avatar name={s.name} photo={s.photo} size={34} tone={l > 30 ? 'red' : 'blue'} /><div><div className={cn('font-semibold', l > 30 && 'text-red-600')}>{s.name}</div><div className="text-xs text-slate-500">GRN-{s.grn} • Roll #{s.roll}</div></div></div></td><td className="td"><Badge tone="blue">Class {s.cls}</Badge></td><td className="td"><div>{s.father}</div><div className="text-xs text-brand">{s.phone}</div></td><td className="td"><div className={cn('font-bold', l > 30 && 'text-red-600')}>{money(v.payable - v.paid)}</div><div className="text-xs text-slate-500">Voucher #{v.id.slice(-4)}</div></td><td className="td"><div>{fmtDate(v.due)}</div><div className={cn('text-xs', l > 0 ? 'text-red-600' : 'text-slate-500')}>{l > 0 ? `${l} days overdue` : l === 0 ? 'Due today' : `Due in ${-l} days`}</div></td><td className="td">{last ? <><div>{money(last.amount)}</div><div className="text-xs text-slate-500">Paid {fmtDate(last.at, { month: 'short', day: 'numeric' })}</div></> : '—'}</td><td className="td">{sBadge(v)}</td><td className="td"><div className="flex items-center gap-2"><button className={cn('!px-3 !py-1', l > 30 ? 'btn-danger' : 'btn-primary')} onClick={() => nav(`/accountant/fee-collection?grn=${s.grn}&v=${v.id}`)}>Collect Fee</button><button className="text-slate-400 hover:text-brand" onClick={() => toast('Reminder sent to ' + s.father)}>{l > 30 ? <BellRing size={17} className="text-red-500" /> : <MessageSquare size={17} />}</button></div></td></tr>) })}</tbody></TableWrap>
        {!rows.length && <Empty text="No accounts in this bracket." />}
        <Pager page={page} pages={pages} setPage={setPage} label={`Showing ${rows.length ? (page - 1) * per + 1 : 0}–${Math.min(page * per, rows.length)} of ${rows.length} defaulters`} />
      </Section>
    </>
  )
}

function Reports() {
  const { db } = useData(); const { stu } = useLookup()
  const byCh = {}; db.payments.forEach((p) => (byCh[p.channel] = (byCh[p.channel] || 0) + p.amount))
  const byCls = {}; db.vouchers.forEach((v) => { const c = stu(v.studentId)?.cls || '—'; byCls[c] ||= { b: 0, p: 0 }; byCls[c].b += v.payable; byCls[c].p += v.paid })
  const max = Math.max(1, ...Object.values(byCh))
  return (
    <>
      <PageHeader eyebrow="Analytics" title="Reports" subtitle="Collection summaries by channel and by class." />
      <div className="grid gap-5 lg:grid-cols-2">
        <Section title="Collection by Channel">{Object.entries(byCh).map(([k, v]) => <div key={k} className="mb-3"><div className="mb-1 flex justify-between text-sm"><span>{k}</span><b>{money(v)}</b></div><Progress value={(v / max) * 100} /></div>)}</Section>
        <Section title="Billed vs Collected by Class">{Object.entries(byCls).map(([k, v]) => <div key={k} className="mb-3"><div className="mb-1 flex justify-between text-sm"><span>Class {k}</span><span><b>{money(v.p)}</b> / {money(v.b)}</span></div><Progress value={(v.p / v.b) * 100} tone={v.p / v.b < 0.5 ? 'red' : 'green'} /></div>)}</Section>
      </div>
    </>
  )
}

export default function Accountant() {
  return (<><Route path="my-attendance" element={<MyAttendance />} /><Route path="announcements" element={<Announcements />} /><Route index element={<AccountDash />} /><Route path="student-fees" element={<StudentFees />} /><Route path="fee-collection" element={<FeeCollection />} /><Route path="class-fees" element={<ClassFees />} /><Route path="generate" element={<BulkVouchers />} /><Route path="vouchers" element={<Vouchers />} /><Route path="receipts" element={<Receipts />} /><Route path="dues" element={<Dues />} /><Route path="online-payments" element={<OnlinePayments />} /><Route path="payroll" element={<Payroll />} /><Route path="expenses" element={<Expenses />} /><Route path="reports" element={<Reports />} /><Route path="profile" element={<ProfilePage />} /></>)
}
