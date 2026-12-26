import { useMemo, useState } from 'react'
import { Download, GraduationCap, Percent, TrendingUp, UsersRound, Wallet, ClipboardCheck } from 'lucide-react'
import { useData } from '../context/DataContext'
import { Avatar, Badge, Empty, PageHeader, Progress, Section, Tabs, TableWrap, THead } from '../components/ui'
import { daysBetween, gradeOf, money, today } from '../lib/utils'
import { downloadWorkbook } from '../lib/excel'
import { school } from '../config'
import { examLabel } from './marks'

const PAL = ['#0f8a5f', '#f5a524', '#4a63e0', '#e5484d', '#14b8a6', '#a855f7']
const compact = (n) => (n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e3 ? (n / 1e3).toFixed(n >= 1e4 ? 0 : 1) + 'k' : String(Math.round(n)))
const natural = (a, b) => String(a).localeCompare(String(b), undefined, { numeric: true })
const ym = (d) => String(d || '').slice(0, 7)
const monthLabel = (k) => new Date(k + '-01T12:00:00').toLocaleDateString('en-GB', { month: 'short', year: '2-digit' })
const RANGES = [['30', 'Last 30 days'], ['90', 'Last 90 days'], ['365', 'Last 12 months'], ['all', 'All time']]
const tone = (v, good, warn) => (v >= good ? 'green' : v >= warn ? 'amber' : 'red')
const pct1 = (n) => (n == null ? '—' : n.toFixed(1) + '%')

