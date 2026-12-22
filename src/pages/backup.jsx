import { useRef, useState } from 'react'
import { DatabaseBackup, Download, Upload, ShieldAlert, FileJson } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { TABLES, useData } from '../context/DataContext'
import { school } from '../config'
import { Modal, PageHeader, Section, Stat, useToast } from '../components/ui'

const FORMAT = 'school-lms-backup'
const LAST = 'lms_last_backup'
const get = (k) => { try { return localStorage.getItem(k) } catch { return null } }
const put = (k, v) => { try { localStorage.setItem(k, v) } catch {} }
// student login passwords are intentionally NOT part of the backup file
const SKIP = new Set(['credentials'])
const EXTRA = { attendance: 'attendance', marks: 'marks' }

async function fetchRows(table) {
  const out = []
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase.from(table).select('id,data').order('id').range(from, from + 999)
    if (error) throw new Error(`${table}: ${error.message}`)
    out.push(...(data || [])); if (!data || data.length < 1000) break
  }
  return out
}

export default function Backup() {
  const { db, reload } = useData(); const toast = useToast()
  const [busy, setBusy] = useState(''); const [pending, setPending] = useState(null); const [prog, setProg] = useState('')
  const file = useRef(); const [last, setLast] = useState(get(LAST))
  const tables = { ...Object.fromEntries(Object.values(TABLES).filter((t) => !SKIP.has(t) && t !== 'credentials').map((t) => [t, t])), ...EXTRA }

  const backup = async () => {
    setBusy('backup'); setProg('')
    try {
      const data = {}; let count = 0
      for (const t of Object.values(tables)) { setProg(t); data[t] = await fetchRows(t); count += data[t].length }
      const body = { format: FORMAT, version: 1, school: school.name, createdAt: new Date().toISOString(), counts: Object.fromEntries(Object.entries(data).map(([k, v]) => [k, v.length])), data }
      const url = URL.createObjectURL(new Blob([JSON.stringify(body)], { type: 'application/json' }))
      const a = document.createElement('a'); a.href = url; a.download = `${school.name.replace(/[^A-Za-z0-9]+/g, '_')}_backup_${new Date().toISOString().slice(0, 10)}.json`
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000)
      const now = new Date().toISOString(); put(LAST, now); setLast(now); toast(`Backup downloaded (${count} records)`)
    } catch (e) { toast('Backup failed: ' + e.message) } finally { setBusy(''); setProg('') }
  }

  const choose = async (e) => {
    const f = e.target.files?.[0]; e.target.value = ''; if (!f) return
    try {
      const j = JSON.parse(await f.text())
      if (j.format !== FORMAT || !j.data) return toast('This is not a backup file from this system')
      setPending(j)
    } catch { toast('Could not read this file') }
  }
  const restore = async () => {
    setBusy('restore'); let n = 0
    try {
      for (const [t, rows] of Object.entries(pending.data)) {
        if (!tables[t] || !Array.isArray(rows)) continue
        setProg(t)
        for (let i = 0; i < rows.length; i += 200) {
          const chunk = rows.slice(i, i + 200).filter((r) => r && r.id).map((r) => ({ id: r.id, data: r.data }))
          if (!chunk.length) continue
          const { error } = await supabase.from(t).upsert(chunk)
          if (error) throw new Error(`${t}: ${error.message}`)
          n += chunk.length
        }
      }
      await reload(); toast(`Restored ${n} records`); setPending(null)
    } catch (e) { toast('Restore stopped: ' + e.message) } finally { setBusy(''); setProg('') }
  }
  const total = Object.values(db).filter(Array.isArray).reduce((a, x) => a + x.length, 0)
  const days = last ? Math.floor((Date.now() - new Date(last)) / 864e5) : null

  return (
    <>
      <PageHeader eyebrow="Operations & Security" title="Backup & Recovery" subtitle="Download a full copy of this school's data, and restore it when needed." />
      <div className="mb-5 grid grid-cols-2 gap-4 lg:grid-cols-3">
        <Stat label="Last backup" value={last ? new Date(last).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }) : 'Never'} icon={DatabaseBackup} sub={days == null ? 'Take your first backup now' : days === 0 ? 'Today' : days + ' day(s) ago'} />
        <Stat label="Records in system" value={total.toLocaleString('en-US')} icon={FileJson} sub="Students, fees, marks…" />
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <Section title="Download backup" subtitle="One JSON file with everything: students, fees, attendance, marks, staff, payroll, announcements and settings.">
          <button className="btn-primary" disabled={!!busy} onClick={backup}><Download size={15} />{busy === 'backup' ? `Backing up… ${prog}` : 'Download full backup'}</button>
          <ul className="mt-4 list-disc space-y-1 pl-5 text-xs text-slate-500">
            <li>Student login passwords and user accounts are not included (they live in Supabase Authentication).</li>
            <li>Keep the file somewhere safe (it contains student and fee data). Take one weekly.</li>
          </ul>
        </Section>
        <Section title="Restore from backup" subtitle="Load a backup file made by this system.">
          <button className="btn-soft" disabled={!!busy} onClick={() => file.current.click()}><Upload size={15} />Choose backup file…</button>
          <input ref={file} type="file" accept=".json,application/json" className="hidden" onChange={choose} />
          <div className="mt-4 flex gap-2 rounded-xl bg-amber-50 p-3 text-xs text-amber-800"><ShieldAlert size={16} className="mt-0.5 shrink-0" /><span>Restore adds missing records and overwrites records that have the same ID. It never deletes anything that is newer or not in the file.</span></div>
        </Section>
      </div>
      <Section className="mt-5" title="Supabase's own backups">
        <p className="text-sm text-slate-600">Supabase also keeps its own backups: <b>Database › Backups</b> in your project. To move this school to a new Supabase project, run <code>supabase/schema.sql</code> there, change the two keys in <code>.env</code>, then restore your backup file here.</p>
      </Section>
      <Modal open={!!pending} onClose={() => !busy && setPending(null)} title="Restore this backup?" footer={<><button className="btn-soft" disabled={!!busy} onClick={() => setPending(null)}>Cancel</button><button className="btn-primary" disabled={!!busy} onClick={restore}>{busy === 'restore' ? `Restoring… ${prog}` : 'Yes, restore'}</button></>}>
        {pending && <div className="space-y-3 text-sm">
          <div className="rounded-xl bg-slate-50 p-3"><div><b>{pending.school}</b></div><div className="text-xs text-slate-500">Backup taken {new Date(pending.createdAt).toLocaleString()}</div></div>
          <div className="grid max-h-48 grid-cols-2 gap-x-6 gap-y-1 overflow-auto text-xs">{Object.entries(pending.counts || {}).filter(([, v]) => v).map(([k, v]) => <div key={k} className="flex justify-between"><span className="text-slate-500">{k}</span><b>{v}</b></div>)}</div>
          {pending.school !== school.name && <div className="rounded-xl bg-red-50 p-3 text-xs text-red-700">This backup is from a different school name (“{pending.school}”). Continue only if you are sure.</div>}
        </div>}
      </Modal>
    </>
  )
}
