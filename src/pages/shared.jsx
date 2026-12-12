import { useMemo, useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { Avatar, Badge, Empty, Field, Modal, PageHeader, SearchBox, Section, TableWrap, THead, useToast } from '../components/ui'

export function ProfilePage() {
  const { user } = useAuth()
  const toast = useToast()
  return (
    <>
      <PageHeader title="My Profile" subtitle="Your account details and security." />
      <div className="grid gap-5 lg:grid-cols-3">
        <Section className="lg:col-span-1">
          <div className="flex flex-col items-center text-center">
            <Avatar name={user.name} size={72} />
            <div className="mt-3 font-serif text-xl font-bold">{user.name}</div>
            <div className="text-sm text-slate-500">{user.title}</div>
            <Badge tone="green" dot className="mt-3">Active</Badge>
          </div>
        </Section>
        <Section title="Account" className="lg:col-span-2">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Full name"><input className="input" defaultValue={user.name} /></Field>
            <Field label="Email"><input className="input" defaultValue={user.email} /></Field>
            <Field label="Current password"><input className="input" type="password" /></Field>
            <Field label="New password"><input className="input" type="password" /></Field>
          </div>
          <button className="btn-primary mt-5" onClick={() => toast('Profile saved')}>Save changes</button>
        </Section>
      </div>
    </>
  )
}

// Generic list page with optional add form + delete. fields: [{k,label,type,options,required}]
export function ListPage({ eyebrow, title, subtitle, rows, cols, fields, onAdd, onDelete, searchKeys = ['name'], addLabel = 'Add new', onAddClick, extra, serif, initialQ = '' }) {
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
        actions={(onAdd || onAddClick) && <button className="btn-primary" onClick={onAddClick || (() => setOpen(true))}><Plus size={16} />{addLabel}</button>} />
      {extra}
      <Section pad={false}>
        <div className="px-5 pt-5"><SearchBox value={q} onChange={setQ} placeholder="Search…" className="max-w-sm" /></div>
        <TableWrap>
          <THead cols={[...cols.map((c) => c.h), ...(onDelete ? [''] : [])]} />
          <tbody>
            {list.map((r) => (
              <tr key={r.id} className="border-b border-slate-100 hover:bg-slate-50/60">
                {cols.map((c) => <td key={c.h} className="td">{c.r ? c.r(r) : r[c.k]}</td>)}
                {onDelete && <td className="td text-right"><button className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600" onClick={() => onDelete(r.id)}><Trash2 size={15} /></button></td>}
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
