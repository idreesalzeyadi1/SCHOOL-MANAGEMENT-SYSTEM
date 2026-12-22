import { useState } from 'react'
import { Check, Eye, X } from 'lucide-react'
import { useData } from '../context/DataContext'
import { useAuth } from '../context/AuthContext'
import { Badge, Empty, Field, Modal, PageHeader, Section, TableWrap, THead, Tabs, useToast } from '../components/ui'
import StudentForm from '../components/StudentForm'
import { fmtDate } from '../lib/utils'

const stateOf = (a) => a.status || 'approved'
const TONE = { pending: 'amber', approved: 'green', rejected: 'red' }

// Admission requests raised by the Front Desk. Principal / Super Admin review, edit, then approve (student is created) or reject.
export default function AdmissionRequests({ bare }) {
  const { db, patch } = useData(); const { user } = useAuth(); const toast = useToast()
  const [tab, setTab] = useState('pending'); const [sel, setSel] = useState(null); const [rej, setRej] = useState(null); const [why, setWhy] = useState('')
  const all = [...db.admissions].sort((a, b) => String(b.at).localeCompare(String(a.at)))
  const rows = all.filter((a) => stateOf(a) === tab)
  const count = (s) => all.filter((a) => stateOf(a) === s).length
  const approve = (a) => (id) => {
    patch('admissions', a.id, { status: 'approved', studentId: id, reviewedBy: user.name, reviewedAt: new Date().toISOString() })
    if (a.fromEnquiry) patch('enquiries', a.fromEnquiry, { status: 'Admitted', followNote: 'Admission approved' })
  }
  const reject = () => {
    patch('admissions', rej.id, { status: 'rejected', reason: why, reviewedBy: user.name, reviewedAt: new Date().toISOString() })
    if (rej.fromEnquiry) patch('enquiries', rej.fromEnquiry, { status: 'Rejected', followNote: why || 'Admission rejected' })
    toast('Request rejected'); setRej(null); setWhy('')
  }
  return (
    <>
      {!bare && <PageHeader serif={false} eyebrow="School Operations" title="Admission Requests" subtitle="Requests raised by the front desk. Review or edit the details, then approve to admit the student." />}
      <Section pad={false} title={bare ? 'Admission requests' : undefined} subtitle={bare ? 'Raised by the front desk — approve to admit.' : undefined}>
        <div className="p-4"><Tabs value={tab} onChange={setTab} tabs={[['pending', 'Pending'], ['approved', 'Approved'], ['rejected', 'Rejected']].map(([value, label]) => ({ value, label: `${label} (${count(value)})` }))} /></div>
        {rows.length ? <TableWrap><THead cols={['Student', 'Class', 'Guardian', 'Requested by', 'Date', 'Status', '']} /><tbody>{rows.map((a) => (
          <tr key={a.id} className="border-b border-slate-100">
            <td className="td"><b>{a.name}</b><div className="text-xs text-slate-500">{a.gender} {a.dob ? '• ' + fmtDate(a.dob) : ''}</div></td>
            <td className="td"><Badge tone="blue">{a.cls}</Badge></td>
            <td className="td text-sm">{a.father}<div className="font-mono text-xs text-slate-500">{a.phone}</div></td>
            <td className="td text-xs">{a.requestedBy || '—'}</td>
            <td className="td text-xs">{fmtDate(a.at)}</td>
            <td className="td"><Badge tone={TONE[stateOf(a)]} dot>{stateOf(a)}</Badge>{a.reason && <div className="mt-1 text-xs text-slate-500">{a.reason}</div>}</td>
            <td className="td">{stateOf(a) === 'pending' ? <div className="flex gap-2"><button className="btn-primary !py-1.5" onClick={() => setSel(a)}><Check size={13} />Review & approve</button><button className="btn-soft !py-1.5" onClick={() => setRej(a)}><X size={13} />Reject</button></div> : <span className="text-xs text-slate-400">{a.reviewedBy ? 'by ' + a.reviewedBy : ''}</span>}</td>
          </tr>))}</tbody></TableWrap> : <Empty text={`No ${tab} admission requests.`} />}
      </Section>
      <StudentForm open={!!sel} onClose={() => setSel(null)} title="Review admission request" initial={sel ? { name: sel.name, gender: sel.gender || 'Male', dob: sel.dob || '', cls: sel.cls, father: sel.father || '', phone: sel.phone || '', address: sel.address || '', photo: sel.photo || '' } : undefined} onAdmitted={sel ? approve(sel) : undefined} />
      <Modal open={!!rej} onClose={() => setRej(null)} title="Reject admission request" footer={<><button className="btn-soft" onClick={() => setRej(null)}>Cancel</button><button className="btn-primary" onClick={reject}>Reject request</button></>}>
        <Field label="Reason (shown to the front desk)"><input className="input" value={why} onChange={(e) => setWhy(e.target.value)} placeholder="e.g. Seats full / documents missing" /></Field>
      </Modal>
    </>
  )
}
