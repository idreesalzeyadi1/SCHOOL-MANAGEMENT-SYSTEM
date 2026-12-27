import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { supabase, makeTempClient } from '../lib/supabase'
import { useAuth } from './AuthContext'
import { useToast } from '../components/ui'
import { uid, today } from '../lib/utils'
import { school } from '../config'

const Ctx = createContext(null)
export const useData = () => useContext(Ctx)

// app collection name -> Supabase table (each table: id text pk, data jsonb, created_at)
export const TABLES = {
  students: 'students', vouchers: 'vouchers', payments: 'payments', notes: 'ledger_notes', enquiries: 'enquiries',
  visitors: 'visitors', appointments: 'appointments', followUps: 'follow_ups', announcements: 'announcements',
  exams: 'exams', calendar: 'calendar_events', campuses: 'campuses', admins: 'admins', staff: 'staff', classes: 'classes',
  subjects: 'subjects', parents: 'parents', homework: 'homework', materials: 'materials', lessonPlans: 'lesson_plans',
  auditLogs: 'audit_logs', credentials: 'credentials', leaveRequests: 'leave_requests', gatePasses: 'gate_passes', admissions: 'admissions', timetable: 'timetable', settings: 'settings', expenses: 'expenses', salaries: 'salaries', payScales: 'pay_scales', claims: 'payment_claims',
}
const empty = () => ({ ...Object.fromEntries(Object.keys(TABLES).map((k) => [k, []])), attendance: {}, marks: {}, markRows: [], profiles: [], loaded: false })
const toRow = (r) => ({ id: r.id, ...(r.data || {}) })
const fromRow = ({ id, ...data }) => ({ id, data })

async function fetchAll(role) {
  const out = empty()
  const allowed = ([k]) => k !== 'credentials' || role === 'super' || role === 'admin'
  await Promise.all([
    ...Object.entries(TABLES).filter(allowed).map(async ([k, t]) => {
      const { data, error } = await supabase.from(t).select('id,data,created_at').order('created_at', { ascending: false })
      if (!error && data) out[k] = data.map(toRow)
    }),
    (async () => {
      const { data } = await supabase.from('attendance').select('id,data')
      ;(data || []).forEach((r) => { const d = r.data; const g = (out.attendance[d.key] ||= { recs: {}, locked: !!d.locked, at: d.at }); g.recs[d.studentId] = { status: d.status, remark: d.remark || '' }; g.locked = g.locked && !!d.locked })
    })(),
    (async () => {
      const { data } = await supabase.from('marks').select('id,data')
      ;(data || []).forEach((r) => { const d = r.data; out.markRows.push(d); const g = (out.marks[d.key] ||= { vals: {}, submitted: true, at: d.at, total: d.total ?? 100 }); g.vals[d.studentId] = d.value; g.submitted = g.submitted && !!d.submitted })
    })(),
    (async () => {
      const { data } = await supabase.from('profiles').select('*').order('created_at')
      out.profiles = data || []
    })(),
  ])
  out.loaded = true
  return out
}

