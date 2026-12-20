import { useState } from 'react'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { useData } from '../context/DataContext'
import { Avatar, Badge, Empty, Field, Modal, PageHeader, SearchBox, Section, TableWrap, THead, useToast } from '../components/ui'
import { today } from '../lib/utils'

const ROLES = ['Teacher', 'Senior Teacher', 'Vice Principal', 'Clerk', 'Accountant', 'Librarian', 'Lab Assistant', 'Security Guard', 'Peon / Support Staff', 'Driver']
const blank = { name: '', role: 'Teacher', subject: '', phone: '', cnic: '', address: '', joined: today(), status: 'Active' }

// Staff management: add, edit, mark on leave / left, delete.
export default function StaffPage() {
  const { db, add, patch, remove, log } = useData(); const toast = useToast()
  const [q, setQ] = useState(''); const [f, setF] = useState(null)
  const list = db.staff.filter((s) => !q || (s.name + (s.role || '') + (s.subject || '')).toLowerCase().includes(q.toLowerCase()))
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const save = () => {
    if (!f.name.trim()) return toast('Name is required')
    const v = { ...f, name: f.name.trim() }
    if (f.id) { patch('staff', f.id, v); toast('Staff updated') } else { add('staff', { ...v, classes: [] }); log('Staff added: ' + v.name, 'Principal Office'); toast('Staff added') }
    setF(null)
  }
  const del = (s) => { if (window.confirm(`Delete ${s.name}? Their salary records stay, but they will no longer appear in new payrolls.`)) { remove('staff', s.id); log('Staff deleted: ' + s.name, 'Principal Office') } }
  return (
    <>
      <PageHeader eyebrow="People" title="Teachers & Staff" subtitle={`${db.staff.length} employees. Salaries are managed from the Accountant's “Staff Salaries”.`} actions={<button className="btn-accent" onClick={() => setF({ ...blank })}><Plus size={15} />Add staff</button>} />
      <div className="mb-4 max-w-sm"><SearchBox value={q} onChange={setQ} placeholder="Search name, role, subject…" /></div>
      <Section pad={false}>{list.length ? <TableWrap><THead cols={['Name', 'Role', 'Subject', 'Phone', 'Joined', 'Status', '']} /><tbody>{list.map((s) => (
        <tr key={s.id} className="border-b border-slate-100"><td className="td"><div className="flex items-center gap-3"><Avatar name={s.name} size={32} /><b>{s.name}</b></div></td><td className="td">{s.role || '—'}</td><td className="td">{s.subject || '—'}</td><td className="td">{s.phone || '—'}</td><td className="td">{s.joined || '—'}</td>
          <td className="td"><Badge tone={s.status === 'Active' ? 'green' : s.status === 'Left' ? 'red' : 'amber'} dot>{s.status || 'Active'}</Badge></td>
          <td className="td"><div className="flex gap-2"><button className="btn-soft !px-2.5 !py-1.5" onClick={() => setF({ ...blank, ...s })}><Pencil size={13} /></button><button className="btn-soft !px-2.5 !py-1.5 !text-red-600" onClick={() => del(s)}><Trash2 size={13} /></button></div></td></tr>))}</tbody></TableWrap> : <Empty text="No staff found." />}</Section>
      <Modal open={!!f} onClose={() => setF(null)} title={f?.id ? 'Edit staff' : 'Add staff'} footer={<button className="btn-primary" onClick={save}>Save</button>}>
        {f && <div className="grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2"><Field label="Full name" required><input className="input" value={f.name} onChange={set('name')} /></Field></div>
          <Field label="Role / designation"><input list="staff-roles" className="input" value={f.role} onChange={set('role')} /><datalist id="staff-roles">{ROLES.map((r) => <option key={r} value={r} />)}</datalist></Field>
          <Field label="Subject(s)"><input className="input" value={f.subject || ''} onChange={set('subject')} /></Field>
          <Field label="Phone"><input className="input" value={f.phone || ''} onChange={set('phone')} /></Field>
          <Field label="CNIC"><input className="input" value={f.cnic || ''} onChange={set('cnic')} /></Field>
          <Field label="Joining date"><input type="date" className="input" value={f.joined || ''} onChange={set('joined')} /></Field>
          <Field label="Status"><select className="input" value={f.status || 'Active'} onChange={set('status')}><option>Active</option><option>On leave</option><option>Left</option></select></Field>
          <div className="sm:col-span-2"><Field label="Address"><input className="input" value={f.address || ''} onChange={set('address')} /></Field></div>
        </div>}
      </Modal>
    </>
  )
}
