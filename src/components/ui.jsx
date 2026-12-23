import { createContext, useCallback, useContext, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { X, CheckCircle2, Search } from 'lucide-react'
import { cn, initials } from '../lib/utils'
import { school } from '../config'
import { GraduationCap } from 'lucide-react'

export const Logo = ({ size = 40 }) => {
  const [bad, setBad] = useState(false)
  return school.logo && !bad
    ? <img src={school.logo} alt={school.name} onError={() => setBad(true)} style={{ width: size, height: size }} className="rounded-xl bg-white object-contain p-0.5" />
    : <FallbackLogo size={size} />
}
const FallbackLogo = ({ size }) => (<span style={{ width: size, height: size }} className="flex items-center justify-center rounded-xl bg-accent text-[#3a2500] shadow-glow"><GraduationCap size={size * 0.5} /></span>)

const tones = {
  green: 'bg-emerald-50 text-emerald-700 border-emerald-100',
  red: 'bg-red-50 text-red-700 border-red-100',
  amber: 'bg-amber-50 text-amber-700 border-amber-100',
  blue: 'bg-blue-50 text-blue-700 border-blue-100',
  slate: 'bg-slate-100 text-slate-600 border-slate-200',
  purple: 'bg-violet-50 text-violet-700 border-violet-100',
}
export const Badge = ({ tone = 'slate', children, dot, className }) => (
  <span className={cn('inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap', tones[tone], className)}>
    {dot && <span className="h-1.5 w-1.5 rounded-full bg-current" />}{children}
  </span>
)

export const Avatar = ({ name, size = 36, tone = 'blue', photo }) => photo ? (
  <img src={photo} alt={name} style={{ width: size, height: size }} className="shrink-0 rounded-full object-cover ring-1 ring-accent/40" />
) : (
  <span style={{ width: size, height: size, fontSize: size * 0.36 }} className={cn('inline-flex shrink-0 items-center justify-center rounded-full font-bold', tone === 'red' ? 'bg-red-100 text-red-700' : 'bg-accent-soft text-[#8a5300] ring-1 ring-accent/40')}>{initials(name)}</span>
)

export function PageHeader({ eyebrow, title, subtitle, actions, serif = true }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="border-l-4 border-accent pl-4">
        {eyebrow && <div className="mb-1 text-[11px] font-bold uppercase tracking-wider text-brand">{eyebrow}</div>}
        <h1 className={cn('text-3xl font-extrabold leading-tight text-forest-900', serif ? 'font-serif' : 'tracking-tight')}>{title}</h1>
        {subtitle && <p className="mt-1 max-w-2xl text-sm text-slate-500">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}

export const Stat = ({ label, value, sub, icon: Icon, tone = 'blue', badge, serif }) => (
  <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className={cn('card relative min-w-0 overflow-hidden p-3 sm:p-5 before:absolute before:inset-x-0 before:top-0 before:h-1', tone === 'red' ? 'before:bg-red-500' : tone === 'green' ? 'before:bg-brand' : 'before:bg-accent')}>
    <div className="flex items-start justify-between">
      <span className="label">{label}</span>
      {Icon && <span className={cn('flex h-8 w-8 items-center justify-center rounded-lg', tone === 'red' ? 'bg-red-50 text-red-600' : tone === 'green' ? 'bg-emerald-50 text-emerald-600' : 'bg-accent-soft text-accent-dark')}><Icon size={16} /></span>}
    </div>
    <div className="mt-3 flex items-baseline gap-2">
      <span className={cn('text-2xl font-extrabold sm:text-3xl', tone === 'red' ? 'text-red-600' : tone === 'green' ? 'text-brand' : 'text-forest-900', serif && 'font-serif')}>{value}</span>
      {badge && <Badge tone="blue">{badge}</Badge>}
    </div>
    {sub && <div className="mt-2 border-t border-slate-100 pt-2 text-xs text-slate-500">{sub}</div>}
  </motion.div>
)

export const Section = ({ title, subtitle, right, children, className, pad = true }) => (
  <section className={cn('card', className)}>
    {(title || right) && (
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 pt-5">
        <div><h2 className="text-lg font-bold text-forest-900">{title}</h2>{subtitle && <p className="text-xs text-slate-500">{subtitle}</p>}</div>
        {right}
      </div>
    )}
    <div className={pad ? 'p-5' : 'pt-3'}>{children}</div>
  </section>
)

export const TableWrap = ({ children }) => <div className="overflow-x-auto"><table className="w-full min-w-[640px] border-collapse">{children}</table></div>
export const THead = ({ cols }) => (
  <thead><tr className="border-b border-slate-200 bg-blue-50/60">{cols.map((c) => <th key={c} className="th">{c}</th>)}</tr></thead>
)

export const SearchBox = ({ value, onChange, placeholder = 'Search…', className }) => (
  <div className={cn('relative', className)}>
    <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
    <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="input pl-9" />
  </div>
)

export const Field = ({ label, required, children, hint }) => (
  <label className="block">
    <span className="label mb-1.5 block">{label}{required && <span className="text-red-500"> *</span>}</span>
    {children}
    {hint && <span className="mt-1 block text-xs text-slate-400">{hint}</span>}
  </label>
)

export const Tabs = ({ tabs, value, onChange }) => (
  <div className="inline-flex flex-wrap gap-1 rounded-xl bg-emerald-50 p-1">
    {tabs.map((t) => {
      const v = t.value ?? t
      return (
        <button key={v} onClick={() => onChange(v)} className={cn('rounded-lg px-3.5 py-1.5 text-sm font-semibold transition', value === v ? 'bg-brand text-white shadow-sm' : 'text-slate-500 hover:text-slate-800')}>
          {t.label ?? t}{t.count != null && <span className="ml-1.5 rounded-full bg-slate-200/70 px-1.5 text-[11px]">{t.count}</span>}
        </button>
      )
    })}
  </div>
)

export const Progress = ({ value, tone = 'blue', className }) => (
  <div className={cn('h-2 w-full overflow-hidden rounded-full bg-blue-100', className)}>
    <div className={cn('h-full rounded-full transition-all', tone === 'green' ? 'bg-emerald-600' : tone === 'red' ? 'bg-red-600' : 'bg-gradient-to-r from-brand to-accent')} style={{ width: Math.min(100, Math.max(0, value)) + '%' }} />
  </div>
)

export function Modal({ open, onClose, title, children, footer, wide }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={onClose}>
          <motion.div initial={{ scale: 0.96, y: 12 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.96, opacity: 0 }} onMouseDown={(e) => e.stopPropagation()} className={cn('card max-h-[90vh] w-full overflow-y-auto', wide ? 'max-w-3xl' : 'max-w-xl')}>
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <h3 className="font-serif text-lg font-bold">{title}</h3>
              <button onClick={onClose} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"><X size={18} /></button>
            </div>
            <div className="p-5">{children}</div>
            {footer && <div className="flex justify-end gap-2 border-t border-slate-100 px-5 py-3">{footer}</div>}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

const ToastCtx = createContext(() => {})
export const useToast = () => useContext(ToastCtx)
export function ToastProvider({ children }) {
  const [items, setItems] = useState([])
  const push = useCallback((msg) => {
    const id = Math.random()
    setItems((i) => [...i, { id, msg }])
    setTimeout(() => setItems((i) => i.filter((x) => x.id !== id)), 3200)
  }, [])
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="fixed bottom-5 right-5 z-[100] space-y-2">
        <AnimatePresence>
          {items.map((t) => (
            <motion.div key={t.id} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} className="flex items-center gap-2 rounded-xl bg-[#0b3d2e] ring-1 ring-white/10 px-4 py-3 text-sm font-medium text-white shadow-xl">
              <CheckCircle2 size={16} className="text-emerald-400" />{t.msg}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastCtx.Provider>
  )
}

export const Empty = ({ text = 'Nothing to show yet.' }) => <div className="py-10 text-center text-sm text-slate-400">{text}</div>

export function Pager({ page, pages, setPage, label }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-5 py-3 text-sm text-slate-500">
      <span>{label}</span>
      <div className="flex items-center gap-1">
        <button className="btn-soft !px-3 !py-1.5" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
        <span className="px-2 text-xs">Page {page} of {pages}</span>
        <button className="btn-soft !px-3 !py-1.5" disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</button>
      </div>
    </div>
  )
}
