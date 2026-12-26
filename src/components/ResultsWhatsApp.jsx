import { useState } from 'react'
import { MessageCircle, Send, CheckCircle2 } from 'lucide-react'
import { useData } from '../context/DataContext'
import { Avatar, Modal, useToast } from './ui'
import { supabase } from '../lib/supabase'
import { school } from '../config'
import { today } from '../lib/utils'
import { waLink, waNumber } from '../lib/whatsapp'

const DEFAULT = `Assalam o Alaikum,

*{student}* (Class {class}) ka *{exam}* ka result:

{subjects}

Total: *{marks}* ({percentage}%)
Grade: *{grade}* • Position: *{position}*
Result: *{result}*

— {school}{phone}`
const ord = (n) => { const v = n % 100; return n + (['th', 'st', 'nd', 'rd'][(v - 20) % 10] || ['th', 'st', 'nd', 'rd'][v] || 'th') }

// Send each student's result to the parent on WhatsApp (one message per student, subject-wise marks included).
export default function ResultsWhatsApp({ cards, passMark }) {
  const { log } = useData(); const toast = useToast()
  const [open, setOpen] = useState(false); const [tpl, setTpl] = useState(DEFAULT); const [edit, setEdit] = useState(false)
  const [sent, setSent] = useState({}); const [failed, setFailed] = useState({}); const [busy, setBusy] = useState(false)
  const text = (c) => tpl.replaceAll('{student}', c.student.name).replaceAll('{class}', c.student.cls).replaceAll('{exam}', c.exam)
    .replaceAll('{subjects}', c.rows.map((r) => `• ${r.subject}: ${r.obtained}/${r.total}${r.pct < passMark ? ' ❌' : ''}`).join('\n'))
    .replaceAll('{marks}', `${c.sum}/${c.max}`).replaceAll('{percentage}', c.pct.toFixed(1)).replaceAll('{grade}', c.grade).replaceAll('{position}', `${ord(c.position)} of ${c.classSize}`)
    .replaceAll('{result}', c.passed ? 'PASS ✅' : 'FAIL').replaceAll('{school}', school.name).replaceAll('{phone}', school.whatsapp ? `\nWhatsApp: +${waNumber(school.whatsapp) || school.whatsapp}` : '')
  const key = (c) => today() + c.exam + c.student.id
  const ok = (c) => !!waNumber(c.student.phone)
  const todo = cards.filter((c) => ok(c) && !sent[key(c)])
  const one = (c) => { window.open(waLink(c.student.phone, text(c)), '_blank'); setSent((m) => ({ ...m, [key(c)]: true })); log(`Result opened on WhatsApp: ${c.student.name}`, 'Results') }
  const all = () => {
    if (!todo.length) return; if (todo.length > 1 && !window.confirm(`Open WhatsApp chats for ${todo.length} students? Allow pop-ups for this site, then press Send in each tab.`)) return
    const done = {}; let blocked = 0
    todo.forEach((c) => { const w = window.open(waLink(c.student.phone, text(c)), '_blank'); if (!w) blocked++; else done[key(c)] = true })
    setSent((m) => ({ ...m, ...done })); if (blocked) alert(`${blocked} chat(s) were blocked by the browser. Allow pop-ups for this site and press the button again.`)
  }
  const auto = async () => {
    if (!todo.length || !window.confirm(`Send results to ${todo.length} parent(s) now?`)) return
    setBusy(true); const okMap = {}, bad = {}
    try {
      const { data } = await supabase.auth.getSession(); const tk = data?.session?.access_token
      for (let i = 0; i < todo.length; i += 20) {
        const part = todo.slice(i, i + 20)
        const r = await fetch('/api/send-whatsapp', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tk}` }, body: JSON.stringify({ messages: part.map((c) => ({ to: waNumber(c.student.phone), text: text(c), vars: [c.student.name, c.student.cls, c.exam, `${c.pct.toFixed(1)}%`, c.grade] })) }) })
        const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || `Server error ${r.status} (the /api function only runs on the Vercel deployment)`)
        j.results.forEach((y, k) => { if (y.ok) okMap[key(part[k])] = true; else bad[key(part[k])] = y.error })
      }
    } catch (e) { toast(e.message) }
    setSent((m) => ({ ...m, ...okMap })); setFailed(bad); setBusy(false); const n = Object.keys(okMap).length
    if (n) log(`Results sent automatically on WhatsApp to ${n} parents`, 'Results'); toast(`${n} sent${Object.keys(bad).length ? `, ${Object.keys(bad).length} failed` : ''}`)
  }
  return (
    <>
      <button className="btn-soft !border-[#25d366] !text-[#128c7e]" disabled={!cards.length} onClick={() => setOpen(true)}><MessageCircle size={15} />Send on WhatsApp</button>
      <Modal wide open={open} onClose={() => setOpen(false)} title="Send results to parents on WhatsApp">
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-emerald-50 px-3 py-1 text-sm font-semibold text-emerald-700">{cards.length} students • {cards.filter((c) => !ok(c)).length} without a valid number</span>
          <button className="btn-soft ml-auto" onClick={() => setEdit(!edit)}>{edit ? 'Hide message' : 'Edit message'}</button>
        </div>
        {edit && <div className="mb-4"><textarea className="input min-h-[190px] font-mono text-xs" value={tpl} onChange={(e) => setTpl(e.target.value)} /><p className="mt-1 text-[11px] text-slate-400">Use {'{student} {class} {exam} {subjects} {marks} {percentage} {grade} {position} {result} {school} {phone}'}</p></div>}
        <div className="mb-3 flex flex-wrap gap-2">
          {school.waApi && <button className="btn-primary !bg-[#25d366]" disabled={!todo.length || busy} onClick={auto}><Send size={15} />{busy ? 'Sending…' : `Send automatically (${todo.length})`}</button>}
          <button className="btn-primary !bg-[#128c7e]" disabled={!todo.length} onClick={all}><Send size={15} />Open all chats ({todo.length})</button>
        </div>
        <div className="max-h-[50vh] divide-y divide-slate-100 overflow-y-auto rounded-xl border border-slate-100">{cards.map((c) => (
          <div key={c.student.id} className="flex flex-wrap items-center gap-3 p-3"><Avatar name={c.student.name} photo={c.student.photo} size={34} />
            <div className="min-w-0 flex-1"><div className="truncate text-sm font-semibold">{c.student.name} <span className="font-normal text-slate-400">• {c.student.cls}</span></div><div className="text-xs text-slate-500">{c.sum}/{c.max} • {c.pct.toFixed(1)}% • {c.grade} • {c.student.phone ? (ok(c) ? `+${waNumber(c.student.phone)}` : 'invalid number') : 'no phone'}</div></div>
            {sent[key(c)] && <span className="flex items-center gap-1 text-xs font-semibold text-emerald-600"><CheckCircle2 size={14} />Sent</span>}{failed[key(c)] && !sent[key(c)] && <span className="max-w-[140px] truncate text-xs text-red-600" title={failed[key(c)]}>Failed: {failed[key(c)]}</span>}
            <button disabled={!ok(c)} onClick={() => one(c)} className="flex items-center gap-1.5 rounded-lg bg-[#25d366] px-3 py-2 text-xs font-bold text-white disabled:bg-slate-300"><MessageCircle size={14} />WhatsApp</button>
          </div>))}</div>
      </Modal>
    </>
  )
}
