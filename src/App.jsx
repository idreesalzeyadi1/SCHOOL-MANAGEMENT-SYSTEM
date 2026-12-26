import { useEffect } from 'react'
import { Navigate, Route, Routes, useNavigate } from 'react-router-dom'
import { useAuth } from './context/AuthContext'
import Layout from './components/Layout'
import Login from './pages/Login'
import SuperAdmin from './pages/superadmin'
import Principal from './pages/principal'
import Accountant from './pages/accountant'
import Teacher from './pages/teacher'
import Student from './pages/student'
import FrontDesk from './pages/frontdesk'
import EntryLink from './pages/entrylink'
import StaffScanLanding from './pages/staffscan'

function Guard({ role, children }) {
  const { user, loading } = useAuth()
  if (loading) return <div className="p-10 text-slate-400">Loading…</div>
  if (!user) return <Navigate to="/login" replace />
  if (user.disabled) return <Disabled />
  if (user.role === 'pending') return <Pending />
  if (user.role !== role) return <Navigate to={`/${user.role}`} replace />
  return children
}
function Disabled() {
  const { logout } = useAuth()
  return (
    <div className="flex h-full items-center justify-center p-6">
      <div className="card max-w-md p-8 text-center">
        <h2 className="text-2xl font-bold text-red-600">Account disabled</h2>
        <p className="mt-2 text-sm text-slate-500">This account has been deactivated by the school administration. Please contact the school office if you think this is a mistake.</p>
        <button className="btn-soft mt-5" onClick={logout}>Sign out</button>
      </div>
    </div>
  )
}
function Pending() {
  const { user, logout } = useAuth()
  return (
    <div className="flex h-full items-center justify-center p-6">
      <div className="card max-w-md p-8 text-center">
        <h2 className="font-serif text-2xl font-bold">Account awaiting approval</h2>
        <p className="mt-2 text-sm text-slate-500">Signed in as <b>{user.email}</b>. Ask the school administrator to assign your role, then sign in again.</p>
        <p className="mt-3 break-all rounded bg-slate-50 p-2 text-left text-[11px] text-slate-500">User id: {user.uid}<br />Role in database: {user.role}{user.why ? <><br />{user.why}</> : null}</p>
        <button className="btn-soft mt-5" onClick={logout}>Sign out</button>
      </div>
    </div>
  )
}
const mount = (role, Mod) => (
  <Route path={`/${role}`} element={<Guard role={role}><Layout role={role} /></Guard>}>
    {Mod()}
  </Route>
)

export default function App() {
  const { user, loading } = useAuth(); const nav = useNavigate()
  useEffect(() => { if (!user || user.role === 'pending') return; try { const t = localStorage.getItem('pendingScan'); if (t) { localStorage.removeItem('pendingScan'); nav('/staff-scan/' + t, { replace: true }) } } catch { /* ignore */ } }, [user, nav])
  if (loading) return <div className="p-10 text-slate-400">Loading…</div>
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/entry/:token" element={<EntryLink />} />
      <Route path="/staff-scan/:token" element={<StaffScanLanding />} />
      {mount('super', SuperAdmin)}
      {mount('admin', Principal)}
      {mount('accountant', Accountant)}
      {mount('teacher', Teacher)}
      {mount('student', Student)}
      {mount('frontdesk', FrontDesk)}
      <Route path="*" element={!user ? <Navigate to="/login" replace /> : user.disabled ? <Disabled /> : user.role === 'pending' ? <Pending /> : <Navigate to={`/${user.role}`} replace />} />
    </Routes>
  )
}
