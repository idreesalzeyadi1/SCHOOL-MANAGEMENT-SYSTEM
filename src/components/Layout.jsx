import { useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { Bell, CalendarDays, Clock, GraduationCap, HelpCircle, LogOut, Menu, Search, Shield, Landmark, X } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { navFor, roleMeta } from '../lib/nav'
import { Avatar, SearchBox, Logo } from './ui'
import Notifications from './Notifications'
import GlobalSearch from './GlobalSearch'
import { school } from '../config'
import { cn, fmtLong } from '../lib/utils'
import { useData } from '../context/DataContext'

function Sidebar({ role, onNavigate }) {
  const { user, logout } = useAuth()
  const nav = useNavigate()
  const meta = roleMeta[role]
  const groups = navFor(role, user)
  return (
    <aside className="flex h-full w-64 shrink-0 flex-col bg-gradient-to-b from-forest-800 to-forest-950 text-emerald-50/80">
      <div className="flex items-center gap-3 border-b border-white/10 bg-black/10 px-4 py-5">
        <Logo size={40} />
        <div className="leading-tight">
          <div className="text-sm font-bold text-white">{school.name}</div>
          <div className="text-[10px] font-semibold uppercase tracking-wider text-accent">{meta.sub}</div>
        </div>
      </div>
      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
        {groups.map((g, i) => (
          <div key={i}>
            {g.title && <div className="mb-2 px-3 text-[10px] font-bold uppercase tracking-widest text-emerald-200/50">{g.title}</div>}
            <div className="space-y-1">
              {g.items.map((it) => (
                <NavLink key={it.to} to={`/${role}/${it.to}`.replace(/\/$/, '')} end={it.to === ''} onClick={onNavigate}
                  className={({ isActive }) => cn('flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition', isActive ? 'bg-accent font-bold text-[#3a2500] shadow-glow' : 'text-emerald-50/80 hover:bg-white/10 hover:text-white')}>
                  <it.icon size={17} /><span className="flex-1">{it.label}</span>
                  {it.badge && <span className="rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-bold text-forest-800">{it.badge}</span>}
                </NavLink>
              ))}
            </div>
          </div>
        ))}
      </nav>
      <div className="m-3 rounded-xl border border-white/10 bg-white/5 p-3">
        <div className="text-sm font-semibold text-white">{user.name}</div>
        <div className="mb-2 text-[11px] text-emerald-200/60">{user.title}</div>
        <button onClick={async () => { await logout(); nav('/login') }} className="flex w-full items-center justify-center gap-2 rounded-lg bg-white/10 py-1.5 text-xs font-semibold text-emerald-50 hover:bg-accent hover:text-[#3a2500]"><LogOut size={14} /> Sign Out</button>
      </div>
    </aside>
  )
}

export default function Layout({ role }) {
  const { user } = useAuth()
  const { db } = useData()
  const [open, setOpen] = useState(false)
  return (
    <div className="flex h-full">
      <div className="hidden lg:block"><Sidebar role={role} /></div>
      {open && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setOpen(false)} />
          <div className="relative"><Sidebar role={role} onNavigate={() => setOpen(false)} /></div>
        </div>
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center gap-3 border-b-[3px] border-accent bg-white px-4 py-3 shadow-sm lg:px-6">
          <button className="rounded-lg p-2 hover:bg-slate-100 lg:hidden" onClick={() => setOpen(true)}><Menu size={20} /></button>
          <GlobalSearch role={role} user={user} />
          <span className="hidden items-center gap-2 rounded-lg border border-brand/15 bg-brand-soft px-3 py-1.5 text-xs font-semibold text-brand md:inline-flex"><CalendarDays size={14} />{school.term}, {school.session}</span>
          <span className="hidden items-center gap-2 text-xs text-slate-500 xl:inline-flex"><Clock size={14} />{fmtLong()}</span>
          <div className="ml-auto flex items-center gap-3">
            <Notifications role={role} user={user} />
            <button className="hidden rounded-lg p-2 text-slate-500 hover:bg-slate-100 sm:block"><HelpCircle size={18} /></button>
            <div className="flex items-center gap-2 border-l border-slate-200 pl-3">
              <div className="hidden text-right leading-tight sm:block"><div className="text-sm font-semibold">{user.name}</div><div className="text-[11px] text-slate-500">{user.title?.split('•')[0]}</div></div>
              <Avatar name={user.name} photo={user.photo || db.students.find((x) => x.id === user.studentId)?.photo} />
            </div>
          </div>
        </header>
        <main className="min-w-0 flex-1 overflow-x-hidden overflow-y-auto bg-paper"><div className="mx-auto min-w-0 max-w-[1400px] p-3 sm:p-4 lg:p-6"><Outlet /></div></main>
      </div>
    </div>
  )
}
