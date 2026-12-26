import { useCallback, useEffect, useState } from 'react'
import { LogIn, LogOut, QrCode, X } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { Badge, Empty, PageHeader, Section, TableWrap, THead, useToast } from '../components/ui'
import QrScanner, { beep } from '../components/QrScanner'
import { ScanResult } from './staffscan'
import { hhmm, markStaffScan, staffTokenFrom } from '../lib/staffscan'
import { fmtDate, today } from '../lib/utils'

export const STATUS = { P: ['Present', 'green'], L: ['Late', 'amber'], A: ['Absent', 'red'], V: ['Leave', 'blue'] }
const hours = (r) => (r.check_in && r.check_out ? ((new Date(r.check_out) - new Date(r.check_in)) / 36e5).toFixed(1) + ' h' : '—')

// Staff (teacher / accountant / front desk / principal): scan the school QR to check in and out, and see own history.
export default function MyAttendance() {
  const { user } = useAuth(); const toast = useToast()
  const [rows, setRows] = useState([]); const [scan, setScan] = useState(false); const [res, setRes] = useState(null); const [busy, setBusy] = useState(false); const [err, setErr] = useState('')
  const load = useCallback(async () => {
    const { data, error } = await supabase.from('staff_attendance').select('*').eq('uid', user.uid).order('date', { ascending: false }).limit(62)
    if (error) setErr(/staff_attendance/.test(error.message) ? 'Staff attendance is not set up yet. Ask the administrator to run the latest schema.sql.' : error.message); else { setErr(''); setRows(data || []) }
  }, [user.uid])
  useEffect(() => { load() }, [load])
  const onScan = async (text) => {
    const t = staffTokenFrom(text); if (!t) { beep(false); return toast('This is not the school attendance QR') }
    if (busy) return; setBusy(true); const r = await markStaffScan(t); setBusy(false); beep(!!r.ok); setRes(r); setScan(false); load()
  }
  const td = rows.find((r) => r.date === today()); const month = today().slice(0, 7); const mrows = rows.filter((r) => r.date.startsWith(month))
  const cnt = (s) => mrows.filter((r) => r.status === s).length
  return (
    <>
      <PageHeader serif={false} eyebrow="Staff" title="My Attendance" subtitle="Scan the school QR when you arrive and again when you leave." actions={<button className="btn-primary" onClick={() => { setRes(null); setScan(!scan) }}>{scan ? <><X size={15} />Close camera</> : <><QrCode size={15} />Scan school QR</>}</button>} />
      {err && <div className="mb-4 rounded-xl bg-amber-50 p-4 text-sm text-amber-800">{err}</div>}
      {scan && <div className="mx-auto mb-5 max-w-sm"><QrScanner onScan={onScan} paused={busy} /><p className="mt-2 text-center text-xs text-slate-500">Point the camera at the QR displayed at school.</p></div>}
      {res && <div className="mx-auto mb-5 max-w-sm"><ScanResult r={res} /></div>}
      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        <div className="card flex items-center gap-3 p-4"><span className="grid h-11 w-11 place-items-center rounded-xl bg-emerald-50 text-emerald-700"><LogIn size={20} /></span><div><div className="text-[11px] font-semibold uppercase text-slate-400">Today — arrival</div><div className="text-xl font-extrabold">{td ? hhmm(td.check_in) : 'Not yet'}</div>{td && <Badge tone={STATUS[td.status]?.[1] || 'slate'}>{STATUS[td.status]?.[0] || td.status}</Badge>}</div></div>
        <div className="card flex items-center gap-3 p-4"><span className="grid h-11 w-11 place-items-center rounded-xl bg-indigo-50 text-indigo-600"><LogOut size={20} /></span><div><div className="text-[11px] font-semibold uppercase text-slate-400">Today — departure</div><div className="text-xl font-extrabold">{td?.check_out ? hhmm(td.check_out) : '—'}</div></div></div>
        <div className="card p-4"><div className="text-[11px] font-semibold uppercase text-slate-400">This month</div><div className="mt-1 flex gap-4 text-sm"><span><b className="text-lg text-emerald-600">{cnt('P')}</b> present</span><span><b className="text-lg text-amber-600">{cnt('L')}</b> late</span><span><b className="text-lg text-red-600">{cnt('A')}</b> absent</span><span><b className="text-lg text-indigo-600">{cnt('V')}</b> leave</span></div></div>
      </div>
      <Section title="Recent days" pad={false}>{rows.length ? <TableWrap><THead cols={['Date', 'Status', 'Arrival', 'Departure', 'Hours', 'Note']} /><tbody>{rows.map((r) => <tr key={r.id} className="border-b border-slate-100"><td className="td font-semibold">{fmtDate(r.date)}</td><td className="td"><Badge tone={STATUS[r.status]?.[1] || 'slate'}>{STATUS[r.status]?.[0] || r.status}</Badge></td><td className="td">{hhmm(r.check_in)}</td><td className="td">{hhmm(r.check_out)}</td><td className="td">{hours(r)}</td><td className="td text-xs text-slate-500">{r.note}{r.by && r.by !== 'scan' ? ` (edited by ${r.by})` : ''}</td></tr>)}</tbody></TableWrap> : <Empty text="No attendance recorded yet." />}</Section>
    </>
  )
}
