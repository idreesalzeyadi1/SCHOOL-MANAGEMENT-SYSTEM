import { useCallback, useEffect, useMemo, useState } from 'react'
import { Copy, KeyRound, Link2, MessageCircle, Pencil, Plus, RefreshCw, Trash2, Unlock, X } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useData } from '../context/DataContext'
import { Badge, Empty, Modal, PageHeader, Section, TableWrap, THead, useToast } from '../components/ui'
import { school } from '../config'
import { fmtDate } from '../lib/utils'
import { examLabel, useExams } from './marks'

const natural = (a, b) => String(a).localeCompare(String(b), undefined, { numeric: true })
const newToken = () => (crypto.randomUUID ? crypto.randomUUID().replace(/-/g, '').slice(0, 22) : Math.random().toString(36).slice(2, 12) + Math.random().toString(36).slice(2, 12))
const genPass = () => { const c = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789'; return Array.from({ length: 8 }, () => c[Math.floor(Math.random() * c.length)]).join('') }
const slug = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 14)
export const linkUrl = (token) => `${location.origin}${location.pathname}#/entry/${token}`
const copy = async (t, toast, msg = 'Copied') => { try { await navigator.clipboard.writeText(t); toast(msg) } catch { window.prompt('Copy this:', t) } }
const shareText = (l, pass) => `${school.name}\nMarks entry — ${examLabel(l.exam)}\n\nLink: ${linkUrl(l.token)}\nUsername: ${l.username}\nPassword: ${pass}\n\nSheets: ${(l.scope || []).map((s) => `${s.cls} ${s.subject}`).join(', ')}`
const blank = () => ({ token: '', label: '', exam: 'mid', scope: [], username: '', pass: '', expires: '', allow_final: true, active: true })