function Kpi({ icon: Icon, label, value, sub, c = 'green' }) {
  const cls = { green: 'bg-emerald-50 text-emerald-700', amber: 'bg-amber-50 text-amber-700', red: 'bg-red-50 text-red-600', blue: 'bg-indigo-50 text-indigo-600' }[c]
  return <div className="card flex items-center gap-3 p-4"><span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${cls}`}><Icon size={20} /></span><div className="min-w-0"><div className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">{label}</div><div className="truncate text-xl font-extrabold">{value}</div>{sub && <div className="truncate text-xs text-slate-500">{sub}</div>}</div></div>
}
function Lines({ data, series, fmt = compact, max: fixedMax }) {
  const W = 640, H = 220, P = { l: 42, r: 14, t: 14, b: 28 }
  const max = fixedMax || Math.max(1, ...data.flatMap((d) => series.map((s) => d[s.k] || 0))) * 1.15
  const x = (i) => P.l + (data.length === 1 ? (W - P.l - P.r) / 2 : (i * (W - P.l - P.r)) / (data.length - 1)), y = (v) => P.t + (1 - v / max) * (H - P.t - P.b)
  const step = Math.max(1, Math.ceil(data.length / 8))
  return <svg viewBox={`0 0 ${W} ${H}`} className="w-full">
    {[0, 0.5, 1].map((t) => <g key={t}><line x1={P.l} x2={W - P.r} y1={y(max * t)} y2={y(max * t)} stroke="#e2e8f0" strokeDasharray="4 4" /><text x={P.l - 6} y={y(max * t) + 4} textAnchor="end" fontSize="10" fill="#94a3b8">{fmt(max * t)}</text></g>)}
    {series.map((s) => <g key={s.k}><path d={data.map((d, i) => (i ? 'L' : 'M') + x(i) + ' ' + y(d[s.k] || 0)).join(' ')} fill="none" stroke={s.color} strokeWidth="3" strokeLinejoin="round" strokeDasharray={s.dash} />
      {data.map((d, i) => <circle key={i} cx={x(i)} cy={y(d[s.k] || 0)} r="3.5" fill="#fff" stroke={s.color} strokeWidth="2.5"><title>{d.label}: {s.name} {fmt(d[s.k] || 0)}</title></circle>)}</g>)}
    {data.map((d, i) => i % step === 0 && <text key={i} x={x(i)} y={H - 8} textAnchor="middle" fontSize="10" fill="#64748b">{d.label}</text>)}
  </svg>
}
function Legend({ items }) { return <div className="mb-2 flex flex-wrap gap-4 text-xs font-semibold text-slate-500">{items.map((s) => <span key={s.k} className="flex items-center gap-1.5"><span className="h-2.5 w-5 rounded" style={{ background: s.color }} />{s.name}</span>)}</div> }
function Donut({ parts, center }) {
  const total = parts.reduce((a, p) => a + p.v, 0); let acc = 0; const R = 50, C = 2 * Math.PI * R
  return <div className="flex flex-wrap items-center justify-center gap-5"><svg viewBox="0 0 140 140" className="h-36 w-36 shrink-0 -rotate-90"><circle cx="70" cy="70" r={R} fill="none" stroke="#eef2f1" strokeWidth="18" />
    {total > 0 && parts.map((p, i) => { const len = (p.v / total) * C; const el = <circle key={p.k} cx="70" cy="70" r={R} fill="none" stroke={PAL[i % PAL.length]} strokeWidth="18" strokeDasharray={`${len} ${C - len}`} strokeDashoffset={-acc}><title>{p.k}: {p.f ? p.f(p.v) : p.v}</title></circle>; acc += len; return el })}
    <g className="rotate-90" style={{ transformOrigin: '70px 70px' }}><text x="70" y="75" textAnchor="middle" fontSize="15" fontWeight="800" fill="#064e3b">{center}</text></g></svg>
    <div className="space-y-1.5 text-sm">{parts.map((p, i) => <div key={p.k} className="flex items-center gap-2"><span className="h-3 w-3 rounded" style={{ background: PAL[i % PAL.length] }} /><span className="text-slate-600">{p.k}</span><b className="ml-auto pl-3">{p.f ? p.f(p.v) : p.v}</b></div>)}</div></div>
}
const Bar = ({ label, value, text, c = 'green' }) => <div className="mb-3"><div className="mb-1 flex justify-between text-sm"><span className="font-semibold">{label}</span><span className="text-slate-500">{text}</span></div><Progress value={Math.max(0, Math.min(100, value || 0))} tone={c} /></div>

// Reports dashboard (Principal / Super Admin): fees, attendance, results and students at a glance, with Excel export.
export default function Reports() {
  const { db } = useData()
  const [tab, setTab] = useState('overview'); const [range, setRange] = useState('90')
  const from = range === 'all' ? '0000-00-00' : new Date(Date.now() - Number(range) * 864e5).toISOString().slice(0, 10)
  const classes = useMemo(() => [...new Set(db.students.map((s) => s.cls).filter(Boolean))].sort(natural), [db.students])
  const stu = useMemo(() => Object.fromEntries(db.students.map((s) => [s.id, s])), [db.students])

  // ---- fees ----
  const fees = useMemo(() => {
    const inR = db.payments.filter((p) => String(p.at).slice(0, 10) >= from)
    const collected = inR.reduce((a, p) => a + p.amount, 0)
    const billed = db.vouchers.reduce((a, v) => a + v.payable, 0), paidAll = db.vouchers.reduce((a, v) => a + v.paid, 0)
    const byCls = classes.map((c) => { const vs = db.vouchers.filter((v) => stu[v.studentId]?.cls === c); const b = vs.reduce((a, v) => a + v.payable, 0), p = vs.reduce((a, v) => a + v.paid, 0); return { cls: c, students: db.students.filter((s) => s.cls === c).length, billed: b, paid: p, bal: b - p, rate: b ? (p / b) * 100 : null } })
    const months = []; const now = new Date(); for (let i = 5; i >= 0; i--) { const d = new Date(now.getFullYear(), now.getMonth() - i, 1); const k = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); months.push({ key: k, label: monthLabel(k) }) }
    months.forEach((m) => { m.paid = db.payments.filter((p) => ym(p.at) === m.key).reduce((a, p) => a + p.amount, 0); m.exp = db.expenses.filter((e) => ym(e.date) === m.key).reduce((a, e) => a + Number(e.amount || 0), 0) + db.salaries.filter((s) => s.status === 'paid' && ym(s.paidAt) === m.key).reduce((a, s) => a + Number(s.net || 0), 0); m.billed = db.vouchers.filter((v) => ym(v.due) === m.key).reduce((a, v) => a + v.payable, 0) })
    const ch = {}; inR.forEach((p) => { ch[p.channel || 'Cash'] = (ch[p.channel || 'Cash'] || 0) + p.amount })
    const expenses = db.expenses.filter((e) => e.date >= from).reduce((a, e) => a + Number(e.amount || 0), 0) + db.salaries.filter((s) => s.status === 'paid' && String(s.paidAt).slice(0, 10) >= from).reduce((a, s) => a + Number(s.net || 0), 0)
    const def = {}; db.vouchers.forEach((v) => { if (v.payable > v.paid) { const d = (def[v.studentId] ||= { s: stu[v.studentId], amt: 0, days: 0 }); d.amt += v.payable - v.paid; d.days = Math.max(d.days, daysBetween(v.due, today())) } })
    return { collected, billed, paidAll, byCls, months, channels: Object.entries(ch).map(([k, v]) => ({ k, v, f: money })), expenses, rate: billed ? (paidAll / billed) * 100 : null, top: Object.values(def).filter((d) => d.s).sort((a, b) => b.amt - a.amt).slice(0, 8), outstanding: billed - paidAll }
  }, [db, from, classes, stu])

  // ---- attendance ----
  const att = useMemo(() => {
    const per = {}, daily = {}, byCls = {}
    Object.entries(db.attendance).forEach(([k, v]) => { const [date, cls] = k.split('|'); if (date < from) return
      Object.entries(v.recs || {}).forEach(([sid, r]) => { const present = r.status === 'P' || r.status === 'L'; const p = (per[sid] ||= { p: 0, a: 0 }); present ? p.p++ : p.a++; const d = (daily[date] ||= { p: 0, n: 0 }); d.n++; if (present) d.p++; const c = (byCls[cls] ||= { p: 0, a: 0 }); present ? c.p++ : c.a++ }) })
    const days = Object.keys(daily).sort().slice(-31).map((d) => ({ label: d.slice(5), v: (daily[d].p / daily[d].n) * 100 }))
    const tot = Object.values(per).reduce((a, x) => ({ p: a.p + x.p, a: a.a + x.a }), { p: 0, a: 0 })
    const rows = classes.map((c) => { const x = byCls[c] || { p: 0, a: 0 }; const n = x.p + x.a; return { cls: c, students: db.students.filter((s) => s.cls === c).length, present: x.p, absent: x.a, rate: n ? (x.p / n) * 100 : null } })
    const min = Number(school.minAttendance) || 75
    const low = Object.entries(per).map(([sid, x]) => ({ s: stu[sid], rate: (x.p / (x.p + x.a)) * 100, absent: x.a })).filter((x) => x.s && x.rate < min).sort((a, b) => a.rate - b.rate).slice(0, 10)
    return { days, rows, rate: tot.p + tot.a ? (tot.p / (tot.p + tot.a)) * 100 : null, low, min }
  }, [db.attendance, from, classes, stu, db.students])

  // ---- results ----
  const exams = useMemo(() => [...new Set(db.markRows.filter((m) => m.submitted).map((m) => m.exam))], [db.markRows])
  const [exam, setExam] = useState(''); const ex = exam || exams[0] || ''
  const res = useMemo(() => {
    const rows = db.markRows.filter((m) => m.submitted && m.exam === ex && stu[m.studentId])
    const per = {}; rows.forEach((m) => { const t = m.total || 100; const p = (per[m.studentId] ||= { sum: 0, max: 0, fail: false }); p.sum += m.value; p.max += t; if ((m.value / t) * 100 < school.passMark) p.fail = true })
    const list = Object.entries(per).map(([sid, p]) => ({ s: stu[sid], pct: (p.sum / p.max) * 100, pass: !p.fail }))
    const byCls = classes.map((c) => { const l = list.filter((x) => x.s.cls === c); return { cls: c, n: l.length, avg: l.length ? l.reduce((a, x) => a + x.pct, 0) / l.length : null, pass: l.length ? (l.filter((x) => x.pass).length / l.length) * 100 : null, best: l.length ? Math.max(...l.map((x) => x.pct)) : null } }).filter((r) => r.n)
    const subj = {}; rows.forEach((m) => { const t = m.total || 100; const x = (subj[m.subject] ||= { sum: 0, n: 0, f: 0 }); x.sum += (m.value / t) * 100; x.n++; if ((m.value / t) * 100 < school.passMark) x.f++ })
    const subjects = Object.entries(subj).map(([k, x]) => ({ k, avg: x.sum / x.n, fail: (x.f / x.n) * 100 })).sort((a, b) => a.avg - b.avg)
    const grades = {}; list.forEach((x) => { const g = gradeOf(x.pct); grades[g] = (grades[g] || 0) + 1 })
    return { list, byCls, subjects, grades: Object.entries(grades).sort().map(([k, v]) => ({ k, v })), pass: list.length ? (list.filter((x) => x.pass).length / list.length) * 100 : null, avg: list.length ? list.reduce((a, x) => a + x.pct, 0) / list.length : null, top: list.slice().sort((a, b) => b.pct - a.pct).slice(0, 5) }
  }, [db.markRows, ex, classes, stu])

  const gender = useMemo(() => { const g = {}; db.students.forEach((s) => { const k = s.gender || 'Not set'; g[k] = (g[k] || 0) + 1 }); return Object.entries(g).map(([k, v]) => ({ k, v })) }, [db.students])
  const maxStr = Math.max(1, ...classes.map((c) => db.students.filter((s) => s.cls === c).length))
  const net = fees.collected - fees.expenses

  const exportXlsx = async () => {
    const sub = `${RANGES.find((r) => r[0] === range)[1]} • ${school.session}`
    await downloadWorkbook(`School report ${today()}.xlsx`, [
      { name: 'Summary', title: 'School report — summary', subtitle: sub, columns: [{ header: 'Indicator', key: 'k', width: 34 }, { header: 'Value', key: 'v', width: 22, align: 'right' }], rows: [
        { k: 'Students enrolled', v: db.students.length }, { k: 'Fees collected (period)', v: money(fees.collected) }, { k: 'Expenses + salaries (period)', v: money(fees.expenses) }, { k: 'Net (period)', v: money(net) }, { k: 'Total billed', v: money(fees.billed) }, { k: 'Total outstanding', v: money(fees.outstanding) }, { k: 'Overall collection rate', v: pct1(fees.rate) }, { k: 'Attendance rate (period)', v: pct1(att.rate) }, { k: `Pass rate — ${examLabel(ex)}`, v: pct1(res.pass) }, { k: `Average % — ${examLabel(ex)}`, v: pct1(res.avg) }] },
      { name: 'Fees by class', title: 'Fee recovery by class', subtitle: sub, columns: [{ header: 'Class', key: 'cls', width: 14 }, { header: 'Students', key: 'students', width: 10, align: 'center' }, { header: 'Billed', key: 'billed', width: 14, money: true }, { header: 'Collected', key: 'paid', width: 14, money: true }, { header: 'Balance', key: 'bal', width: 14, money: true }, { header: 'Rate %', key: 'rate', width: 10, align: 'center' }], rows: fees.byCls.map((r) => ({ ...r, rate: r.rate == null ? '' : Math.round(r.rate * 10) / 10 })), totals: { cls: 'TOTAL', students: 'sum', billed: 'sum', paid: 'sum', bal: 'sum' } },
      { name: 'Attendance by class', title: 'Attendance by class', subtitle: sub, columns: [{ header: 'Class', key: 'cls', width: 14 }, { header: 'Students', key: 'students', width: 10, align: 'center' }, { header: 'Present days', key: 'present', width: 14, align: 'center' }, { header: 'Absent days', key: 'absent', width: 14, align: 'center' }, { header: 'Rate %', key: 'rate', width: 10, align: 'center' }], rows: att.rows.map((r) => ({ ...r, rate: r.rate == null ? '' : Math.round(r.rate * 10) / 10 })) },
      { name: 'Results by class', title: `Results — ${examLabel(ex)}`, subtitle: sub, columns: [{ header: 'Class', key: 'cls', width: 14 }, { header: 'Students', key: 'n', width: 10, align: 'center' }, { header: 'Average %', key: 'avg', width: 12, align: 'center' }, { header: 'Pass %', key: 'pass', width: 10, align: 'center' }, { header: 'Highest %', key: 'best', width: 12, align: 'center' }], rows: res.byCls.map((r) => ({ cls: r.cls, n: r.n, avg: Math.round(r.avg * 10) / 10, pass: Math.round(r.pass * 10) / 10, best: Math.round(r.best * 10) / 10 })) },
    ], { sub: 'School Report' })
  }

  return (
    <>
      <PageHeader serif={false} eyebrow="Insights" title="Reports" subtitle="Fees, attendance, results and students — one place for the principal to see how the school is doing."
        actions={<><select className="input !w-auto" value={range} onChange={(e) => setRange(e.target.value)}>{RANGES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select><button className="btn-primary" onClick={exportXlsx}><Download size={15} />Export Excel</button></>} />
      <div className="mb-5"><Tabs value={tab} onChange={setTab} tabs={[{ value: 'overview', label: 'Overview' }, { value: 'fees', label: 'Fees' }, { value: 'attendance', label: 'Attendance' }, { value: 'results', label: 'Results' }, { value: 'students', label: 'Students' }]} /></div>

      {tab === 'overview' && <>
        <div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Kpi icon={UsersRound} label="Students" value={db.students.length} sub={`${classes.length} classes`} c="blue" />
          <Kpi icon={Wallet} label="Collected" value={money(fees.collected)} sub={`Net ${money(net)} after expenses`} c={net >= 0 ? 'green' : 'red'} />
          <Kpi icon={ClipboardCheck} label="Attendance" value={pct1(att.rate)} sub={`Minimum ${att.min}%`} c={att.rate == null ? 'blue' : tone(att.rate, att.min + 10, att.min)} />
          <Kpi icon={GraduationCap} label={`Pass rate`} value={pct1(res.pass)} sub={ex ? examLabel(ex) : 'No results yet'} c={res.pass == null ? 'blue' : tone(res.pass, 85, 65)} />
        </div>
        <div className="grid gap-5 lg:grid-cols-2">
          <Section title="Income vs expenses (6 months)" subtitle="Fees collected against expenses and salaries paid"><Legend items={[{ k: 'paid', name: 'Collected', color: '#0f8a5f' }, { k: 'exp', name: 'Expenses + salaries', color: '#e5484d' }]} /><Lines data={fees.months} series={[{ k: 'paid', name: 'Collected', color: '#0f8a5f' }, { k: 'exp', name: 'Expenses', color: '#e5484d', dash: '6 5' }]} /></Section>
          <Section title="Attendance trend" subtitle="Daily attendance % for the selected period">{att.days.length ? <Lines data={att.days} series={[{ k: 'v', name: 'Attendance', color: '#4a63e0' }]} fmt={(v) => Math.round(v) + '%'} max={100} /> : <Empty text="No attendance registers in this period." />}</Section>
          <Section title="Fee recovery by class" subtitle="Collected vs billed">{fees.byCls.filter((r) => r.billed).map((r) => <Bar key={r.cls} label={`Class ${r.cls}`} value={r.rate} text={`${money(r.paid)} / ${money(r.billed)}`} c={tone(r.rate, 80, 50)} />)}{!fees.byCls.some((r) => r.billed) && <Empty text="No vouchers yet." />}</Section>
          <Section title="Average result by class" subtitle={ex ? examLabel(ex) : ''}>{res.byCls.map((r) => <Bar key={r.cls} label={`Class ${r.cls}`} value={r.avg} text={`${pct1(r.avg)} avg • ${pct1(r.pass)} pass`} c={tone(r.avg, 70, 50)} />)}{!res.byCls.length && <Empty text="No submitted results yet." />}</Section>
        </div></>}

      {tab === 'fees' && <>
        <div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><Kpi icon={Wallet} label="Collected (period)" value={money(fees.collected)} c="green" /><Kpi icon={TrendingUp} label="Total outstanding" value={money(fees.outstanding)} sub={`of ${money(fees.billed)} billed`} c="red" /><Kpi icon={Percent} label="Collection rate" value={pct1(fees.rate)} c={fees.rate == null ? 'blue' : tone(fees.rate, 80, 50)} /><Kpi icon={Wallet} label="Net (period)" value={money(net)} sub={`Expenses ${money(fees.expenses)}`} c={net >= 0 ? 'green' : 'red'} /></div>
        <div className="grid gap-5 lg:grid-cols-2">
          <Section title="Collected vs billed (6 months)"><Legend items={[{ k: 'paid', name: 'Collected', color: '#0f8a5f' }, { k: 'billed', name: 'Billed (by due month)', color: '#f5a524' }]} /><Lines data={fees.months} series={[{ k: 'paid', name: 'Collected', color: '#0f8a5f' }, { k: 'billed', name: 'Billed', color: '#f5a524', dash: '6 5' }]} /></Section>
          <Section title="Collection by channel">{fees.channels.length ? <Donut parts={fees.channels} center={compact(fees.collected)} /> : <Empty text="No payments in this period." />}</Section>
          <Section title="Class-wise recovery" pad={false}><TableWrap><THead cols={['Class', 'Students', 'Billed', 'Collected', 'Balance', 'Rate']} /><tbody>{fees.byCls.map((r) => <tr key={r.cls} className="border-b border-slate-100"><td className="td font-bold">{r.cls}</td><td className="td">{r.students}</td><td className="td">{money(r.billed)}</td><td className="td">{money(r.paid)}</td><td className="td font-semibold text-red-600">{money(r.bal)}</td><td className="td"><Badge tone={r.rate == null ? 'slate' : tone(r.rate, 80, 50)}>{pct1(r.rate)}</Badge></td></tr>)}</tbody></TableWrap></Section>
          <Section title="Biggest defaulters" pad={false}>{fees.top.length ? <ul>{fees.top.map((d) => <li key={d.s.id} className="flex items-center gap-3 border-b border-slate-100 px-5 py-3"><Avatar name={d.s.name} photo={d.s.photo} size={32} /><div className="min-w-0 flex-1"><div className="truncate font-semibold">{d.s.name}</div><div className="text-xs text-slate-500">Class {d.s.cls}{d.days > 0 ? ` • ${d.days} days overdue` : ''}</div></div><b className="text-red-600">{money(d.amt)}</b></li>)}</ul> : <Empty text="No outstanding dues 🎉" />}</Section>
        </div></>}

      {tab === 'attendance' && <>
        <div className="mb-5 grid gap-3 sm:grid-cols-3"><Kpi icon={ClipboardCheck} label="Attendance rate" value={pct1(att.rate)} c={att.rate == null ? 'blue' : tone(att.rate, att.min + 10, att.min)} /><Kpi icon={UsersRound} label={`Below ${att.min}%`} value={att.low.length} sub="students (top 10 shown)" c={att.low.length ? 'red' : 'green'} /><Kpi icon={ClipboardCheck} label="Days recorded" value={att.days.length} sub="last 31 shown" c="blue" /></div>
        <div className="grid gap-5 lg:grid-cols-2">
          <Section title="Daily attendance %">{att.days.length ? <Lines data={att.days} series={[{ k: 'v', name: 'Attendance', color: '#4a63e0' }]} fmt={(v) => Math.round(v) + '%'} max={100} /> : <Empty text="No attendance registers in this period." />}</Section>
          <Section title="By class" pad={false}><TableWrap><THead cols={['Class', 'Students', 'Present days', 'Absent days', 'Rate']} /><tbody>{att.rows.map((r) => <tr key={r.cls} className="border-b border-slate-100"><td className="td font-bold">{r.cls}</td><td className="td">{r.students}</td><td className="td">{r.present}</td><td className="td">{r.absent}</td><td className="td"><Badge tone={r.rate == null ? 'slate' : tone(r.rate, att.min + 10, att.min)}>{pct1(r.rate)}</Badge></td></tr>)}</tbody></TableWrap></Section>
          <Section title={`Students below ${att.min}% attendance`} pad={false} className="lg:col-span-2">{att.low.length ? <ul>{att.low.map((x) => <li key={x.s.id} className="flex items-center gap-3 border-b border-slate-100 px-5 py-3"><Avatar name={x.s.name} photo={x.s.photo} size={32} /><div className="min-w-0 flex-1"><div className="truncate font-semibold">{x.s.name}</div><div className="text-xs text-slate-500">Class {x.s.cls} • {x.absent} days absent</div></div><Badge tone="red">{pct1(x.rate)}</Badge></li>)}</ul> : <Empty text="Everyone is above the minimum attendance." />}</Section>
        </div></>}

      {tab === 'results' && <>
        <div className="mb-5 flex flex-wrap items-center gap-3"><select className="input !w-auto" value={ex} onChange={(e) => setExam(e.target.value)}>{exams.length ? exams.map((e) => <option key={e} value={e}>{examLabel(e)}</option>) : <option value="">No submitted results</option>}</select></div>
        {res.list.length ? <>
          <div className="mb-5 grid gap-3 sm:grid-cols-3"><Kpi icon={GraduationCap} label="Students graded" value={res.list.length} c="blue" /><Kpi icon={Percent} label="Average" value={pct1(res.avg)} c={tone(res.avg, 70, 50)} /><Kpi icon={TrendingUp} label="Pass rate" value={pct1(res.pass)} c={tone(res.pass, 85, 65)} /></div>
          <div className="grid gap-5 lg:grid-cols-2">
            <Section title="Class performance" pad={false}><TableWrap><THead cols={['Class', 'Students', 'Average', 'Pass', 'Highest']} /><tbody>{res.byCls.map((r) => <tr key={r.cls} className="border-b border-slate-100"><td className="td font-bold">{r.cls}</td><td className="td">{r.n}</td><td className="td">{pct1(r.avg)}</td><td className="td"><Badge tone={tone(r.pass, 85, 65)}>{pct1(r.pass)}</Badge></td><td className="td">{pct1(r.best)}</td></tr>)}</tbody></TableWrap></Section>
            <Section title="Grade distribution"><Donut parts={res.grades} center={`${res.list.length}`} /></Section>
            <Section title="Subjects — weakest first" subtitle="Average % across all classes">{res.subjects.map((s) => <Bar key={s.k} label={s.k} value={s.avg} text={`${pct1(s.avg)} avg • ${pct1(s.fail)} failing`} c={tone(s.avg, 70, 50)} />)}</Section>
            <Section title="Top 5 students" pad={false}><ul>{res.top.map((x, i) => <li key={x.s.id} className="flex items-center gap-3 border-b border-slate-100 px-5 py-3"><span className="grid h-7 w-7 place-items-center rounded-full bg-brand text-xs font-bold text-white">{i + 1}</span><Avatar name={x.s.name} photo={x.s.photo} size={32} /><div className="min-w-0 flex-1"><div className="truncate font-semibold">{x.s.name}</div><div className="text-xs text-slate-500">Class {x.s.cls}</div></div><b>{pct1(x.pct)}</b></li>)}</ul></Section>
          </div></> : <Empty text="No submitted results yet. Results appear after teachers submit marks." />}</>}

      {tab === 'students' && <div className="grid gap-5 lg:grid-cols-2">
        <Section title="Strength by class">{classes.map((c) => { const n = db.students.filter((s) => s.cls === c).length; return <Bar key={c} label={`Class ${c}`} value={(n / maxStr) * 100} text={`${n} students`} c="blue" /> })}{!classes.length && <Empty text="No students yet." />}</Section>
        <Section title="Gender split">{gender.length ? <Donut parts={gender} center={String(db.students.length)} /> : <Empty text="No students yet." />}</Section>
      </div>}
    </>
  )
}
