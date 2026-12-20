import { useState } from 'react'
import { Megaphone, Printer, Plus, Trash2 } from 'lucide-react'
import { useData } from '../context/DataContext'
import { useAuth } from '../context/AuthContext'
import { Badge, Empty, Field, Modal, PageHeader, useToast } from '../components/ui'
import { fmtDate, today } from '../lib/utils'
import { printAnnouncements } from '../lib/print'

// Notices from the Principal / Super Admin — visible to every role, printable.
export default function Announcements() {
  const { db, add, remove, log } = useData(); const { user } = useAuth(); const toast = useToast()
  const canPost = ['super', 'admin'].includes(user.role)
  const [open, setOpen] = useState(false); const [f, setF] = useState({ title: '', body: '' })
  const list = [...db.announcements].sort((a, b) => String(b.at).localeCompare(String(a.at)))
  const publish = () => {
    if (!f.title.trim() || !f.body.trim()) return toast('Title and message are required')
    add('announcements', { title: f.title.trim(), body: f.body.trim(), by: user.role === 'super' ? 'Super Admin' : 'Principal Office', at: today(), audience: 'All' })
    log('Announcement published: ' + f.title.trim(), user.name); setOpen(false); setF({ title: '', body: '' }); toast('Announcement published to all users')
  }
  return (
    <>
      <PageHeader eyebrow="School" title="Announcements" subtitle="Official notices from the school administration — visible to everyone."
        actions={<>{list.length > 0 && <button className="btn-soft" onClick={() => printAnnouncements(list)}><Printer size={15} />Print all</button>}{canPost && <button className="btn-accent" onClick={() => setOpen(true)}><Plus size={15} />New announcement</button>}</>} />
      <div className="space-y-4">
        {list.map((n) => (
          <div key={n.id} className="card relative overflow-hidden p-5 pl-6">
            <span className="absolute inset-y-0 left-0 w-1.5 bg-accent" />
            <div className="flex flex-wrap items-center gap-2 text-xs"><Badge tone="amber"><Megaphone size={11} className="mr-1 inline" />Notice</Badge><span className="text-slate-400">{fmtDate(n.at)} • {n.by}</span>
              <span className="ml-auto flex gap-1"><button className="btn-soft !px-2.5 !py-1.5" onClick={() => printAnnouncements([n])}><Printer size={13} />Print</button>{canPost && <button className="btn-soft !px-2.5 !py-1.5 !text-red-600" onClick={() => { if (window.confirm('Delete this announcement?')) remove('announcements', n.id) }}><Trash2 size={13} /></button>}</span></div>
            <h3 className="mt-2 text-lg font-bold text-forest">{n.title}</h3><p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-slate-600">{n.body}</p>
          </div>))}
        {!list.length && <div className="card"><Empty text="No announcements yet." /></div>}
      </div>
      <Modal open={open} onClose={() => setOpen(false)} title="New Announcement" footer={<button className="btn-primary" onClick={publish}>Publish to everyone</button>}>
        <div className="space-y-3"><Field label="Title" required><input className="input" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="e.g. Winter vacations" /></Field>
          <Field label="Message" required><textarea className="input min-h-[140px]" value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} /></Field></div>
      </Modal>
    </>
  )
}
