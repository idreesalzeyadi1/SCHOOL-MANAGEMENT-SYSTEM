import { useMemo, useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { useData } from '../context/DataContext'
import { useAuth } from '../context/AuthContext'
import { supabase, makeTempClient } from '../lib/supabase'
import PhotoInput from '../components/PhotoInput'
import { Avatar, Badge, Empty, Field, Modal, PageHeader, SearchBox, Section, TableWrap, THead, useToast } from '../components/ui'

export function ProfilePage() {
  const { user, refresh } = useAuth(); const { db } = useData()
  const toast = useToast()
  const [f, setF] = useState({ name: user.name || '', email: user.email || '', phone: user.phone || '', address: user.address || '' })
  const [pw, setPw] = useState({ cur: '', next: '', again: '' })
  const [busy, setBusy] = useState(''); const [err, setErr] = useState(''); const [perr, setPerr] = useState('')
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })

  const saveProfile = async () => {
    setErr(''); setBusy('profile')
    try {
      if (!f.name.trim()) throw new Error('Name is required.')
      const r = await supabase.rpc('update_my_profile', { p_name: f.name, p_phone: f.phone, p_address: f.address })
      if (r.error) throw new Error(r.error.message.includes('update_my_profile') ? 'Run the latest supabase/schema.sql in the Supabase SQL Editor, then try again.' : r.error.message)
      let msg = 'Profile saved'
      if (f.email.trim().toLowerCase() !== (user.email || '').toLowerCase()) {
        const e = await supabase.auth.updateUser({ email: f.email.trim() })
        if (e.error) throw new Error(e.error.message)
        msg = e.data?.user?.new_email ? 'Saved. A confirmation link was sent to the new email — the email changes after you confirm it.' : 'Profile and email updated'
      }
      await refresh(); toast(msg)
    } catch (e) { setErr(e.message) } finally { setBusy('') }
  }
  const savePhoto = async (v) => {
    const r = await supabase.rpc('update_my_photo', { p_photo: v })
    if (r.error) return toast(r.error.message.includes('update_my_photo') ? 'Run the latest supabase/schema.sql in Supabase first' : r.error.message)
    await refresh(); toast(v ? 'Profile picture updated' : 'Profile picture removed')
  }
  const savePassword = async () => {
    setPerr(''); setBusy('pw')
    try {
      if (!pw.cur) throw new Error('Enter your current password.')
      if (pw.next.length < 6) throw new Error('New password must be at least 6 characters.')
      if (pw.next !== pw.again) throw new Error('New passwords do not match.')
      const chk = await makeTempClient().auth.signInWithPassword({ email: user.email, password: pw.cur })
      if (chk.error) throw new Error('Current password is incorrect.')
      const r = await supabase.auth.updateUser({ password: pw.next })
      if (r.error) throw new Error(r.error.message)
      setPw({ cur: '', next: '', again: '' }); toast('Password changed')
    } catch (e) { setPerr(e.message) } finally { setBusy('') }
  }
  return (
    <>
      <PageHeader title="My Profile" subtitle="Your account details and security." />
      <div className="grid gap-5 lg:grid-cols-3">
        <Section className="lg:col-span-1">
          <div className="flex flex-col items-center text-center">
            <Avatar name={user.name} photo={user.photo || db.students.find((x) => x.id === user.studentId)?.photo} size={72} />
            <div className="mt-3 font-serif text-xl font-bold">{user.name}</div>
            <div className="text-sm text-slate-500">{user.title}</div>
            <Badge tone="green" dot className="mt-3">Active</Badge>
            <PhotoInput compact value={user.photo || db.students.find((x) => x.id === user.studentId)?.photo || ''} onChange={savePhoto} />
          </div>
        </Section>
        <div className="space-y-5 lg:col-span-2">
          <Section title="Account">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Full name" required><input className="input" value={f.name} onChange={set('name')} /></Field>
              <Field label="Email" hint="Changing it sends a confirmation link to the new address."><input className="input" type="email" value={f.email} onChange={set('email')} /></Field>
              <Field label="Phone"><input className="input" value={f.phone} onChange={set('phone')} /></Field>
              <Field label="Address"><input className="input" value={f.address} onChange={set('address')} /></Field>
            </div>
            {err && <div className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{err}</div>}
            <button className="btn-primary mt-5" disabled={busy === 'profile'} onClick={saveProfile}>{busy === 'profile' ? 'Saving…' : 'Save changes'}</button>
          </Section>
          <Section title="Change password">
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Current password"><input className="input" type="password" autoComplete="current-password" value={pw.cur} onChange={(e) => setPw({ ...pw, cur: e.target.value })} /></Field>
              <Field label="New password"><input className="input" type="password" autoComplete="new-password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} /></Field>
              <Field label="Repeat new password"><input className="input" type="password" autoComplete="new-password" value={pw.again} onChange={(e) => setPw({ ...pw, again: e.target.value })} /></Field>
            </div>
            {perr && <div className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{perr}</div>}
            <button className="btn-primary mt-5" disabled={busy === 'pw'} onClick={savePassword}>{busy === 'pw' ? 'Changing…' : 'Change password'}</button>
          </Section>
        </div>
      </div>
    </>
  )
}

