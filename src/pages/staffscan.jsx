import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { AlertTriangle, CheckCircle2, Clock, LogIn, LogOut } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { Logo } from '../components/ui'
import { school } from '../config'
import { hhmm, markStaffScan } from '../lib/staffscan'

export function ScanResult({ r }) {
  if (!r) return <div className="py-8 text-center text-slate-500">Marking attendance…</div>
  const bad = !r.ok
  const Icon = bad ? AlertTriangle : r.action === 'out' ? LogOut : r.action === 'already_in' ? Clock : r.late ? Clock : CheckCircle2
  const tone = bad ? 'bg-red-50 text-red-700' : r.late ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-emerald-700'
  const title = bad ? 'Could not mark attendance' : r.action === 'out' ? 'Checked out' : r.action === 'already_in' ? 'Already checked in' : r.late ? 'Checked in — late' : 'Checked in'
  return <div className={`rounded-2xl p-6 text-center ${tone}`}><Icon size={44} className="mx-auto" /><div className="mt-3 text-xl font-extrabold">{title}</div>
    {bad ? <p className="mt-2 text-sm">{r.error}</p> : <><div className="mt-1 text-sm font-semibold">{r.name}</div><div className="mt-2 text-3xl font-extrabold">{hhmm(r.time)}</div>{r.action === 'out' && r.in && <div className="mt-1 text-xs">Arrived at {hhmm(r.in)}</div>}{r.action === 'already_in' && <div className="mt-1 text-xs">Scan again later when you leave.</div>}</>}</div>
}

// Opened by scanning the school's staff QR with any phone camera: records check-in / check-out for the signed-in account.
export default function StaffScanLanding() {
  const { token } = useParams(); const { user, loading } = useAuth(); const nav = useNavigate()
  const [r, setR] = useState(null); const ran = useRef(false)
  useEffect(() => {
    if (loading) return
    if (!user) { try { localStorage.setItem('pendingScan', token) } catch { /* ignore */ } return }
    if (ran.current) return; ran.current = true; markStaffScan(token).then(setR)
  }, [loading, user, token])
  return (
    <div className="min-h-full bg-slate-50 px-4 py-10"><div className="mx-auto max-w-sm">
      <div className="mb-6 flex items-center justify-center gap-3"><Logo size={44} /><div><div className="font-serif text-xl font-bold">{school.name}</div><div className="text-xs text-slate-500">Staff attendance</div></div></div>
      {loading ? <div className="py-8 text-center text-slate-400">Loading…</div> : !user ? (
        <div className="card p-6 text-center"><LogIn size={36} className="mx-auto text-brand" /><div className="mt-3 text-lg font-bold">Sign in to mark attendance</div><p className="mt-1 text-sm text-slate-500">After signing in, your attendance is marked automatically.</p><button className="btn-primary mt-5 w-full justify-center" onClick={() => nav('/login')}>Sign in</button></div>
      ) : <><ScanResult r={r} /><div className="mt-5 text-center"><Link className="btn-soft" to={`/${user.role}`}>Open my dashboard</Link></div></>}
    </div></div>
  )
}
