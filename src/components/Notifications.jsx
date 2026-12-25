import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bell, CheckCheck } from 'lucide-react'
import { useData } from '../context/DataContext'
import { daysBetween, timeAgo, today, cn } from '../lib/utils'

// Notifications are built live from the school's own data, per role. "Seen" is remembered per browser.
function build(role, db, user) {
  const n = []
  const t = today()
  const ann = [...db.announcements].sort((a, b) => String(b.at).localeCompare(String(a.at))).slice(0, 5)
  ann.forEach((a) => n.push({ id: 'ann-' + a.id, title: a.title, text: a.body || 'New announcement', at: a.at, to: 'announcements' }))
  if (role === 'super') {
    const p = db.profiles.filter((x) => x.role === 'pending').length
    if (p) n.push({ id: 'pend-' + p, title: `${p} account(s) awaiting a role`, text: 'Open User Management to approve.', to: 'users' })
  }
  if (role === 'admin' || role === 'super') {
    const l = db.leaveRequests.filter((x) => x.status === 'pending')
    if (l.length) n.push({ id: 'leave-' + l.length, title: `${l.length} leave request(s) pending`, text: 'Faculty leave needs approval.', to: '' })
    const e = db.admissions.filter((x) => x.status === 'pending').length
    if (e) n.push({ id: 'adm-' + e, title: `${e} admission request(s) awaiting approval`, text: 'Sent by the front desk — review and approve.', to: 'admissions' })
  }
  if (role === 'admin' || role === 'accountant') {
    const od = db.vouchers.filter((v) => v.payable > v.paid && v.due && daysBetween(v.due, t) > 0)
    if (od.length) n.push({ id: 'od-' + od.length, title: `${od.length} overdue fee voucher(s)`, text: 'Open dues to follow up.', to: role === 'accountant' ? 'dues' : 'fees' })
  }
  if (role === 'admin' || role === 'super' || role === 'accountant') {
    const op = db.claims.filter((c) => c.status === 'pending').length
    if (op) n.push({ id: 'claims-' + op, title: `${op} online payment(s) to verify`, text: 'Parents submitted a JazzCash / Easypaisa / bank transaction.', to: 'online-payments' })
  }
  if (role === 'student') {
    db.claims.filter((c) => c.status !== 'pending').slice(0, 3).forEach((c) => n.push({ id: 'claim-' + c.id + c.status, title: c.status === 'approved' ? 'Your fee payment was approved' : 'Your fee payment was rejected', text: c.status === 'approved' ? 'Receipt is available in My Fees.' : (c.reason || 'Please contact the school office.'), at: c.reviewedAt, to: 'fees' }))
  }
  if (role === 'frontdesk') {
    const ap = db.appointments.filter((a) => a.date === t).length
    if (ap) n.push({ id: 'ap-' + t + ap, title: `${ap} appointment(s) today`, text: 'See the appointments calendar.', to: 'appointments' })
    const on = db.visitors.filter((v) => !v.out).length
    if (on) n.push({ id: 'vis-' + on, title: `${on} visitor(s) on campus`, text: 'Remember to check them out.', to: 'visitors' })
  }
  if (role === 'student') {
    const me = db.students.find((s) => s.id === user.studentId)
    db.homework.filter((h) => me && h.cls === me.cls && (!h.due || h.due >= t)).slice(0, 5).forEach((h) => n.push({ id: 'hw-' + h.id, title: 'New homework: ' + h.title, text: `${h.subject || ''}${h.due ? ' • due ' + h.due : ''}`, to: 'homework' }))
  }
  if (role === 'student' || role === 'teacher') {
    const ex = db.exams.filter((e) => e.date >= t && daysBetween(t, e.date) <= 7)
    if (ex.length) n.push({ id: 'ex-' + t + ex.length, title: `${ex.length} exam(s) in the next 7 days`, text: 'Check the examination schedule.', to: role === 'student' ? 'exams' : '' })
  }
  if (role === 'teacher') {
    const classes = user.classTeacherOf || []
    const open = classes.filter((c) => !db.attendance[`${t}|${c}`]).length
    if (open) n.push({ id: 'att-' + t + open, title: `Attendance pending for ${open} class(es)`, text: 'Mark today\'s roll call.', to: 'attendance' })
  }
  return n
}

export default function Notifications({ role, user }) {
  const { db } = useData(); const nav = useNavigate()
  const [open, setOpen] = useState(false)
  const key = 'seen-notif-' + user.uid
  const [seen, setSeen] = useState(() => { try { return JSON.parse(localStorage.getItem(key) || '[]') } catch { return [] } })
  const ref = useRef(null)
  const items = useMemo(() => build(role, db, user), [role, db, user])
  const unread = items.filter((i) => !seen.includes(i.id))
  const save = (arr) => { setSeen(arr); try { localStorage.setItem(key, JSON.stringify(arr.slice(-200))) } catch {} }
  useEffect(() => {
    const h = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false)
    document.addEventListener('mousedown', h); return () => document.removeEventListener('mousedown', h)
  }, [])
  const go = (i) => { save([...new Set([...seen, i.id])]); setOpen(false); nav(`/${role}${i.to ? '/' + i.to : ''}`) }
  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen(!open)} className="relative rounded-lg p-2 text-slate-500 hover:bg-slate-100" aria-label="Notifications">
        <Bell size={18} />
        {unread.length > 0 && <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">{unread.length > 9 ? '9+' : unread.length}</span>}
      </button>
      {open && (
        <div className="absolute right-0 z-50 mt-2 w-80 max-w-[90vw] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3"><b className="text-sm">Notifications</b>{unread.length > 0 && <button className="flex items-center gap-1 text-xs font-semibold text-brand" onClick={() => save([...new Set([...seen, ...items.map((i) => i.id)])])}><CheckCheck size={14} />Mark all read</button>}</div>
          <div className="max-h-96 overflow-y-auto">
            {items.length ? items.map((i) => (
              <button key={i.id} onClick={() => go(i)} className={cn('block w-full border-b border-slate-50 px-4 py-3 text-left hover:bg-slate-50', !seen.includes(i.id) && 'bg-blue-50/50')}>
                <div className="flex items-start gap-2">{!seen.includes(i.id) && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-brand" />}<div className="min-w-0"><div className="truncate text-sm font-semibold">{i.title}</div><div className="line-clamp-2 text-xs text-slate-500">{i.text}</div>{i.at && <div className="mt-0.5 text-[11px] text-slate-400">{timeAgo(i.at)}</div>}</div></div>
              </button>
            )) : <div className="px-4 py-8 text-center text-sm text-slate-400">You're all caught up.</div>}
          </div>
        </div>
      )}
    </div>
  )
}
