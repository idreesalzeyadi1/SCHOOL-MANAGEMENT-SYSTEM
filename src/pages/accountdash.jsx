import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AlertTriangle, ArrowDownRight, ArrowUpRight, Banknote, BarChart3, CalendarClock, FilePlus2, GraduationCap, Landmark, Percent, Receipt as RcIcon, Smartphone, TrendingDown, TrendingUp, UsersRound, Wallet } from 'lucide-react'
import { useData } from '../context/DataContext'
import { useAuth } from '../context/AuthContext'
import { Avatar, Badge, Empty, PageHeader, Section, TableWrap, THead } from '../components/ui'
import { daysBetween, fmtDate, fmtTime, money, today } from '../lib/utils'
import { school } from '../config'

const GRAD = {
  orange: 'from-[#ffb347] to-[#ff7e3d]', green: 'from-[#34c58a] to-[#0f8a5f]', blue: 'from-[#6f86f6] to-[#4a63e0]', coral: 'from-[#ff8a8a] to-[#e5484d]',
}
const compact = (n) => (n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e3 ? (n / 1e3).toFixed(n >= 1e4 ? 0 : 1) + 'k' : String(Math.round(n)))
const ym = (d) => String(d || '').slice(0, 7)
const monthName = (key) => new Date(key + '-01T12:00:00').toLocaleDateString('en-GB', { month: 'short' })

function Tile({ tone, label, value, sub, icon: Icon, delta }) {
  return (
    <div className={`relative overflow-hidden rounded-2xl bg-gradient-to-br ${GRAD[tone]} p-4 text-white shadow-lg sm:p-5`}>
      <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-white/15" /><div className="absolute -bottom-8 right-10 h-20 w-20 rounded-full bg-white/10" />
      <div className="relative flex items-start justify-between">
        <span className="text-xs font-semibold uppercase tracking-wide text-white/85">{label}</span>
        <span className="grid h-9 w-9 place-items-center rounded-full bg-white/25"><Icon size={18} /></span>
      </div>
      <div className="relative mt-3 text-2xl font-extrabold leading-none sm:text-3xl">{value}</div>
      <div className="relative mt-2 flex items-center gap-2 text-xs text-white/90">
        {delta != null && <span className="inline-flex items-center gap-0.5 rounded-full bg-white/25 px-1.5 py-0.5 font-bold">{delta >= 0 ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}{Math.abs(delta).toFixed(0)}%</span>}
        <span className="truncate">{sub}</span>
      </div>
    </div>
  )
}

