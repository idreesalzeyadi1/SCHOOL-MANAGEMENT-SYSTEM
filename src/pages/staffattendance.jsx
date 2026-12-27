import { useCallback, useEffect, useMemo, useState } from 'react'
import QRCode from 'qrcode'
import { Download, LocateFixed, Printer, RefreshCw, Save } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useData } from '../context/DataContext'
import { useAuth } from '../context/AuthContext'
import { Avatar, Badge, Empty, Field, PageHeader, Section, Stat, TableWrap, THead, Tabs, useToast } from '../components/ui'
import { school } from '../config'
import { STATUS } from './myattendance'
import { hhmm, staffQrUrl } from '../lib/staffscan'
import { printStaffQr } from '../lib/print'
import { downloadWorkbook } from '../lib/excel'
import { fmtDate, today } from '../lib/utils'

const rnd = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => (b % 36).toString(36)).join('')
const dim = (m) => { const [y, mo] = m.split('-').map(Number); return new Date(y, mo, 0).getDate() }

export default function StaffAttendance() {
  const { db, saveSettings } = useData(); const { user } = useAuth(); const toast = useToast()
  const [win, setWin] = useState({ from: school.attFrom || '04:00', until: school.attUntil || '14:00' })
  useEffect(() => { setWin({ from: school.attFrom || '04:00', until: school.attUntil || '14:00' }) }, [db.settings])
  const [tab, setTab] = useState('today'); const [rows, setRows] = useState([]); const [err, setErr] = useState('')
  const [month, setMonth] = useState(today().slice(0, 7)); const [cfg, setCfg] = useState(null); const [qr, setQr] = useState('')
  const staff = useMemo(() => db.profiles.filter((p) => p.role && !['student', 'pending'].includes(p.role) && !p.disabled).sort((a, b) => (a.name || '').localeCompare(b.name || '')), [db.profiles])
  const load = useCallback(async () => {
    const from = month + '-01', to = month + '-31'
    const { data, error } = await supabase.from('staff_attendance').select('*').gte('date', from).lte('date', to)
    if (error) setErr(/staff_attendance/.test(error.message) ? 'Run the latest supabase/schema.sql first.' : error.message); else { setErr(''); setRows(data || []) }
  }, [month])
  useEffect(() => { load() }, [load])
  useEffect(() => { supabase.from('staff_qr').select('*').eq('id', 1).maybeSingle().then(({ data }) => data && setCfg(data)) }, [])
  useEffect(() => { if (cfg?.token) QRCode.toDataURL(staffQrUrl(cfg.token), { width: 360, margin: 1 }).then(setQr) }, [cfg?.token])

  const by = useMemo(() => { const m = {}; rows.forEach((r) => { (m[r.uid] ||= {})[r.date] = r }); return m }, [rows])
  const td = today()
  const setStatus = async (p, status) => {
    const old = by[p.id]?.[td]; const row = { id: `${td}|${p.id}`, uid: p.id, date: td, name: p.name, role: p.role, status, check_in: old?.check_in || null, check_out: old?.check_out || null, note: old?.note || '', by: user.name }
    const { error } = await supabase.from('staff_attendance').upsert(row); if (error) return toast(error.message); load()
  }
  const todayRows = staff.map((p) => by[p.id]?.[td]); const cnt = (s) => todayRows.filter((r) => r?.status === s).length
  const saveCfg = async (patch) => { const next = { ...cfg, ...patch }; const { error } = await supabase.from('staff_qr').upsert(next); if (error) return toast(error.message); setCfg(next); toast('Saved') }
  const here = () => navigator.geolocation?.getCurrentPosition((p) => setCfg((c) => ({ ...c, lat: +p.coords.latitude.toFixed(6), lng: +p.coords.longitude.toFixed(6) })), () => toast('Location permission denied'), { enableHighAccuracy: true })

  const days = Array.from({ length: dim(month) }, (_, i) => i + 1)
  const dstr = (d) => `${month}-${String(d).padStart(2, '0')}`
  const off = (d) => new Date(dstr(d)).getDay() === 0
  const cell = (p, d) => { const r = by[p.id]?.[dstr(d)]; if (r) return r.status; if (off(d) || dstr(d) > td) return ''; return 'A' }
  const tot = (p, s) => days.filter((d) => cell(p, d) === s).length
  const exportXl = () => downloadWorkbook(`Staff attendance ${month}.xlsx`, [{ name: month, title: 'Staff Attendance — ' + month, subtitle: 'P = present, L = late, A = absent, V = leave', columns: [{ key: 'n', header: 'Name', width: 24 }, { key: 'r', header: 'Role', width: 12 }, ...days.map((d) => ({ key: 'd' + d, header: String(d), width: 4.5, align: 'center' })), ...['P', 'L', 'A', 'V'].map((s) => ({ key: 't' + s, header: s, width: 6, align: 'center' }))], rows: staff.map((p) => ({ n: p.name, r: p.role, ...Object.fromEntries(days.map((d) => ['d' + d, cell(p, d) || (off(d) ? '·' : '')])), ...Object.fromEntries(['P', 'L', 'A', 'V'].map((s) => ['t' + s, tot(p, s)])) })) }], { sub: 'Staff Attendance' })

  return (
    <>
      <PageHeader serif={false} eyebrow="Staff" title="Staff Attendance" subtitle="Check-in / check-out from the school QR, with manual correction." />
      {err && <div className="mb-4 rounded-xl bg-amber-50 p-4 text-sm text-amber-800">{err}</div>}
      <div className="mb-4"><Tabs tabs={[{ value: 'today', label: 'Today' }, { value: 'month', label: 'Monthly' }, { value: 'qr', label: 'School QR & settings' }]} value={tab} onChange={setTab} /></div>
      {tab === 'today' && <>
        <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4"><Stat label="Present" value={cnt('P')} icon={Save} tone="green" /><Stat label="Late" value={cnt('L')} icon={Save} tone="amber" /><Stat label="On leave" value={cnt('V')} icon={Save} tone="blue" /><Stat label="Not arrived" value={todayRows.filter((r) => !r || r.status === 'A').length} icon={Save} tone="red" /></div>
        <Section pad={false} title={fmtDate(td)}>{staff.length ? <TableWrap><THead cols={['Staff', 'Status', 'In', 'Out', 'Mark']} /><tbody>{staff.map((p) => { const r = by[p.id]?.[td]; return <tr key={p.id} className="border-b border-slate-100"><td className="td"><div className="flex items-center gap-3"><Avatar name={p.name} photo={p.photo} size={32} /><div><div className="font-semibold">{p.name}</div><div className="text-xs capitalize text-slate-500">{p.role}</div></div></div></td><td className="td">{r ? <Badge tone={STATUS[r.status]?.[1]}>{STATUS[r.status]?.[0]}</Badge> : <span className="text-xs text-slate-400">Not arrived</span>}</td><td className="td">{hhmm(r?.check_in)}</td><td className="td">{hhmm(r?.check_out)}</td><td className="td"><div className="flex gap-1">{['P', 'L', 'A', 'V'].map((s) => <button key={s} onClick={() => setStatus(p, s)} className={`h-8 w-8 rounded-lg text-xs font-bold ${r?.status === s ? 'bg-brand text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>{s}</button>)}</div></td></tr> })}</tbody></TableWrap> : <Empty text="No staff accounts yet." />}</Section></>}
      {tab === 'month' && <Section pad={false} title="Monthly register" right={<div className="flex gap-2"><input type="month" className="input !w-auto" value={month} onChange={(e) => setMonth(e.target.value)} /><button className="btn-soft" onClick={exportXl}><Download size={15} />Excel</button></div>}>
        <div className="overflow-x-auto"><table className="min-w-full text-xs"><thead><tr className="bg-slate-50 text-left"><th className="sticky left-0 bg-slate-50 px-3 py-2">Staff</th>{days.map((d) => <th key={d} className={`px-1 py-2 text-center ${off(d) ? 'text-slate-300' : ''}`}>{d}</th>)}{['P', 'L', 'A', 'V'].map((s) => <th key={s} className="px-2 text-center">{s}</th>)}</tr></thead>
          <tbody>{staff.map((p) => <tr key={p.id} className="border-t border-slate-100"><td className="sticky left-0 whitespace-nowrap bg-white px-3 py-2 font-semibold">{p.name}</td>{days.map((d) => { const c = cell(p, d); return <td key={d} className={`px-1 text-center font-bold ${c === 'P' ? 'text-emerald-600' : c === 'L' ? 'text-amber-600' : c === 'A' ? 'text-red-500' : c === 'V' ? 'text-indigo-600' : 'text-slate-200'}`}>{c || (off(d) ? '·' : '')}</td> })}{['P', 'L', 'A', 'V'].map((s) => <td key={s} className="px-2 text-center font-bold">{tot(p, s)}</td>)}</tr>)}</tbody></table></div></Section>}
      {tab === 'qr' && (cfg ? <div className="grid gap-5 lg:grid-cols-2">
        <Section title="School QR"><div className="text-center">{qr && <img src={qr} alt="Staff QR" className="mx-auto h-60 w-60" />}<p className="mt-2 text-xs text-slate-500">Print and stick it at the school gate / staff room. Staff scan with the in-app scanner or any phone camera.</p>
          <div className="mt-4 flex justify-center gap-2"><button className="btn-primary" onClick={() => printStaffQr(staffQrUrl(cfg.token))}><Printer size={15} />Print poster</button><button className="btn-soft" onClick={() => confirm('Old printed QR codes will stop working. Continue?') && saveCfg({ token: rnd() })}><RefreshCw size={15} />Replace QR</button></div></div></Section>
        <Section title="Settings"><div className="grid gap-3 sm:grid-cols-2">
          <label className="col-span-2 flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={!!cfg.enabled} onChange={(e) => setCfg({ ...cfg, enabled: e.target.checked })} />Staff QR attendance enabled</label>
          <Field label="School start time"><input type="time" className="input" value={(cfg.start_time || '').slice(0, 5)} onChange={(e) => setCfg({ ...cfg, start_time: e.target.value })} /></Field>
          <Field label="Late after"><input type="time" className="input" value={(cfg.late_after || '').slice(0, 5)} onChange={(e) => setCfg({ ...cfg, late_after: e.target.value })} /></Field>
          <Field label="Check-in opens at" hint="Earliest time a scan counts as check-in."><input type="time" className="input" value={(cfg.checkin_from || '04:00').slice(0, 5)} onChange={(e) => setCfg({ ...cfg, checkin_from: e.target.value })} /></Field>
          <Field label="Check-in closes at" hint="After this, check-in is refused. Check-out still works."><input type="time" className="input" value={(cfg.checkin_until || '14:00').slice(0, 5)} onChange={(e) => setCfg({ ...cfg, checkin_until: e.target.value })} /></Field>
          <Field label="Min. minutes between scans" hint="Stops accidental check-out right after check-in."><input type="number" className="input" value={cfg.min_gap_min ?? 10} onChange={(e) => setCfg({ ...cfg, min_gap_min: +e.target.value })} /></Field>
          <Field label="Allowed radius (metres)" hint="Only used when a location is set."><input type="number" className="input" value={cfg.radius_m ?? 150} onChange={(e) => setCfg({ ...cfg, radius_m: +e.target.value })} /></Field>
          <Field label="Latitude"><input className="input" value={cfg.lat ?? ''} onChange={(e) => setCfg({ ...cfg, lat: e.target.value === '' ? null : +e.target.value })} /></Field>
          <Field label="Longitude"><input className="input" value={cfg.lng ?? ''} onChange={(e) => setCfg({ ...cfg, lng: e.target.value === '' ? null : +e.target.value })} /></Field>
          <div className="col-span-2 flex flex-wrap gap-2"><button className="btn-soft" onClick={here}><LocateFixed size={15} />Use my current location (stand at school)</button><button className="btn-soft" onClick={() => setCfg({ ...cfg, lat: null, lng: null })}>Disable location check</button></div>
          <div className="col-span-2 mt-2 border-t border-slate-100 pt-3 text-sm font-bold">Student card scanning (teachers)</div>
          <Field label="Scanning opens at"><input type="time" className="input" value={win.from} onChange={(e) => setWin({ ...win, from: e.target.value })} /></Field>
          <Field label="Scanning closes at" hint="Teachers cannot scan student cards outside this time."><input type="time" className="input" value={win.until} onChange={(e) => setWin({ ...win, until: e.target.value })} /></Field>
          <div className="col-span-2"><button className="btn-primary" onClick={() => { saveSettings({ attFrom: win.from, attUntil: win.until }); saveCfg({}) }}><Save size={15} />Save settings</button></div></div></Section></div> : <Section><Empty text="Staff QR is not set up. Run the latest supabase/schema.sql." /></Section>)}
    </>
  )
}
