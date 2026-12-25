import { useMemo, useState } from 'react'
import { AlertTriangle, Check, MessageSquare, Printer, X } from 'lucide-react'
import { useData } from '../context/DataContext'
import { useAuth } from '../context/AuthContext'
import { Avatar, Badge, Empty, Field, Modal, PageHeader, Section, Tabs, TableWrap, THead, useToast } from '../components/ui'
import { printReceipt } from '../lib/print'
import { waLink } from '../lib/whatsapp'
import { fmtDate, money } from '../lib/utils'
import { school } from '../config'

export default function OnlinePayments() {
  const { db, approveClaim, rejectClaim } = useData(); const { user } = useAuth(); const toast = useToast()
  const [tab, setTab] = useState('pending'); const [ap, setAp] = useState(null); const [rj, setRj] = useState(null)
  const [amt, setAmt] = useState(''); const [ok, setOk] = useState(false); const [reason, setReason] = useState('')
  const stu = (id) => db.students.find((s) => s.id === id)
  const list = useMemo(() => db.claims.filter((c) => c.status === tab).sort((a, b) => String(b.at).localeCompare(String(a.at))), [db.claims, tab])
  const count = (s) => db.claims.filter((c) => c.status === s).length
  const dueOf = (c) => (c.voucherIds || []).reduce((a, id) => { const v = db.vouchers.find((x) => x.id === id); return a + (v ? v.payable - v.paid : 0) }, 0)
  const dup = (c) => db.claims.some((x) => x.id !== c.id && x.status !== 'rejected' && String(x.txnId).toLowerCase() === String(c.txnId).toLowerCase())

  const openApprove = (c) => { setAp(c); setAmt(String(Math.min(Number(c.amount), dueOf(c)))); setOk(false) }
  const doApprove = () => {
    const a = Number(amt); const max = dueOf(ap)
    if (!ok) return toast('Please confirm you verified the payment in the account')
    if (!(a > 0) || a > max) return toast(max ? 'Amount must be between 1 and ' + money(max) : 'These vouchers are already fully paid')
    const recs = approveClaim(ap, a, user.name); setAp(null); toast(`Approved — receipt ${recs.map((r) => r.id).join(', ')}`)
  }
  const doReject = () => { if (!reason.trim()) return toast('Write a short reason for the parent'); rejectClaim(rj.id, reason.trim(), user.name); setRj(null); setReason(''); toast('Rejected') }
  const wa = (c) => { const s = stu(c.studentId) || {}; const t = c.status === 'approved' ? `Assalam o Alaikum. Your fee payment of ${money(c.approvedAmount ?? c.amount)} for ${s.name} has been received and verified. Thank you. — ${school.name}` : `Assalam o Alaikum. Your online fee payment (Txn ${c.txnId}) for ${s.name} could not be verified. Reason: ${c.reason || '—'}. Please contact the school office. — ${school.name}`; const l = waLink(s.phone, t); if (l) window.open(l, '_blank'); else toast('No valid phone number on the student record') }

  return (<>
    <PageHeader eyebrow="Accounts" title="Online Payments" subtitle="Parents pay by JazzCash / Easypaisa / bank and submit the transaction ID. Check it in your account, then approve." />
    <div className="mb-4"><Tabs value={tab} onChange={setTab} tabs={[{ value: 'pending', label: `Pending (${count('pending')})` }, { value: 'approved', label: 'Approved' }, { value: 'rejected', label: 'Rejected' }]} /></div>
    <Section>
      {list.length ? <TableWrap><THead cols={['Student', 'Amount', 'Method', 'Transaction', 'Submitted', tab === 'pending' ? 'Actions' : 'Result']} /><tbody>{list.map((c) => { const s = stu(c.studentId) || {}; return (
        <tr key={c.id} className="border-b border-slate-100 align-top text-sm">
          <td className="td"><div className="flex items-center gap-2"><Avatar name={s.name || '?'} photo={s.photo} size={32} /><div><div className="font-bold">{s.name || 'Deleted student'}</div><div className="text-xs text-slate-500">{s.cls} • GRN {s.grn}</div></div></div></td>
          <td className="td font-bold">{money(c.amount)}<div className="text-xs font-normal text-slate-400">Due {money(dueOf(c))}</div></td>
          <td className="td">{c.method}</td>
          <td className="td"><div className="font-mono text-xs">{c.txnId}</div>{c.sender && <div className="text-xs text-slate-500">From {c.sender}</div>}{c.note && <div className="text-xs text-slate-400">“{c.note}”</div>}{dup(c) && <Badge tone="red" className="mt-1"><AlertTriangle size={11} />Duplicate ID</Badge>}</td>
          <td className="td text-xs text-slate-500">{fmtDate(c.at)}</td>
          <td className="td">{tab === 'pending' ? <div className="flex gap-2"><button className="btn-primary !py-1.5" onClick={() => openApprove(c)}><Check size={14} />Approve</button><button className="btn-soft !py-1.5 !text-red-600" onClick={() => { setRj(c); setReason('') }}><X size={14} />Reject</button></div>
            : <div className="space-y-1 text-xs">{c.status === 'approved' ? <Badge tone="green" dot>{money(c.approvedAmount)} • {(c.receiptIds || []).join(', ')}</Badge> : <div className="text-red-600">{c.reason}</div>}<div className="text-slate-400">By {c.reviewedBy}</div>
              <div className="flex gap-1.5"><button className="btn-soft !py-1" onClick={() => wa(c)}><MessageSquare size={12} />WhatsApp</button>{c.status === 'approved' && (c.receiptIds || []).slice(0, 1).map((id) => { const r = db.payments.find((p) => p.id === id); return r && <button key={id} className="btn-soft !py-1" onClick={() => printReceipt({ rec: r, student: s, voucher: db.vouchers.find((x) => x.id === r.voucherId) })}><Printer size={12} />Receipt</button> })}</div></div>}</td>
        </tr>) })}</tbody></TableWrap> : <Empty text={tab === 'pending' ? 'No payments waiting for verification.' : 'Nothing here yet.'} />}
    </Section>

    <Modal open={!!ap} onClose={() => setAp(null)} title="Approve payment" footer={<><button className="btn-soft" onClick={() => setAp(null)}>Cancel</button><button className="btn-primary" onClick={doApprove}>Approve &amp; record</button></>}>
      {ap && <div className="space-y-3 text-sm">
        <div className="rounded-xl bg-slate-50 p-3"><b>{stu(ap.studentId)?.name}</b> claims <b>{money(ap.amount)}</b> via {ap.method}<div className="font-mono text-xs">Txn {ap.txnId}{ap.sender ? ' • from ' + ap.sender : ''}</div></div>
        <Field label="Amount received (record this)" hint={'Voucher balance ' + money(dueOf(ap))}><input className="input" type="number" value={amt} onChange={(e) => setAmt(e.target.value)} /></Field>
        <label className="flex items-start gap-2 text-xs"><input type="checkbox" className="mt-0.5" checked={ok} onChange={(e) => setOk(e.target.checked)} />I checked this transaction ID and amount in our {ap.method} / bank account.</label>
      </div>}
    </Modal>
    <Modal open={!!rj} onClose={() => setRj(null)} title="Reject payment" footer={<><button className="btn-soft" onClick={() => setRj(null)}>Cancel</button><button className="btn-primary" onClick={doReject}>Reject</button></>}>
      <Field label="Reason (the parent will see this)" required><input className="input" placeholder="e.g. Transaction ID not found in our account" value={reason} onChange={(e) => setReason(e.target.value)} /></Field>
    </Modal>
  </>)
}
