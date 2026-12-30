import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CornerDownLeft, FileText, Search, User } from 'lucide-react'
import { useData } from '../context/DataContext'
import { navFor, roleMeta } from '../lib/nav'
import { PAGE_WORDS, score } from '../lib/search'
import { cn } from '../lib/utils'

const STUDENT_PAGE = { admin: 'students', accountant: 'student-fees', frontdesk: 'student-search' }

// Top search bar: suggests pages and records (typo tolerant) for the signed-in role.
export default function GlobalSearch({ role, user }) {
  const { db } = useData(); const nav = useNavigate()
  const [q, setQ] = useState(''); const [open, setOpen] = useState(false); const [hi, setHi] = useState(0)
  const ref = useRef(null)
  const base = (p) => `/${role}${p ? '/' + p : ''}`

  const pages = useMemo(() => navFor(role, user).flatMap((g) => g.items).map((i) => ({ key: 'p-' + i.to, kind: 'Page', icon: FileText, title: i.label, sub: 'Open page', words: `${i.label} ${PAGE_WORDS[i.to] || ''}`, to: base(i.to) })), [role, user])

  const records = useMemo(() => {
    const out = []
    const stuTo = STUDENT_PAGE[role]
    if (stuTo) db.students.forEach((s) => out.push({ key: 's-' + s.id, kind: 'Student', icon: User, title: s.name, sub: `Class ${s.cls} • GRN-${s.grn}${s.father ? ' • ' + s.father : ''}`, words: `${s.name} ${s.grn} ${s.cls} ${s.father || ''} ${s.phone || ''}`, to: `${base(stuTo)}?q=${encodeURIComponent(s.name)}` }))
    if (role === 'admin') db.staff.forEach((s) => out.push({ key: 'f-' + s.id, kind: 'Staff', icon: User, title: s.name, sub: `${s.role || 'Staff'}${s.subject ? ' • ' + s.subject : ''}`, words: `${s.name} ${s.role || ''} ${s.subject || ''}`, to: base('staff') }))
    if (role === 'super' || role === 'admin') {
      db.profiles.forEach((p) => out.push({ key: 'u-' + p.id, kind: 'Account', icon: User, title: p.name || p.email, sub: `${p.email} • ${p.role}`, words: `${p.name || ''} ${p.email} ${p.role}`, to: base('users') }))
      db.classes.forEach((c) => out.push({ key: 'c-' + c.id, kind: 'Class', icon: FileText, title: c.name, sub: 'Class / section', words: c.name, to: base('classes') }))
    }
    if (role === 'super') {
      db.campuses.forEach((c) => out.push({ key: 'cp-' + c.id, kind: 'Campus', icon: FileText, title: c.name, sub: 'School / campus', words: `${c.name} ${c.head || ''}`, to: base('campuses') }))
      db.admins.forEach((a) => out.push({ key: 'ad-' + a.id, kind: 'Admin', icon: User, title: a.name, sub: 'Administrator', words: a.name, to: base('admins') }))
    }
    if (role === 'accountant' || role === 'admin') db.vouchers.forEach((v) => { const s = db.students.find((x) => x.id === v.studentId); if (s) out.push({ key: 'v-' + v.id, kind: 'Voucher', icon: FileText, title: `${v.id} • ${s.name}`, sub: `Class ${s.cls}`, words: `${v.id} ${s.name} ${s.grn}`, to: role === 'accountant' ? `${base('student-fees')}?q=${encodeURIComponent(s.name)}` : base('fees') }) })
    if (role === 'frontdesk') {
      db.visitors.forEach((v) => out.push({ key: 'vi-' + v.id, kind: 'Visitor', icon: User, title: v.name, sub: v.purpose || 'Visitor', words: `${v.name} ${v.cnic || ''} ${v.phone || ''}`, to: base('visitors') }))
      db.enquiries.forEach((e) => out.push({ key: 'e-' + e.id, kind: 'Enquiry', icon: User, title: e.student, sub: `Parent: ${e.parent || '—'}`, words: `${e.student} ${e.parent || ''} ${e.phone || ''}`, to: base('enquiries') }))
    }
    return out
  }, [db, role])

  const results = useMemo(() => {
    if (!q.trim()) return []
    const run = (partial) => {
      const rank = (arr) => arr.map((r) => ({ r, s: score(q, r.words, partial) })).filter((x) => x.s > 0)
      const rankPages = pages.map((r) => { const l = score(q, r.title, partial); return { r, s: l ? l + 20 : score(q, r.words, partial) - 25 } }).filter((x) => x.s > 0)
      return [...rankPages, ...rank(records)]
    }
    let all = run(false); if (!all.length) all = run(true)
    all.sort((a, b) => b.s - a.s)
    // when something matches the typed word itself (exact / starts with / contains), hide the loose typo-guesses
    const best = all.length ? all[0].s : 0; const cut = best >= 55 ? Math.max(55, best - 15) : 0
    return all.filter((x) => x.s >= cut).slice(0, 8).map((x) => x.r)
  }, [q, pages, records])

  useEffect(() => { setHi(0) }, [q])
  useEffect(() => {
    const h = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false)
    document.addEventListener('mousedown', h); return () => document.removeEventListener('mousedown', h)
  }, [])
  const pick = (r) => { if (!r) return; setOpen(false); setQ(''); nav(r.to) }
  const onKey = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setHi((h) => Math.min(h + 1, results.length - 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setHi((h) => Math.max(h - 1, 0)) }
    else if (e.key === 'Enter') { e.preventDefault(); pick(results[hi]) }
    else if (e.key === 'Escape') setOpen(false)
  }
  return (
    <div className="relative hidden w-full max-w-md md:block" ref={ref}>
      <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
      <input value={q} onChange={(e) => { setQ(e.target.value); setOpen(true) }} onFocus={() => setOpen(true)} onKeyDown={onKey} placeholder={roleMeta[role].search || 'Search pages…'} className="input pl-9" />
      {open && q.trim() && (
        <div className="absolute left-0 right-0 z-50 mt-2 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
          {results.length ? results.map((r, i) => (
            <button key={r.key} onMouseEnter={() => setHi(i)} onClick={() => pick(r)} className={cn('flex w-full items-center gap-3 border-b border-slate-50 px-4 py-2.5 text-left', i === hi ? 'bg-blue-50' : 'hover:bg-slate-50')}>
              <r.icon size={16} className="shrink-0 text-slate-400" />
              <div className="min-w-0 flex-1"><div className="truncate text-sm font-semibold">{r.title}</div><div className="truncate text-xs text-slate-500">{r.sub}</div></div>
              <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-slate-500">{r.kind}</span>
              {i === hi && <CornerDownLeft size={13} className="shrink-0 text-slate-400" />}
            </button>)) : <div className="px-4 py-6 text-center text-sm text-slate-400">No match for “{q}”. Try another spelling.</div>}
        </div>
      )}
    </div>
  )
}
