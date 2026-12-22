import { useMemo, useState } from 'react'
import { MessageCircle, Send, CheckCircle2, Phone } from 'lucide-react'
import { useData } from '../context/DataContext'
import { Avatar } from './ui'
import { school } from '../config'
import { today, fmtDate } from '../lib/utils'
import { waLink, waNumber } from '../lib/whatsapp'
import { supabase } from '../lib/supabase'
import { useToast } from './ui'

const DEFAULT = `Assalam o Alaikum,

*{student}* (Class {class}) aaj {date} ko school se ghair haazir hain.
Barae meherbani ghair haazri ki wajah se agah karein.

— {school}{phone}`

// Admin / Super Admin: send today's absentee notices to parents on WhatsApp (one tap per parent).
export default function ShareAttendance() {
  const { db, log } = useData(); const toast = useToast(); const [busy, setBusy] = useState(false); const [failed, setFailed] = useState({})
  const [date, setDate] = useState(today()); const [cls, setCls] = useState('all'); const [tpl, setTpl] = useState(DEFAULT); const [sent, setSent] = useState({}); const [edit, setEdit] = useState(false)
  const classes = useMemo(() => [...new Set(db.students.map((s) => s.cls).filter(Boolean))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true })), [db.students])
  const marked = Object.keys(db.attendance).filter((k) => k.startsWith(date + '|')).length
  const absent = useMemo(() => {
    const out = []
    Object.entries(db.attendance).forEach(([k, v]) => { if (!k.startsWith(date + '|')) return; Object.entries(v.recs || {}).forEach(([sid, r]) => { if (r.status === 'A') { const s = db.students.find((x) => x.id === sid); if (s && (cls === 'all' || s.cls === cls)) out.push(s) } }) })
    return out.sort((a, b) => a.cls.localeCompare(b.cls) || (a.roll || 0) - (b.roll || 0))
  }, [db.attendance, db.students, date, cls])
  const text = (s) => tpl.replaceAll('{guardian}', s.father || '').replaceAll('{student}', s.name).replaceAll('{class}', s.cls).replaceAll('{date}', fmtDate(date)).replaceAll('{school}', school.name).replaceAll('{phone}', school.whatsapp ? `\nWhatsApp: +${waNumber(school.whatsapp) || school.whatsapp}` : '')
  const open = (s) => { const l = waLink(s.phone, text(s)); if (!l) return; window.open(l, '_blank', 'noopener'); setSent((m) => ({ ...m, [date + s.id]: true })); log(`Absence notice sent on WhatsApp: ${s.name} (${s.cls})`, 'Attendance') }
  const sendAll = () => {
    const todo = absent.filter((s) => waNumber(s.phone) && !sent[date + s.id]); if (!todo.length) return
    if (todo.length > 1 && !window.confirm(`Open WhatsApp chats for ${todo.length} students? Your browser must allow pop-ups for this site, and you press Send in each tab.`)) return
    const done = {}; let blocked = 0
    todo.forEach((s) => { const w = window.open(waLink(s.phone, text(s)), '_blank'); if (!w) blocked++; else { try { w.opener = null } catch {} done[date + s.id] = true } })
    setSent((m) => ({ ...m, ...done })); log(`Absence notices opened on WhatsApp for ${Object.keys(done).length} students`, 'Attendance')
    if (blocked) alert(`${blocked} chat(s) were blocked by the browser. Click the pop-up blocked icon in the address bar, choose "Always allow pop-ups", then press "Send to all" again — only the remaining students will open.`)
  }
  const autoSend = async () => {
    const todo = absent.filter((s) => waNumber(s.phone) && !sent[date + s.id]); if (!todo.length) return
    if (!window.confirm(`Send WhatsApp messages to ${todo.length} student(s) now?`)) return
    setBusy(true); const okMap = {}, bad = {}
    try {
      const { data } = await supabase.auth.getSession(); const tk = data?.session?.access_token
      for (let i = 0; i < todo.length; i += 20) {
        const part = todo.slice(i, i + 20)
        const r = await fetch('/api/send-whatsapp', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tk}` }, body: JSON.stringify({ messages: part.map((s) => ({ to: waNumber(s.phone), text: text(s), vars: [s.name, s.cls, fmtDate(date), school.name] })) }) })
        const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || `Server error ${r.status} (the /api function only runs on the Vercel deployment)`)
        j.results.forEach((x, k) => { if (x.ok) okMap[date + part[k].id] = true; else bad[date + part[k].id] = x.error })
      }
    } catch (e) { toast(e.message) }
    setSent((m) => ({ ...m, ...okMap })); setFailed(bad); setBusy(false)
    const n = Object.keys(okMap).length; if (n) log(`Absence notices sent automatically on WhatsApp to ${n} students`, 'Attendance')
    toast(`${n} sent${Object.keys(bad).length ? `, ${Object.keys(bad).length} failed` : ''}`)
  }
  const next = absent.find((s) => waNumber(s.phone) && !sent[date + s.id])
  const noPhone = absent.filter((s) => !waNumber(s.phone)).length
  return (
    <div className="card mb-6 overflow-hidden">
      <div className="flex flex-wrap items-center gap-3 bg-gradient-to-r from-[#075e54] to-[#25d366] p-5 text-white">
        <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/20"><MessageCircle size={24} /></span>
        <div className="min-w-0 flex-1"><h3 className="text-lg font-bold">Share Daily Attendance on WhatsApp</h3><p className="text-xs text-white/80">Message goes to the phone number saved in each student's record.</p></div>
        <div className="flex flex-wrap items-center gap-2">
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="rounded-lg border-0 bg-white/95 px-3 py-2 text-sm text-slate-800" />
          <select value={cls} onChange={(e) => setCls(e.target.value)} className="rounded-lg border-0 bg-white/95 px-3 py-2 text-sm text-slate-800"><option value="all">All classes</option>{classes.map((c) => <option key={c} value={c}>{c}</option>)}</select>
        </div>
      </div>
      <div className="p-5">
        <div className="mb-4 flex flex-wrap items-center gap-2 text-sm">
          <span className="rounded-full bg-red-50 px-3 py-1 font-semibold text-red-700">{absent.length} absent</span>
          <span className="rounded-full bg-emerald-50 px-3 py-1 font-semibold text-emerald-700">{Object.keys(sent).filter((k) => k.startsWith(date)).length} sent</span>
          {noPhone > 0 && <span className="rounded-full bg-amber-50 px-3 py-1 font-semibold text-amber-700">{noPhone} with a missing/invalid phone</span>}
          <span className="text-xs text-slate-400">{marked} register(s) marked for this date</span>
          <div className="ml-auto flex gap-2"><button className="btn-soft" onClick={() => setEdit(!edit)}>{edit ? 'Hide message' : 'Edit message'}</button>{school.waApi && <button className="btn-primary !bg-[#25d366] hover:!bg-[#1ebe5a]" disabled={!next || busy} onClick={autoSend}><Send size={15} />{busy ? 'Sending…' : `Send automatically (${absent.filter((s) => waNumber(s.phone) && !sent[date + s.id]).length})`}</button>}<button className="btn-primary !bg-[#128c7e] hover:!bg-[#075e54]" disabled={!next} onClick={sendAll}><Send size={15} />Send to all ({absent.filter((s) => waNumber(s.phone) && !sent[date + s.id]).length})</button><button className="btn-soft" disabled={!next} onClick={() => next && open(next)}><Send size={15} />{next ? `Next: ${next.name.split(' ')[0]}` : 'All sent'}</button></div>
        </div>
        {edit && <div className="mb-4"><textarea className="input min-h-[150px] font-mono text-xs" value={tpl} onChange={(e) => setTpl(e.target.value)} /><p className="mt-1 text-[11px] text-slate-400">Use {'{guardian} {student} {class} {date} {school} {phone}'}. *text* makes bold in WhatsApp.{!school.whatsapp && ' School WhatsApp number is not set (Super Admin › System Settings).'}</p></div>}
        {absent.length ? <div className="divide-y divide-slate-100 rounded-xl border border-slate-100">{absent.map((s) => { const ok = !!waNumber(s.phone), done = sent[date + s.id]; return (
          <div key={s.id} className="flex flex-wrap items-center gap-3 p-3">
            <Avatar name={s.name} photo={s.photo} size={36} />
            <div className="min-w-0 flex-1"><div className="truncate text-sm font-semibold">{s.name} <span className="font-normal text-slate-400">• {s.cls}</span></div><div className="flex items-center gap-1 text-xs text-slate-500"><Phone size={11} />{s.phone ? `+${waNumber(s.phone) || s.phone}` : 'No phone number saved'}{ok ? '' : ' — invalid, edit the student'}</div></div>
            {done && <span className="flex items-center gap-1 text-xs font-semibold text-emerald-600"><CheckCircle2 size={14} />Sent</span>}{failed[date + s.id] && !done && <span title={failed[date + s.id]} className="max-w-[160px] truncate text-xs font-semibold text-red-600">Failed: {failed[date + s.id]}</span>}
            <button disabled={!ok} onClick={() => open(s)} className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold text-white disabled:bg-slate-300 ${done ? 'bg-slate-400' : 'bg-[#25d366] hover:bg-[#1ebe5a]'}`}><MessageCircle size={14} />{done ? 'Send again' : 'WhatsApp'}</button>
          </div>) })}</div> : <div className="rounded-xl bg-emerald-50/60 py-8 text-center text-sm text-emerald-700">{marked ? 'No absent students for this selection. 🎉' : 'Attendance has not been marked for this date yet.'}</div>}
      </div>
    </div>
  )
}
