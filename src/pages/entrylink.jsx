import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { Lock, LogOut, Save, ShieldCheck } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { Badge, Logo, useToast } from '../components/ui'
import { school } from '../config'
import { examLabel } from './marks'

const store = {
  get: (t) => { try { return JSON.parse(sessionStorage.getItem('entry:' + t) || 'null') } catch { return null } },
  set: (t, v) => { try { sessionStorage.setItem('entry:' + t, JSON.stringify(v)) } catch { /* ignore */ } },
  del: (t) => { try { sessionStorage.removeItem('entry:' + t) } catch { /* ignore */ } },
}

const Shell = ({ children }) => (
    <div className="min-h-full bg-slate-50 px-4 py-8"><div className="mx-auto max-w-3xl">
      <div className="mb-6 flex items-center justify-center gap-3"><Logo size={44} /><div><div className="font-serif text-xl font-bold">{school.name}</div><div className="text-xs text-slate-500">Marks entry portal</div></div></div>{children}</div></div>)

// PUBLIC page (no school account): open an access link, sign in with its username + password, enter marks for the allowed sheets only.
export default function EntryLink() {
  const { token } = useParams(); const toast = useToast()
  const [cred, setCred] = useState({ u: '', p: '' }); const [data, setData] = useState(null); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false)
  const [idx, setIdx] = useState(0); const [local, setLocal] = useState({}); const [tot, setTot] = useState({})

  const open = async (u, p, silent) => {
    setBusy(true); setErr('')
    const { data: d, error } = await supabase.rpc('link_open', { p_token: token, p_user: u, p_pass: p })
    setBusy(false)
    if (error) { setErr(error.message.includes('link_open') ? 'This feature is not set up yet. Ask the administrator.' : error.message); return false }
    if (!d?.ok) { if (!silent) setErr(d?.error || 'Could not open this link'); store.del(token); return false }
    setData(d); store.set(token, { u, p }); return true
  }
  useEffect(() => { const s = store.get(token); if (s) { setCred({ u: s.u, p: '' }); open(s.u, s.p, true) } /* eslint-disable-next-line */ }, [token])
  const logout = () => { store.del(token); setData(null); setCred((c) => ({ ...c, p: '' })); setLocal({}); setTot({}); setIdx(0) }

  if (!data) return (
    <Shell><form className="card mx-auto max-w-sm space-y-4 p-6" onSubmit={(e) => { e.preventDefault(); open(cred.u.trim(), cred.p) }}>
      <div className="flex items-center gap-2 text-lg font-bold"><Lock size={18} />Sign in to enter marks</div>
      <p className="text-sm text-slate-500">Use the username and password you received with this link.</p>
      <label className="block"><span className="label mb-1.5 block">Username</span><input className="input" autoComplete="username" value={cred.u} onChange={(e) => setCred({ ...cred, u: e.target.value })} /></label>
      <label className="block"><span className="label mb-1.5 block">Password</span><input type="password" className="input" autoComplete="current-password" value={cred.p} onChange={(e) => setCred({ ...cred, p: e.target.value })} /></label>
      {err && <div className="rounded-lg bg-red-50 p-2.5 text-sm text-red-700">{err}</div>}
      <button className="btn-primary w-full justify-center" disabled={busy || !cred.u || !cred.p}>{busy ? 'Checking…' : 'Open marks sheets'}</button>
    </form></Shell>)

  const sh = data.sheets[idx] || data.sheets[0]
  const key = sh.key; const locked = !!sh.submitted
  const total = tot[key] ?? sh.total ?? 100; const T = Number(total) || 0
  const vals = { ...sh.vals, ...(local[key] || {}) }
  const entered = sh.students.filter((s) => vals[s.id] !== undefined && vals[s.id] !== '' && vals[s.id] !== null).length
  const setVal = (id, v) => { if (locked) return; if (v !== '' && (Number(v) < 0 || Number(v) > T)) return toast(`Marks must be between 0 and ${T}`); setLocal((l) => ({ ...l, [key]: { ...(l[key] || {}), [id]: v } })) }
  const save = async (final) => {
    if (!(T > 0)) return toast('Enter total marks first')
    if (final && entered < sh.students.length) return toast(`Enter marks for all ${sh.students.length} students first`)
    if (final && !window.confirm('Submit and lock this sheet? You will not be able to change it afterwards.')) return
    setBusy(true)
    const clean = Object.fromEntries(Object.entries(vals).filter(([, v]) => v !== '' && v !== null && v !== undefined).map(([k, v]) => [k, String(v)]))
    const { data: r, error } = await supabase.rpc('link_save', { p_token: token, p_user: cred.u.trim() || store.get(token)?.u, p_pass: store.get(token)?.p, p_cls: sh.cls, p_subject: sh.subject, p_total: T, p_vals: clean, p_final: final })
    setBusy(false)
    if (error) return toast(error.message)
    if (!r?.ok) return toast(r?.error || 'Could not save')
    toast(final ? 'Marks submitted and locked' : 'Draft saved'); setLocal((l) => ({ ...l, [key]: undefined })); const s = store.get(token); await open(s.u, s.p, true)
  }
  return (
    <Shell>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><div><div className="text-lg font-bold">{data.label}</div><div className="text-sm text-slate-500">{examLabel(data.exam)}</div></div><button className="btn-soft" onClick={logout}><LogOut size={15} />Sign out</button></div>
      <div className="mb-4 flex flex-wrap gap-2">{data.sheets.map((s, i) => <button key={s.key} onClick={() => setIdx(i)} className={`rounded-full border px-4 py-1.5 text-sm font-semibold ${i === idx ? 'border-brand bg-brand text-white' : 'border-slate-200 bg-white text-slate-600'}`}>{s.cls} • {s.subject}{s.submitted ? ' ✓' : ''}</button>)}</div>
      <div className="card overflow-hidden">
        <div className="flex flex-wrap items-center gap-4 bg-blue-50/70 px-5 py-3">
          <div><div className="label">Class {sh.cls}</div><div className="text-lg font-bold">{sh.subject}</div></div>
          <label className="ml-auto flex items-center gap-2 text-sm font-semibold">Total marks<input type="number" min="1" disabled={locked} value={total} onChange={(e) => setTot((t) => ({ ...t, [key]: e.target.value }))} className="input !w-24 text-center font-bold" /></label>
          <Badge tone={locked ? 'green' : entered ? 'amber' : 'slate'}>{locked ? 'Submitted' : entered ? 'Draft' : 'Not started'}</Badge></div>
        <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="border-b border-slate-100 text-left text-xs uppercase tracking-wide text-slate-400"><th className="px-5 py-2">Roll</th><th className="px-3 py-2">Student</th><th className="px-3 py-2 text-center">Marks</th></tr></thead><tbody>
          {sh.students.map((s) => <tr key={s.id} className="border-b border-slate-100"><td className="px-5 py-2 font-bold text-brand">#{s.roll}</td><td className="px-3 py-2"><div className="font-semibold">{s.name}</div>{s.father && <div className="text-xs text-slate-400">S/D of {s.father}</div>}</td>
            <td className="px-3 py-2 text-center"><input type="number" inputMode="decimal" disabled={locked} value={vals[s.id] ?? ''} onChange={(e) => setVal(s.id, e.target.value)} className="input !w-24 text-center font-bold" /></td></tr>)}
          {!sh.students.length && <tr><td colSpan={3} className="p-8 text-center text-slate-400">No students in this class.</td></tr>}</tbody></table></div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-3">
          <span className="text-sm text-slate-500">{entered}/{sh.students.length} entered</span>
          {locked ? <span className="flex items-center gap-2 text-sm text-red-700"><Lock size={16} />Submitted and locked. Ask the administrator to change it.</span>
            : <div className="flex gap-2"><button className="btn-soft" disabled={busy} onClick={() => save(false)}><Save size={15} />Save draft</button>{data.allowFinal && <button className="btn-primary" disabled={busy} onClick={() => save(true)}><ShieldCheck size={15} />Submit &amp; lock</button>}</div>}
        </div>
      </div>
      <p className="mt-4 text-center text-xs text-slate-400">You can only see and edit the sheets shared with you.</p>
    </Shell>
  )
}