// Super Admin: create shareable marks-entry links (class + subject + exam) protected by a username and password.
export default function AccessLinks() {
  const { db } = useData(); const toast = useToast(); const { ids } = useExams()
  const [rows, setRows] = useState([]); const [loading, setLoading] = useState(true); const [err, setErr] = useState('')
  const [form, setForm] = useState(null); const [done, setDone] = useState(null); const [pick, setPick] = useState({ cls: '', subs: [] }); const [busy, setBusy] = useState(false)
  const load = useCallback(async () => {
    setLoading(true); const { data, error } = await supabase.from('access_links').select('*').order('created_at', { ascending: false })
    if (error) setErr(error.message.includes('access_links') ? 'Access Links table not found — run the latest supabase/schema.sql in the Supabase SQL Editor.' : error.message); else { setErr(''); setRows(data || []) }
    setLoading(false)
  }, [])
  useEffect(() => { load() }, [load])

  const classes = useMemo(() => {
    const m = new Map(); db.classes.forEach((c) => m.set(c.name, c.subjects || [])); db.students.forEach((s) => { if (s.cls && !m.has(s.cls)) m.set(s.cls, []) })
    return [...m.entries()].map(([name, subjects]) => ({ name, subjects })).sort((a, b) => natural(a.name, b.name))
  }, [db.classes, db.students])
  const rec = classes.find((c) => c.name === pick.cls)
  const subjects = rec ? (rec.subjects.length ? rec.subjects : db.subjects.map((s) => s.name)) : []
  const addPairs = (subs) => { if (!pick.cls || !subs.length) return; setForm((f) => { const have = new Set(f.scope.map((s) => s.cls + '|' + s.subject)); return { ...f, scope: [...f.scope, ...subs.filter((s) => !have.has(pick.cls + '|' + s)).map((s) => ({ cls: pick.cls, subject: s }))] } }); setPick((p) => ({ ...p, subs: [] })) }

  const openNew = () => { setPick({ cls: '', subs: [] }); setForm({ ...blank(), token: newToken(), pass: genPass(), exam: ids[0] || 'mid' }) }
  const openEdit = (l) => { setPick({ cls: '', subs: [] }); setForm({ token: l.token, label: l.label, exam: l.exam, scope: l.scope || [], username: l.username, pass: '', expires: l.expires_at ? l.expires_at.slice(0, 10) : '', allow_final: l.allow_final, active: l.active, edit: true }) }
  const save = async () => {
    const f = form
    if (!f.label.trim()) return toast('Give the link a label (e.g. Mr Ali — 10th Maths)')
    if (!f.scope.length) return toast('Add at least one class + subject')
    if (!f.username.trim()) return toast('Enter a username')
    if (!f.edit && f.pass.length < 6) return toast('Password must be at least 6 characters')
    if (f.edit && f.pass && f.pass.length < 6) return toast('Password must be at least 6 characters')
    setBusy(true)
    const { error } = await supabase.rpc('access_link_set', { p_token: f.token, p_label: f.label.trim(), p_exam: f.exam, p_scope: f.scope, p_user: f.username.trim(), p_pass: f.pass || null, p_expires: f.expires ? new Date(f.expires + 'T23:59:59').toISOString() : null, p_active: f.active, p_allow_final: f.allow_final })
    setBusy(false)
    if (error) return toast(error.message)
    const l = { token: f.token, label: f.label.trim(), exam: f.exam, scope: f.scope, username: f.username.trim(), allow_final: f.allow_final }
    setForm(null); await load()
    if (!f.edit || f.pass) setDone({ l, pass: f.pass }); else toast('Link updated')
  }
  const patch = async (l, vals) => { const { error } = await supabase.from('access_links').update(vals).eq('token', l.token); if (error) toast(error.message); else load() }
  const del = async (l) => { if (!window.confirm(`Delete the link "${l.label}"? Anyone using it will lose access. Marks already entered stay.`)) return; const { error } = await supabase.from('access_links').delete().eq('token', l.token); if (error) toast(error.message); else { toast('Link deleted'); load() } }
  const status = (l) => !l.active ? ['Disabled', 'slate'] : l.expires_at && new Date(l.expires_at) < new Date() ? ['Expired', 'red'] : l.fails >= 10 ? ['Locked', 'red'] : ['Active', 'green']

  return (
    <>
      <PageHeader serif={false} eyebrow="Special permissions" title="Access Links" subtitle="Give anyone temporary access to enter marks for chosen classes and subjects — no school account needed. They open the link and sign in with the username and password you set."
        actions={<><button className="btn-soft" onClick={load}><RefreshCw size={15} />Refresh</button><button className="btn-primary" onClick={openNew}><Plus size={15} />New access link</button></>} />
      {err && <div className="mb-4 rounded-xl bg-amber-50 p-4 text-sm text-amber-800">{err}</div>}
      <Section pad={false}>
        {loading ? <Empty text="Loading…" /> : rows.length ? <TableWrap><THead cols={['Label', 'Exam', 'Access to', 'Username', 'Status', 'Last used', '']} /><tbody>{rows.map((l) => { const [st, tone] = status(l); return (
          <tr key={l.token} className="border-b border-slate-100 align-top">
            <td className="td"><div className="font-semibold">{l.label}</div><div className="text-xs text-slate-400">Created {fmtDate(l.created_at)}{l.expires_at ? ` • expires ${fmtDate(l.expires_at)}` : ''}</div></td>
            <td className="td">{examLabel(l.exam)}</td>
            <td className="td"><div className="flex max-w-xs flex-wrap gap-1">{(l.scope || []).map((s, i) => <span key={i} className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold">{s.cls} • {s.subject}</span>)}</div></td>
            <td className="td font-mono text-sm">{l.username}</td>
            <td className="td"><Badge tone={tone}>{st}</Badge>{!l.allow_final && <div className="mt-1 text-[11px] text-slate-400">draft only</div>}</td>
            <td className="td text-xs text-slate-500">{l.last_used ? fmtDate(l.last_used) : '—'}</td>
            <td className="td"><div className="flex flex-wrap justify-end gap-1.5">
              <button className="btn-soft !px-2.5 !py-1.5" title="Copy link" onClick={() => copy(linkUrl(l.token), toast, 'Link copied')}><Link2 size={14} /></button>
              <button className="btn-soft !px-2.5 !py-1.5" title="Edit / new password" onClick={() => openEdit(l)}><Pencil size={14} /></button>
              {l.fails >= 10 && <button className="btn-soft !px-2.5 !py-1.5" title="Unlock" onClick={() => patch(l, { fails: 0 })}><Unlock size={14} /></button>}
              <button className="btn-soft !px-2.5 !py-1.5 text-xs" onClick={() => patch(l, { active: !l.active })}>{l.active ? 'Disable' : 'Enable'}</button>
              <button className="btn-soft !px-2.5 !py-1.5 text-red-600" title="Delete" onClick={() => del(l)}><Trash2 size={14} /></button></div></td></tr>) })}</tbody></TableWrap>
          : <Empty text="No access links yet. Create one to let a person enter marks for specific classes and subjects." />}
      </Section>

      <Modal open={!!form} onClose={() => setForm(null)} wide title={form?.edit ? 'Edit access link' : 'New access link'}
        footer={<><button className="btn-soft" onClick={() => setForm(null)}>Cancel</button><button className="btn-primary" disabled={busy} onClick={save}>{busy ? 'Saving…' : form?.edit ? 'Save changes' : 'Create link'}</button></>}>
        {form && <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block sm:col-span-2"><span className="label mb-1.5 block">Label</span><input className="input" placeholder="e.g. Mr Ali — Class 10 Maths" value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value, username: form.edit || form.username ? form.username : slug(e.target.value) })} /></label>
            <label className="block"><span className="label mb-1.5 block">Exam</span><select className="input" value={form.exam} onChange={(e) => setForm({ ...form, exam: e.target.value })}>{ids.map((id) => <option key={id} value={id}>{examLabel(id)}</option>)}</select></label>
            <label className="block"><span className="label mb-1.5 block">Expires on (optional)</span><input type="date" className="input" value={form.expires} onChange={(e) => setForm({ ...form, expires: e.target.value })} /></label>
          </div>
          <div className="rounded-xl border border-slate-200 p-3">
            <div className="label mb-2">Marks sheets this link can enter</div>
            <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
              <select className="input" value={pick.cls} onChange={(e) => setPick({ cls: e.target.value, subs: [] })}><option value="">Select class…</option>{classes.map((c) => <option key={c.name}>{c.name}</option>)}</select>
              <button className="btn-soft" disabled={!pick.cls} onClick={() => addPairs(subjects)}>Add all subjects</button></div>
            {rec && <div className="mt-2 flex flex-wrap gap-2">{subjects.map((s) => <label key={s} className={`cursor-pointer rounded-full border px-3 py-1 text-sm font-semibold ${pick.subs.includes(s) ? 'border-brand bg-brand/10 text-brand' : 'border-slate-200 text-slate-500'}`}><input type="checkbox" className="hidden" checked={pick.subs.includes(s)} onChange={() => setPick((p) => ({ ...p, subs: p.subs.includes(s) ? p.subs.filter((x) => x !== s) : [...p.subs, s] }))} />{s}</label>)}
              <button className="btn-primary !py-1" disabled={!pick.subs.length} onClick={() => addPairs(pick.subs)}>Add selected</button></div>}
            <div className="mt-3 flex flex-wrap gap-1.5">{form.scope.length ? form.scope.map((s, i) => <span key={i} className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-800">{s.cls} • {s.subject}<button onClick={() => setForm({ ...form, scope: form.scope.filter((_, j) => j !== i) })}><X size={12} /></button></span>) : <span className="text-xs text-slate-400">Nothing added yet.</span>}</div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block"><span className="label mb-1.5 block">Username</span><input className="input font-mono" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value.replace(/\s/g, '') })} /></label>
            <label className="block"><span className="label mb-1.5 block">{form.edit ? 'New password (blank = keep current)' : 'Password'}</span><div className="flex gap-2"><input className="input font-mono" value={form.pass} onChange={(e) => setForm({ ...form, pass: e.target.value })} /><button className="btn-soft" title="Generate" onClick={() => setForm({ ...form, pass: genPass() })}><KeyRound size={15} /></button></div></label>
          </div>
          <div className="flex flex-wrap gap-5 text-sm font-semibold">
            <label className="flex items-center gap-2"><input type="checkbox" checked={form.allow_final} onChange={(e) => setForm({ ...form, allow_final: e.target.checked })} />Allow “Submit &amp; lock” (otherwise draft only)</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} />Link is active</label></div>
        </div>}
      </Modal>

      <Modal open={!!done} onClose={() => setDone(null)} title="Link ready — share it now"
        footer={<><button className="btn-soft" onClick={() => setDone(null)}>Done</button><a className="btn-primary" target="_blank" rel="noreferrer" href={done ? `https://wa.me/?text=${encodeURIComponent(shareText(done.l, done.pass))}` : '#'}><MessageCircle size={15} />Send on WhatsApp</a></>}>
        {done && <div className="space-y-3">
          <div className="rounded-xl bg-amber-50 p-3 text-xs text-amber-800">The password is shown only now — it is stored hashed and cannot be viewed later. If it is lost, edit the link and set a new one.</div>
          <pre className="whitespace-pre-wrap rounded-xl bg-slate-50 p-4 text-sm">{shareText(done.l, done.pass)}</pre>
          <button className="btn-soft" onClick={() => copy(shareText(done.l, done.pass), toast, 'Copied — paste it anywhere')}><Copy size={15} />Copy message</button>
        </div>}
      </Modal>
    </>
  )
}