// Generic list page with optional add form + delete. fields: [{k,label,type,options,required}]
export function ListPage({ eyebrow, title, subtitle, rows, cols, fields, onAdd, onDelete, searchKeys = ['name'], addLabel = 'Add new', onAddClick, extra, rowActions, noConfirm, serif, initialQ = '', actions }) {
  const [q, setQ] = useState(initialQ || '')
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState({})
  const toast = useToast()
  const list = useMemo(() => rows.filter((r) => !q || searchKeys.some((k) => String(r[k] ?? '').toLowerCase().includes(q.toLowerCase()))), [rows, q, searchKeys])
  const submit = () => {
    if (fields.some((f) => f.required && !form[f.k])) return toast('Please fill the required fields')
    onAdd(form); setForm({}); setOpen(false); toast('Saved')
  }
  return (
    <>
      <PageHeader eyebrow={eyebrow} title={title} subtitle={subtitle} serif={serif}
        actions={<>{actions}{(onAdd || onAddClick) && <button className="btn-primary" onClick={onAddClick || (() => setOpen(true))}><Plus size={16} />{addLabel}</button>}</>} />
      {extra}
      <Section pad={false}>
        <div className="px-5 pt-5"><SearchBox value={q} onChange={setQ} placeholder="Search…" className="max-w-sm" /></div>
        <TableWrap>
          <THead cols={[...cols.map((c) => c.h), ...(onDelete || rowActions ? [''] : [])]} />
          <tbody>
            {list.map((r) => (
              <tr key={r.id} className="border-b border-slate-100 hover:bg-slate-50/60">
                {cols.map((c) => <td key={c.h} className="td">{c.r ? c.r(r) : r[c.k]}</td>)}
                {(onDelete || rowActions) && <td className="td text-right"><div className="flex justify-end gap-1">{rowActions?.(r)}{onDelete && <button title="Delete" className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600" onClick={() => (noConfirm || window.confirm('Delete this record? This cannot be undone.')) && onDelete(r.id)}><Trash2 size={15} /></button>}</div></td>}
              </tr>
            ))}
          </tbody>
        </TableWrap>
        {!list.length && <Empty />}
      </Section>
      {onAdd && (
        <Modal open={open} onClose={() => setOpen(false)} title={addLabel} footer={<><button className="btn-soft" onClick={() => setOpen(false)}>Cancel</button><button className="btn-primary" onClick={submit}>Save</button></>}>
          <div className="grid gap-4 sm:grid-cols-2">
            {fields.map((f) => (
              <Field key={f.k} label={f.label} required={f.required}>
                {f.options ? (
                  <select className="input" value={form[f.k] || ''} onChange={(e) => setForm({ ...form, [f.k]: e.target.value })}><option value="">Select…</option>{f.options.map((o) => <option key={o}>{o}</option>)}</select>
                ) : (
                  <input className="input" type={f.type || 'text'} value={form[f.k] || ''} onChange={(e) => setForm({ ...form, [f.k]: e.target.value })} />
                )}
              </Field>
            ))}
          </div>
        </Modal>
      )}
    </>
  )
}
