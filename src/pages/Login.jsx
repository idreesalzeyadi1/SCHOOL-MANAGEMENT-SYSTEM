import { useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Shield, GraduationCap, Landmark, BookOpen, User, Building2 } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { school } from '../config'
import { Logo } from '../components/ui'

const ROLES = [
  { id: 'super', label: 'Super Admin', icon: Shield },
  { id: 'admin', label: 'Principal / Admin', icon: GraduationCap },
  { id: 'accountant', label: 'Accountant', icon: Landmark },
  { id: 'teacher', label: 'Teacher', icon: BookOpen },
  { id: 'student', label: 'Student', icon: User },
  { id: 'frontdesk', label: 'Front Desk', icon: Building2 },
]

export default function Login() {
  const { user, login, logout, ready } = useAuth()
  const [role, setRole] = useState('')
  const [email, setEmail] = useState(''); const [password, setPassword] = useState('')
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false)
  const [mismatch, setMismatch] = useState(false)
  useEffect(() => {
    if (user && role && user.role !== 'pending' && user.role !== role) {
      setErr(`This account is not a ${ROLES.find((r) => r.id === role).label} account. Select the correct role.`)
      setMismatch(true); logout()
    }
  }, [user, role])
  if (user && !mismatch) return <Navigate to={user.role === 'pending' ? '/pending' : `/${user.role}`} replace />
  const submit = async (e) => {
    e.preventDefault(); setErr(''); setMismatch(false)
    if (!role) { setErr('Please select your role first.'); return }
    setBusy(true)
    try { await login(email, password) } catch (ex) { setErr(ex.message || 'Login failed') } finally { setBusy(false) }
  }
  return (
    <div className="grid min-h-full lg:grid-cols-2">
      <div className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-forest-800 via-forest-900 to-forest-950 p-12 text-white lg:flex">
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-accent/20 blur-3xl" /><div className="pointer-events-none absolute -bottom-32 -left-20 h-80 w-80 rounded-full bg-emerald-400/10 blur-3xl" />
        <div className="flex items-center gap-3"><Logo size={44} /><div><div className="font-bold">{school.name}</div><div className="text-[11px] uppercase tracking-widest text-accent">{school.tagline}</div></div></div>
        <div>
          <h1 className="text-5xl font-extrabold leading-tight">One clear place for<br />the <span className="text-accent">whole school.</span></h1>
          <p className="mt-4 max-w-md text-emerald-50/80">Admissions, attendance, exams, fees and front desk — each role gets a simple workspace built for its own daily tasks.</p>
        </div>
        <div className="text-xs text-emerald-100/50">© {school.name}{school.city ? `, ${school.city}` : ''}</div>
      </div>
      <div className="flex items-center justify-center bg-paper p-6">
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md">
          <h2 className="text-3xl font-extrabold text-forest-900">Sign in</h2>
          <p className="mb-6 mt-1 text-sm text-slate-500">Select your role, then sign in with your school account.</p>
          {!ready && <div className="mb-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-800"><b>Supabase is not configured.</b> Create a <code>.env</code> file with <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> (see <code>.env.example</code>), then restart.</div>}
          <div className="mb-5 grid grid-cols-2 gap-2">
            {ROLES.map((r) => (
              <button type="button" key={r.id} onClick={() => { setRole(r.id); setErr('') }}
                className={'flex items-center gap-2 rounded-lg border px-3 py-2.5 text-left text-sm font-medium transition ' + (role === r.id ? 'border-accent bg-accent-soft text-[#8a5300] ring-2 ring-accent/30' : 'border-slate-200 bg-white text-slate-600 hover:border-brand/40 hover:bg-brand-soft/50')}>
                <r.icon size={16} />{r.label}
              </button>
            ))}
          </div>
          <form onSubmit={submit} className="space-y-4">
            <div><span className="label mb-1.5 block">Email</span><input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></div>
            <div><span className="label mb-1.5 block">Password</span><input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required /></div>
            {err && <div className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{err}</div>}
            <button className="btn-primary w-full" disabled={busy || !ready}>{busy ? 'Signing in…' : 'Sign in'}</button>
          </form>
        </motion.div>
      </div>
    </div>
  )
}