export function DataProvider({ children }) {
  const { user } = useAuth()
  const toast = useToast()
  const [db, setDb] = useState(empty)
  const ref = useRef(db)
  ref.current = db
  { // admin-editable overrides (Academic Configuration / System Settings) win over .env values
    const c = db.settings.find((x) => x.id === 'config')
    if (c) ['name', 'tagline', 'city', 'whatsapp', 'principalName', 'bank', 'session', 'term', 'exam', 'currency'].forEach((k) => { if (c[k]) school[k] = c[k] });
    if (c) ['attFrom', 'attUntil'].forEach((k) => { if (/^\d\d:\d\d$/.test(c[k] || '')) school[k] = c[k] })
    if (c) ['passMark', 'minAttendance', 'lateFee'].forEach((k) => { if (c[k] !== undefined && c[k] !== '' && !isNaN(Number(c[k]))) school[k] = Number(c[k]) })
  }
  const uidKey = user?.uid

  const roleKey = user?.role
  const reload = useCallback(async () => { if (supabase && uidKey) setDb(await fetchAll(roleKey)) }, [uidKey, roleKey])
  useEffect(() => {
    if (!uidKey) { setDb(empty()); return }
    reload()
    const onVis = () => document.visibilityState === 'visible' && reload()
    document.addEventListener('visibilitychange', onVis)
    return () => document.removeEventListener('visibilitychange', onVis)
  }, [uidKey, reload])

  const api = useMemo(() => {
    const fail = (e) => { console.error(e); toast('Could not save: ' + (e?.message || 'permission denied')); reload() }
    const run = async (p) => { const { error } = await p; if (error) fail(error); return !error }
    const setCol = (col, fn) => setDb((d) => ({ ...d, [col]: fn(d[col]) }))
    const log = (text, by = 'System') => {
      const row = { id: uid('l'), text, by, at: new Date().toISOString(), kind: 'user' }
      setCol('auditLogs', (a) => [row, ...a].slice(0, 200))
      supabase.from('audit_logs').insert(fromRow(row)).then(() => {})
    }
    const add = (col, item) => {
      const row = { id: item.id || uid(col[0]), ...item }
      setCol(col, (a) => [row, ...a]); run(supabase.from(TABLES[col]).insert(fromRow(row))); return row
    }
    const patch = (col, id, p) => {
      const cur = ref.current[col].find((x) => x.id === id); if (!cur) return
      const next = { ...cur, ...p }
      setCol(col, (a) => a.map((x) => (x.id === id ? next : x))); run(supabase.from(TABLES[col]).update({ data: fromRow(next).data }).eq('id', id))
    }
    const remove = (col, id) => { setCol(col, (a) => a.filter((x) => x.id !== id)); run(supabase.from(TABLES[col]).delete().eq('id', id)) }
    const pad = (n) => String(n).padStart(4, '0')
    const yr = new Date().getFullYear()
    return {
      reload, add, patch, remove, log,
      addStudent: (s) => {
        const n = ref.current.students.length
        const row = add('students', { status: 'Enrolled', grn: String(100001 + n), roll: n + 1, ...s })
        log('New student enrolled: ' + s.name, 'Registrar Office'); return row.id
      },
      collectPayment: ({ voucherId, amount, channel, ref: txRef, remarks, by }) => {
        const amt = Number(amount); const v = ref.current.vouchers.find((x) => x.id === voucherId); if (!v) return null
        const rec = add('payments', { id: `REC-${yr}-${pad(ref.current.payments.length + 1)}`, voucherId, studentId: v.studentId, amount: amt, channel, ref: txRef, remarks, by, at: new Date().toISOString() })
        patch('vouchers', voucherId, { paid: Math.min(v.payable, v.paid + amt) })
        log(`Fee payment ${rec.id} recorded (${amt})`, by); return rec
      },
      // ---- online payment claims: parent submits, accountant verifies ----
      submitClaim: (c) => add('claims', { id: 'CLM-' + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 4).toUpperCase(), status: 'pending', at: new Date().toISOString(), ...c }),
      approveClaim: (claim, amount, by) => {
        let left = Number(amount); const recs = []
        for (const vid of claim.voucherIds || []) {
          const v = ref.current.vouchers.find((x) => x.id === vid); if (!v || left <= 0) continue
          const pay = Math.min(left, v.payable - v.paid); if (pay <= 0) continue
          const rec = add('payments', { id: `REC-${yr}-${pad(ref.current.payments.length + 1)}`, voucherId: vid, studentId: v.studentId, amount: pay, channel: claim.method, ref: claim.txnId, remarks: 'Online payment ' + claim.id, by, at: new Date().toISOString() })
          patch('vouchers', vid, { paid: Math.min(v.payable, v.paid + pay) }); recs.push(rec); left -= pay
        }
        log(`Online payment ${claim.id} approved (${Number(amount) - left})`, by)
        patch('claims', claim.id, { status: 'approved', approvedAmount: Number(amount) - left, receiptIds: recs.map((r) => r.id), reviewedBy: by, reviewedAt: new Date().toISOString() })
        return recs
      },
      rejectClaim: (id, reason, by) => { patch('claims', id, { status: 'rejected', reason, reviewedBy: by, reviewedAt: new Date().toISOString() }); log('Online payment claim rejected', by) },
      issueVoucher: ({ studentId, payable, label, term, due, items }) =>
        add('vouchers', { id: `VCH-${yr}-${pad(ref.current.vouchers.length + 1)}`, studentId, label, term, issue: today(), due, payable: Number(payable), paid: 0, items: items || [{ head: term || 'Fee', amount: Number(payable) }] }),
      saveSettings: (vals) => {
        const cur = ref.current.settings.find((x) => x.id === 'config')
        if (cur) patch('settings', 'config', vals); else add('settings', { id: 'config', ...vals })
        log('School settings updated', 'Administrator')
      },
      issueVouchers: (list) => {
        const max = ref.current.vouchers.reduce((m, v) => Math.max(m, Number(String(v.id).split('-').pop()) || 0), 0)
        const rows = list.map((v, i) => ({ id: `VCH-${yr}-${pad(max + i + 1)}`, studentId: v.studentId, label: v.label, term: v.term, issue: today(), due: v.due, payable: Number(v.payable), paid: 0, items: v.items }))
        setCol('vouchers', (a) => [...rows.slice().reverse(), ...a])
        // insert in chunks so a big school does not hit request limits
        for (let i = 0; i < rows.length; i += 200) run(supabase.from(TABLES.vouchers).insert(rows.slice(i, i + 200).map(fromRow)))
        return rows.length
      },
      checkoutVisitor: (id) => patch('visitors', id, { out: new Date().toISOString() }),
      saveAttendance: (key, recs, locked) => {
        const [date, cls] = key.split('|'); const at = new Date().toISOString()
        setDb((d) => ({ ...d, attendance: { ...d.attendance, [key]: { recs, locked, at } } }))
        const rows = Object.entries(recs).map(([sid, r]) => ({ id: `${key}|${sid}`, data: { key, date, cls, studentId: sid, status: r.status, remark: r.remark || '', locked, at } }))
        if (rows.length) run(supabase.from('attendance').upsert(rows))
      },
      saveMarks: (key, vals, submitted, total = 100) => {
        const [exam, cls, subject] = key.split('|'); const at = new Date().toISOString()
        const clean = Object.fromEntries(Object.entries(vals).filter(([, v]) => v !== '' && v !== undefined))
        const rows = Object.entries(clean).map(([sid, v]) => ({ id: `${key}|${sid}`, data: { key, exam, cls, subject, studentId: sid, value: Number(v), total, submitted, at } }))
        setDb((d) => ({ ...d, marks: { ...d.marks, [key]: { vals: clean, submitted, at, total } }, markRows: [...d.markRows.filter((m) => m.key !== key), ...rows.map((r) => r.data)] }))
        if (rows.length) run(supabase.from('marks').upsert(rows))
      },
      createUser: async ({ email, password, name, title, role, phone, cnic, address, assignments, classTeacherOf, permissions }) => {
        const tmp = makeTempClient()
        const { data, error } = await tmp.auth.signUp({ email: email.trim(), password, options: { data: { name } } })
        if (error) throw new Error(error.message)
        const id = data?.user?.id
        if (!id || (data.user.identities && data.user.identities.length === 0)) throw new Error('This email is already registered.')
        let teacher_id = null
        if (role === 'teacher') teacher_id = add('staff', { name, role: 'Teacher', assignments: assignments || [], subject: [...new Set((assignments || []).map((a) => a.subject))].join(', '), classes: [...new Set((assignments || []).map((a) => a.cls))], phone: phone || '', status: 'Active' }).id
        const upd = { role, name, title: title || null, phone: phone || null, cnic: cnic || null, address: address || null, teacher_id, class_teacher_of: classTeacherOf || [], permissions: permissions || {} }
        let ok = false, lastErr = ''
        for (let i = 0; i < 5 && !ok; i++) {
          const r = await supabase.from('profiles').update(upd).eq('id', id).select('id')
          ok = !r.error && r.data && r.data.length > 0
          if (r.error) { lastErr = r.error.message; break }
          if (!ok) await new Promise((res) => setTimeout(res, 500))
        }
        log('User created: ' + name + ' (' + role + ')', 'Administrator')
        await reload()
        if (!ok) throw new Error('Account created but details could not be saved' + (lastErr ? ' (' + lastErr + ')' : '') + '. Fix it, then use Edit on this user in the table — do not create it again.')
        return id
      },
      createStudentLogin: async (student, opt = {}) => {
        const email = (opt.email || `${student.grn}@${school.studentDomain}`).trim().toLowerCase()
        const alphabet = 'abcdefghjkmnpqrstuvwxyz23456789'
        const password = opt.password || Array.from({ length: 8 }, () => alphabet[Math.floor(Math.random() * alphabet.length)]).join('')
        const { data, error } = await makeTempClient().auth.signUp({ email, password, options: { data: { name: student.name } } })
        if (error) throw new Error(error.message)
        const id = data?.user?.id
        if (!id || (data.user.identities && data.user.identities.length === 0)) throw new Error('This login email is already registered.')
        let ok = false, lastErr = ''
        for (let i = 0; i < 5 && !ok; i++) {
          const r = await supabase.from('profiles').update({ role: 'student', name: student.name, title: 'Student • Class ' + student.cls, student_id: student.id }).eq('id', id).select('id')
          ok = !r.error && r.data && r.data.length > 0
          if (r.error) { lastErr = r.error.message; break }
          if (!ok) await new Promise((res) => setTimeout(res, 500))
        }
        add('credentials', { id: student.id, studentId: student.id, uid: id, email, password })
        log('Student login created: ' + student.name, 'Administrator')
        await reload()
        if (!ok) throw new Error('Login created but could not be linked' + (lastErr ? ' (' + lastErr + ')' : '') + '. Check the Student logins list.')
        return { email, password }
      },
      changeStudentPassword: async (cred, newPassword) => {
        if (!newPassword || newPassword.length < 6) throw new Error('Password must be at least 6 characters.')
        const tmp = makeTempClient()
        const { error } = await tmp.auth.signInWithPassword({ email: cred.email, password: cred.password })
        if (error) throw new Error('The saved password no longer works (the student may have changed it). ' + error.message)
        const r = await tmp.auth.updateUser({ password: newPassword })
        if (r.error) throw new Error(r.error.message)
        patch('credentials', cred.id, { password: newPassword })
        await tmp.auth.signOut()
        log('Student password changed: ' + cred.email, 'Administrator')
      },
      setProfile: async (id, p) => {
        setDb((d) => ({ ...d, profiles: d.profiles.map((x) => (x.id === id ? { ...x, ...p } : x)) }))
        await run(supabase.from('profiles').update(p).eq('id', id))
      },
    }
  }, [reload, toast])

  return <Ctx.Provider value={{ db, ...api }}>{children}</Ctx.Provider>
}
