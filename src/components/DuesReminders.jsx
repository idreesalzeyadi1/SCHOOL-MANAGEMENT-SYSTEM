import { useMemo, useState } from 'react'
import { MessageCircle, Send, CheckCircle2 } from 'lucide-react'
import { useData } from '../context/DataContext'
import { Avatar, Modal, useToast } from './ui'
import { supabase } from '../lib/supabase'
import { school } from '../config'
import { money, today, fmtDate, daysBetween } from '../lib/utils'
import { waLink, waNumber } from '../lib/whatsapp'

const DEFAULT = `Assalam o Alaikum,

*{student}* (Class {class}) ki fee *{amount}* baqi hai ({period}).
Barae meherbani *{due}* tak fee jama karwa dein. Agar pehle ada ho chuki hai to is message ko nazar andaz karein.

— {school}{phone}`

// Fee-due reminders on WhatsApp: one message per student (all unpaid vouchers combined).
export default function DuesReminders({ defaultClass = 'all' }) {
  const { db, log } = useData(); const toast = useToast()
  const [open, setOpen] = useState(false); const [cls, setCls] = useState(defaultClass); const [only, setOnly] = useState('overdue'); const [tpl, setTpl] = useState(DEFAULT)
  const [sent, setSent] = useState({}); const [busy, setBusy] = useState(false); const [failed, setFailed] = useState({}); const [edit, setEdit] = useState(false)
  const classes = useMemo(() => [...new Set(db.students.map((s) => s.cls).filter(Boolean))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true })), [db.students])
  const list = useMemo(() => {
    const by = {}
    db.vouchers.forEach((v) => { if (v.payable <= v.paid) return; const s = db.students.find((x) => x.id === v.studentId); if (!s || (cls !== 'all' && s.cls !== cls)) return; if (only === 'overdue' && daysBetween(v.due, today()) <= 0) return; (by[s.id] ||= { s, vs: [] }).vs.push(v) })
    return Object.values(by).map(({ s, vs }) => ({ s, amount: vs.reduce((a, v) => a + v.payable - v.paid, 0), period: vs.map((v) => v.label || v.term).join(', '), due: vs.map((v) => v.due).sort()[0] })).sort((a, b) => b.amount - a.amount)
  }, [db.vouchers, db.students, cls, only])
  const text = (x) => tpl.replaceAll('{student}', x.s.name).replaceAll('{class}', x.s.cls).replaceAll('{amount}', money(x.amount)).replaceAll('{period}', x.period).replaceAll('{due}', fmtDate(x.due)).replaceAll('{school}', school.name).replaceAll('{phone}', school.whatsapp ? `\nWhatsApp: +${waNumber(school.whatsapp) || school.whatsapp}` : '')
  const key = (x) => today() + x.s.id
  const ok = (x) => !!waNumber(x.s.phone)
  const todo = list.filter((x) => ok(x) && !sent[key(x)])
  const one = (x) => { window.open(waLink(x.s.phone, text(x)), '_blank'); setSent((m) => ({ ...m, [key(x)]: true })); log(`Fee reminder opened on WhatsApp: ${x.s.name}`, 'Accounts') }
  const all = () => {
    if (!todo.length) return; if (todo.length > 1 && !window.confirm(`Open WhatsApp chats for ${todo.length} students? Allow pop-ups for this site, then press Send in each tab.`)) return
    const done = {}; let blocked = 0
    todo.forEach((x) => { const w = window.open(waLink(x.s.phone, text(x)), '_blank'); if (!w) blocked++; else done[key(x)] = true })
    setSent((m) => ({ ...m, ...done })); if (blocked) alert(`${blocked} chat(s) were blocked by the browser. Allow pop-ups for this site and press the button again.`)
  }
  const auto = async () => {
    if (!todo.length || !window.confirm(`Send fee reminders to ${todo.length} student(s) now?`)) return
    setBusy(true); const okMap = {}, bad = {}
    try {
      const { data } = await supabase.auth.getSession(); const tk = data?.session?.access_token
      for (let i = 0; i < todo.length; i += 20) {
        const part = todo.slice(i, i + 20)
        const r = await fetch('/api/send-whatsapp', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tk}` }, body: JSON.stringify({ messages: part.map((x) => ({ to: waNumber(x.s.phone), text: text(x), vars: [x.s.name, x.s.cls, money(x.amount), school.name] })) }) })
        const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || `Server error ${r.status} (the /api function only runs on the Vercel deployment)`)
        j.results.forEach((y, k) => { if (y.ok) okMap[key(part[k])] = true; else bad[key(part[k])] = y.error })
      }
    } catch (e) { toast(e.message) }
    setSent((m) => ({ ...m, ...okMap })); setFailed(bad); setBusy(false); const n = Object.keys(okMap).length
    if (n) log(`Fee reminders sent automatically on WhatsApp to ${n} students`, 'Accounts'); toast(`${n} sent${Object.keys(bad).length ? `, ${Object.keys(bad).length} failed` : ''}`)
  }
  return (
    <>
      <button className="btn-soft !border-[#25d366] !text-[#128c7e]" onClick={() => setOpen(true)}><MessageCircle size={15} />WhatsApp reminders</button>
      <Modal wide open={open} onClose={() => setOpen(false)} title="Fee reminders on WhatsApp">
        <div className="-mx-1 mb-4 flex flex-wrap items-center gap-2">
          <select className="input !w-auto" value={cls} onChange={(e) => setCls(e.target.value)}><option value="all">All classes</option>{classes.map((c) => <option key={c}>{c}</option>)}</select>
          <select className="input !w-auto" value={only} onChange={(e) => setOnly(e.target.value)}><option value="overdue">Overdue only</option><option value="all">All unpaid</option></select>
          <span className="rounded-full bg-red-50 px-3 py-1 text-sm font-semibold text-red-700">{list.length} students • {money(list.reduce((a, x) => a + x.amount, 0))}</span>
          <button className="btn-soft ml-auto" onClick={() => setEdit(!edit)}>{edit ? 'Hide message' : 'Edit message'}</button>
        </div>
        {edit && <div className="mb-4"><textarea className="input min-h-[150px] font-mono text-xs" value={tpl} onChange={(e) => setTpl(e.target.value)} /><p className="mt-1 text-[11px] text-slate-400">Use {'{student} {class} {amount} {period} {due} {school} {phone}'}</p></div>}
        <div className="mb-3 flex flex-wrap gap-2">
          {school.waApi && <button className="btn-primary !bg-[#25d366]" disabled={!todo.length || busy} onClick={auto}><Send size={15} />{busy ? 'Sending…' : `Send automatically (${todo.length})`}</button>}
          <button className="btn-primary !bg-[#128c7e]" disabled={!todo.length} onClick={all}><Send size={15} />Open all chats ({todo.length})</button>
        </div>
        <div className="max-h-[50vh] divide-y divide-slate-100 overflow-y-auto rounded-xl border border-slate-100">{list.map((x) => (
          <div key={x.s.id} className="flex flex-wrap items-center gap-3 p-3"><Avatar name={x.s.name} photo={x.s.photo} size={34} />
            <div className="min-w-0 flex-1"><div className="truncate text-sm font-semibold">{x.s.name} <span className="font-normal text-slate-400">• {x.s.cls}</span></div><div className="text-xs text-slate-500">{x.period} • due {fmtDate(x.due)} • {x.s.phone ? (ok(x) ? `+${waNumber(x.s.phone)}` : 'invalid number') : 'no phone'}</div></div>
            <b className="text-sm text-red-600">{money(x.amount)}</b>
            {sent[key(x)] && <span className="flex items-center gap-1 text-xs font-semibold text-emerald-600"><CheckCircle2 size={14} />Sent</span>}{failed[key(x)] && !sent[key(x)] && <span className="max-w-[140px] truncate text-xs text-red-600" title={failed[key(x)]}>Failed: {failed[key(x)]}</span>}
            <button disabled={!ok(x)} onClick={() => one(x)} className="flex items-center gap-1.5 rounded-lg bg-[#25d366] px-3 py-2 text-xs font-bold text-white disabled:bg-slate-300"><MessageCircle size={14} />WhatsApp</button>
          </div>))}{!list.length && <div className="py-10 text-center text-sm text-slate-400">No students with dues for this selection. 🎉</div>}</div>
      </Modal>
    </>
  )
}