const Mini = ({ label, value, sub, icon: Icon, tone = 'green', to }) => {
  const c = { green: 'bg-emerald-50 text-emerald-700', amber: 'bg-amber-50 text-amber-700', red: 'bg-red-50 text-red-600', blue: 'bg-indigo-50 text-indigo-600' }[tone]
  const body = (<div className="card flex items-center gap-3 p-3 sm:p-4"><span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${c}`}><Icon size={18} /></span><div className="min-w-0"><div className="truncate text-[11px] font-semibold uppercase tracking-wide text-slate-500">{label}</div><div className="truncate text-lg font-extrabold text-slate-800">{value}</div>{sub && <div className="truncate text-[11px] text-slate-400">{sub}</div>}</div></div>)
  return to ? <Link to={to} className="block transition hover:-translate-y-0.5">{body}</Link> : body
}

function Trend({ data }) {
  const W = 640, H = 230, P = { l: 44, r: 16, t: 16, b: 30 }
  const max = Math.max(1000, ...data.flatMap((d) => [d.billed, d.paid])) * 1.1
  const x = (i) => P.l + (data.length === 1 ? (W - P.l - P.r) / 2 : (i * (W - P.l - P.r)) / (data.length - 1)), y = (v) => P.t + (1 - v / max) * (H - P.t - P.b)
  const path = (k) => data.map((d, i) => (i ? 'L' : 'M') + x(i) + ' ' + y(d[k])).join(' ')
  const area = (k) => `${path(k)} L${x(data.length - 1)} ${H - P.b} L${x(0)} ${H - P.b} Z`
  const ticks = [0, 0.5, 1].map((t) => Math.round((max * t) / 1000) * 1000)
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full">
      <defs><linearGradient id="gPaid" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#12a36b" stopOpacity=".35" /><stop offset="1" stopColor="#12a36b" stopOpacity="0" /></linearGradient></defs>
      {ticks.map((t) => <g key={t}><line x1={P.l} x2={W - P.r} y1={y(t)} y2={y(t)} stroke="#e2e8f0" strokeDasharray="4 4" /><text x={P.l - 6} y={y(t) + 4} textAnchor="end" fontSize="10" fill="#94a3b8">{compact(t)}</text></g>)}
      <path d={area('paid')} fill="url(#gPaid)" />
      <path d={path('billed')} fill="none" stroke="#f5a524" strokeWidth="2.5" strokeDasharray="6 5" strokeLinecap="round" />
      <path d={path('paid')} fill="none" stroke="#0f8a5f" strokeWidth="3.2" strokeLinejoin="round" strokeLinecap="round" />
      {data.map((d, i) => <g key={d.key}><circle cx={x(i)} cy={y(d.paid)} r="5" fill="#fff" stroke="#0f8a5f" strokeWidth="3"><title>{d.label}: collected {money(d.paid)} of {money(d.billed)} billed</title></circle>
        <text x={x(i)} y={y(d.paid) - 11} textAnchor="middle" fontSize="10" fontWeight="700" fill="#064e3b">{compact(d.paid)}</text><text x={x(i)} y={H - 10} textAnchor="middle" fontSize="11" fill="#64748b">{d.label}</text></g>)}
    </svg>
  )
}

const PAL = ['#0f8a5f', '#f5a524', '#4a63e0', '#e5484d', '#14b8a6', '#a855f7']
function Donut({ parts }) {
  const total = parts.reduce((a, p) => a + p.v, 0); let acc = 0; const R = 52, C = 2 * Math.PI * R
  return (
    <div className="flex flex-wrap items-center justify-center gap-5">
      <svg viewBox="0 0 140 140" className="h-36 w-36 shrink-0 -rotate-90">
        <circle cx="70" cy="70" r={R} fill="none" stroke="#eef2f1" strokeWidth="18" />
        {total > 0 && parts.map((p, i) => { const len = (p.v / total) * C; const el = <circle key={p.k} cx="70" cy="70" r={R} fill="none" stroke={PAL[i % PAL.length]} strokeWidth="18" strokeDasharray={`${len} ${C - len}`} strokeDashoffset={-acc}><title>{p.k}: {money(p.v)}</title></circle>; acc += len; return el })}
        <g className="rotate-90" style={{ transformOrigin: '70px 70px' }}><text x="70" y="68" textAnchor="middle" fontSize="11" fill="#64748b">This month</text><text x="70" y="86" textAnchor="middle" fontSize="15" fontWeight="800" fill="#064e3b">{compact(total)}</text></g>
      </svg>
      <div className="space-y-1.5 text-sm">{parts.map((p, i) => <div key={p.k} className="flex items-center gap-2"><span className="h-3 w-3 rounded" style={{ background: PAL[i % PAL.length] }} /><span className="text-slate-600">{p.k}</span><b className="ml-auto pl-3">{total ? Math.round((p.v / total) * 100) : 0}%</b></div>)}{!parts.length && <div className="text-slate-400">No payments yet this month.</div>}</div>
    </div>
  )
}

export default function AccountDash() {
  const { db } = useData(); const { user } = useAuth(); const nav = useNavigate(); const [range, setRange] = useState(6)
  const t = today(); const thisM = ym(t)
  const lastM = (() => { const d = new Date(t + 'T12:00:00'); d.setMonth(d.getMonth() - 1); return d.toISOString().slice(0, 7) })()
  const D = useMemo(() => {
    const pays = db.payments, vs = db.vouchers
    const sum = (a, f) => a.reduce((x, p) => x + f(p), 0)
    const todayP = pays.filter((p) => String(p.at).slice(0, 10) === t)
    const monthP = pays.filter((p) => ym(p.at) === thisM), lastP = pays.filter((p) => ym(p.at) === lastM)
    const month = sum(monthP, (p) => p.amount), last = sum(lastP, (p) => p.amount)
    const billed = sum(vs.filter((v) => ym(v.issue) === thisM), (v) => v.payable)
    const open = vs.filter((v) => v.payable > v.paid)
    const overdue = open.filter((v) => v.due && daysBetween(v.due, t) > 0)
    const bal = (v) => v.payable - v.paid
    const aging = [[1, 10, '1–10 days'], [11, 30, '11–30 days'], [31, 9999, '30+ days']].map(([a, b, l]) => ({ l, v: sum(overdue.filter((v) => { const d = daysBetween(v.due, t); return d >= a && d <= b }), bal), n: overdue.filter((v) => { const d = daysBetween(v.due, t); return d >= a && d <= b }).length }))
    // last N months trend
    const keys = Array.from({ length: 12 }, (_, i) => { const d = new Date(t + 'T12:00:00'); d.setDate(1); d.setMonth(d.getMonth() - (11 - i)); return d.toISOString().slice(0, 7) })
    const trend = keys.map((k) => ({ key: k, label: monthName(k), paid: sum(pays.filter((p) => ym(p.at) === k), (p) => p.amount), billed: sum(vs.filter((v) => ym(v.issue) === k), (v) => v.payable) }))
    const byCh = {}; monthP.forEach((p) => { const k = p.channel || 'Other'; byCh[k] = (byCh[k] || 0) + p.amount })
    const channels = Object.entries(byCh).map(([k, v]) => ({ k, v })).sort((a, b) => b.v - a.v)
    // class wise
    const cls = {}; vs.forEach((v) => { const s = db.students.find((x) => x.id === v.studentId); if (!s) return; const c = (cls[s.cls] ||= { cls: s.cls, billed: 0, paid: 0 }); c.billed += v.payable; c.paid += v.paid })
    const classes = Object.values(cls).filter((c) => c.billed > 0).sort((a, b) => (b.billed - b.paid) - (a.billed - a.paid)).slice(0, 6)
    // top defaulters (students)
    const per = {}; overdue.forEach((v) => { per[v.studentId] = (per[v.studentId] || 0) + bal(v) })
    const defaulters = Object.entries(per).map(([id, v]) => ({ s: db.students.find((x) => x.id === id), v, d: Math.max(...overdue.filter((x) => x.studentId === id).map((x) => daysBetween(x.due, t))) })).filter((x) => x.s).sort((a, b) => b.v - a.v).slice(0, 5)
    const exp = sum((db.expenses || []).filter((e) => ym(e.date) === thisM), (e) => e.amount)
    const sal = sum((db.salaries || []).filter((r) => r.status === 'paid' && ym(r.paidAt) === thisM), (r) => r.net)
    const salDue = sum((db.salaries || []).filter((r) => r.status !== 'paid' && r.month === thisM), (r) => r.net)
    return { todayP, todayTotal: sum(todayP, (p) => p.amount), cash: sum(todayP.filter((p) => p.channel === 'Cash Counter'), (p) => p.amount), month, last, billed, open, overdue, outstanding: sum(open, bal), overdueSum: sum(overdue, bal), aging, trend, channels, classes, defaulters, exp, sal, salDue, students: db.students.length, pend: (db.claims || []).filter((c) => c.status === 'pending').length, fullyPaid: new Set(db.students.map((s) => s.id)).size - new Set(open.map((v) => v.studentId)).size }
  }, [db, t, thisM, lastM])
  const rate = D.billed ? Math.min(100, (D.month / D.billed) * 100) : (D.month ? 100 : 0)
  const delta = D.last ? ((D.month - D.last) / D.last) * 100 : null
  const trend = D.trend.slice(-range)
  const hour = new Date().getHours(); const greet = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'
  const stu = (id) => db.students.find((s) => s.id === id)
  const net = D.month - D.exp - D.sal
  const actions = [['fee-collection', 'Collect Fee', Wallet, 'bg-emerald-600'], ['generate', 'Generate Vouchers', FilePlus2, 'bg-amber-500'], ['online-payments', 'Online Payments', Smartphone, 'bg-indigo-500'], ['class-fees', 'Class Fee Status', UsersRound, 'bg-teal-600'], ['dues', 'Outstanding Dues', AlertTriangle, 'bg-rose-500'], ['payroll', 'Staff Salaries', Banknote, 'bg-sky-600'], ['expenses', 'Expenses', TrendingDown, 'bg-orange-500'], ['receipts', 'Receipts', RcIcon, 'bg-slate-600']]

  return (
    <>
      <PageHeader eyebrow={`Bursar Central Hub • Session ${school.session}`} title={`${greet}, ${String(user?.name || 'Accountant').split(' ')[0]}`} subtitle={`${new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} • here is how fees are doing today.`}
        actions={<><button className="btn-primary" onClick={() => nav('fee-collection')}><Wallet size={16} />Collect Fee</button><button className="btn-soft" onClick={() => nav('generate')}><FilePlus2 size={16} />Generate Vouchers</button></>} />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <Tile tone="orange" label="Today's collection" value={money(D.todayTotal)} sub={`${D.todayP.length} receipt(s) today`} icon={Banknote} />
        <Tile tone="green" label="This month" value={money(D.month)} sub={`vs ${money(D.last)} last month`} icon={TrendingUp} delta={delta} />
        <Tile tone="blue" label="Collection rate" value={rate.toFixed(0) + '%'} sub={`of ${money(D.billed)} billed this month`} icon={Percent} />
        <Tile tone="coral" label="Outstanding fees" value={money(D.outstanding)} sub={`${D.overdue.length} overdue voucher(s)`} icon={AlertTriangle} />
      </div>

      <div className="mt-3 grid grid-cols-2 gap-3 lg:mt-4 lg:grid-cols-4 lg:gap-4">
        <Mini label="Online to verify" value={D.pend} sub={D.pend ? 'Tap to review' : 'All clear'} icon={Smartphone} tone={D.pend ? 'amber' : 'green'} to="online-payments" />
        <Mini label="Expenses this month" value={money(D.exp)} sub={`Salaries paid ${money(D.sal)}`} icon={TrendingDown} tone="red" to="expenses" />
        <Mini label="Net this month" value={money(net)} sub="Fees − expenses − salaries" icon={net >= 0 ? TrendingUp : TrendingDown} tone={net >= 0 ? 'green' : 'red'} />
        <Mini label="Students fully paid" value={`${D.fullyPaid}/${D.students}`} sub={D.salDue ? `Salaries due ${money(D.salDue)}` : 'No unpaid vouchers'} icon={GraduationCap} tone="blue" to="class-fees" />
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-3">
        <Section className="xl:col-span-2" title="Fee collection trend" subtitle="Collected (solid) vs billed (dashed)"
          right={<div className="inline-flex rounded-lg bg-emerald-50 p-0.5 text-xs font-semibold">{[6, 12].map((n) => <button key={n} onClick={() => setRange(n)} className={`rounded-md px-2.5 py-1 ${range === n ? 'bg-emerald-600 text-white' : 'text-emerald-700'}`}>{n} months</button>)}</div>}>
          <Trend data={trend} />
        </Section>
        <Section title="Collection by channel" subtitle="Where this month's money came from"><Donut parts={D.channels} /></Section>
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-3">
        <Section title="Class-wise recovery" subtitle="Classes with the most balance pending" right={<Link to="class-fees" className="text-xs font-semibold text-brand">All classes →</Link>}>
          <div className="space-y-3">{D.classes.map((c) => { const p = c.billed ? Math.round((c.paid / c.billed) * 100) : 0; return (
            <div key={c.cls}><div className="mb-1 flex justify-between text-sm"><b>{c.cls}</b><span className="text-slate-500">{money(c.billed - c.paid)} pending • {p}% paid</span></div>
              <div className="h-2.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-emerald-700" style={{ width: p + '%' }} /></div></div>) })}{!D.classes.length && <Empty text="No vouchers issued yet." />}</div>
        </Section>
        <Section title="Defaulter aging" subtitle="How late the unpaid money is" right={<Link to="dues" className="text-xs font-semibold text-brand">Open dues →</Link>}>
          <div className="space-y-3">{D.aging.map((a, i) => { const tot = Math.max(1, D.overdueSum); return (
            <div key={a.l}><div className="mb-1 flex justify-between text-sm"><b>{a.l}</b><span className="text-slate-500">{a.n} voucher(s) • {money(a.v)}</span></div>
              <div className="h-2.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full" style={{ width: Math.round((a.v / tot) * 100) + '%', background: ['#f5a524', '#fb7a3c', '#e5484d'][i] }} /></div></div>) })}</div>
          <div className="mt-4 rounded-xl bg-red-50 p-3 text-sm"><span className="text-slate-500">Total overdue:</span> <b className="text-red-600">{money(D.overdueSum)}</b></div>
        </Section>
        <Section title="Top defaulters" subtitle="Highest overdue balance" right={<Badge tone="red">Urgent</Badge>}>
          <div className="space-y-2.5">{D.defaulters.map((x) => (
            <div key={x.s.id} className="flex items-center gap-3 rounded-xl border border-red-100 bg-red-50/40 p-2.5"><Avatar name={x.s.name} photo={x.s.photo} size={36} />
              <div className="min-w-0 flex-1"><div className="truncate text-sm font-bold">{x.s.name}</div><div className="text-xs text-red-600">{x.s.cls} • {x.d}d overdue</div></div>
              <div className="text-right"><div className="text-sm font-extrabold">{money(x.v)}</div><button className="mt-0.5 text-xs font-bold text-brand" onClick={() => nav(`fee-collection?grn=${x.s.grn}`)}>Collect →</button></div></div>))}
            {!D.defaulters.length && <Empty text="No overdue accounts 🎉" />}</div>
        </Section>
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-3">
        <Section className="xl:col-span-2" title="Recent fee transactions" subtitle="Latest receipts issued" pad={false} right={<Link to="receipts" className="mr-4 text-xs font-semibold text-brand">All receipts →</Link>}>
          <TableWrap><THead cols={['Student', 'Class', 'Amount', 'Channel', 'Time', 'Receipt']} /><tbody>{db.payments.slice(0, 7).map((p) => { const s = stu(p.studentId); return (
            <tr key={p.id} className="border-b border-slate-100 text-sm"><td className="td"><div className="flex items-center gap-2"><Avatar name={s?.name || '?'} photo={s?.photo} size={30} /><div><div className="font-semibold">{s?.name || 'Deleted student'}</div><div className="text-xs text-slate-400">GRN {s?.grn || '—'}</div></div></div></td>
              <td className="td"><Badge tone="blue">{s?.cls || '—'}</Badge></td><td className="td font-bold">{money(p.amount)}</td><td className="td text-slate-600">{p.channel}</td><td className="td text-xs text-slate-500">{fmtDate(p.at, { month: 'short', day: 'numeric' })} {fmtTime ? fmtTime(p.at) : ''}</td><td className="td font-mono text-xs">{p.id}</td></tr>) })}</tbody></TableWrap>
          {!db.payments.length && <Empty text="No payments recorded yet." />}
        </Section>
        <div className="space-y-5">
          <Section title="Quick actions"><div className="grid grid-cols-2 gap-2.5">{actions.map(([to, l, Ic, bg]) => (
            <Link key={to} to={to} className="group flex items-center gap-2.5 rounded-xl border border-slate-100 p-2.5 transition hover:border-emerald-200 hover:bg-emerald-50/50"><span className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg text-white ${bg}`}><Ic size={16} /></span><span className="text-[13px] font-semibold leading-tight text-slate-700">{l}</span></Link>))}</div></Section>
          <Section title="Today's cash counter" right={<Badge tone="green" dot>Live</Badge>}>
            <div className="space-y-2 text-sm">{[['Cash collected', money(D.cash)], ['Bank / digital', money(D.todayTotal - D.cash)], ['Total today', money(D.todayTotal)]].map(([a, b], i) => <div key={a} className={`flex justify-between rounded-lg px-3 py-2 ${i === 2 ? 'bg-emerald-600 text-white' : 'bg-emerald-50/70'}`}><span className={i === 2 ? 'text-white/85' : 'text-slate-500'}>{a}</span><b>{b}</b></div>)}</div>
          </Section>
        </div>
      </div>
    </>
  )
}
