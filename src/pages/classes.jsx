import { useMemo, useState } from 'react'
import { Pencil, Plus, Trash2, AlertTriangle } from 'lucide-react'
import { useData } from '../context/DataContext'
import { Badge, Empty, Field, Modal, PageHeader, Section, useToast } from '../components/ui'

export const gradeOf = (c) => c.grade ?? (String(c.name).lastIndexOf('-') > 0 ? String(c.name).slice(0, String(c.name).lastIndexOf('-')) : c.name)
export const sectionOf = (c) => c.section ?? (String(c.name).lastIndexOf('-') > 0 ? String(c.name).slice(String(c.name).lastIndexOf('-') + 1) : '')
const nameOf = (g, s) => (s ? `${g}-${s}` : g)
const same = (a, b) => String(a).trim().toLowerCase() === String(b).trim().toLowerCase()

// Classes & Sections — Principal and Super Admin. Classes are chosen from here everywhere else (no free typing).
export default function ClassesPage() {
  const { db, add, patch, remove, setProfile } = useData(); const toast = useToast()
  const [modal, setModal] = useState(null) // {kind:'class'} | {kind:'section', grade} | {kind:'edit', c}
  const [f, setF] = useState({ grade: '', sections: '', section: '' })
  const classes = useMemo(() => db.classes.map((c) => ({ ...c, grade: gradeOf(c), section: sectionOf(c) })).sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true })), [db.classes])
  const grades = [...new Set(classes.map((c) => c.grade))]
  const known = new Set(classes.map((c) => c.name.toLowerCase()))
  const strength = (n) => db.students.filter((s) => s.cls === n).length
  const teacherOf = (n) => db.profiles.find((p) => (p.class_teacher_of || []).includes(n))?.name
  const [subIn, setSubIn] = useState({})
  const subjectsOfGrade = (g) => classes.find((c) => c.grade === g && (c.subjects || []).length)?.subjects || []
  const setSubjects = (g, arr) => classes.filter((c) => c.grade === g).forEach((c) => patch('classes', c.id, { subjects: arr }))
  const addSubject = (g) => { const v = (subIn[g] || '').trim(); if (!v) return; const cur = subjectsOfGrade(g); if (cur.some((x) => same(x, v))) return toast('Already added'); setSubjects(g, [...cur, v]); setSubIn({ ...subIn, [g]: '' }) }
  const subjectNames = [...new Set([...db.subjects.map((s) => s.name), ...classes.flatMap((c) => c.subjects || [])].filter(Boolean))]
  const stray = [...new Set(db.students.map((s) => s.cls).filter((c) => c && !known.has(String(c).toLowerCase())))]

  const open = (m, init = {}) => { setF({ grade: '', sections: '', section: '', ...init }); setModal(m) }
  const exists = (n) => known.has(n.toLowerCase())

  const saveClass = () => {
    const g = f.grade.trim(); if (!g) return toast('Class name is required')
    const secs = [...new Set(f.sections.split(',').map((x) => x.trim().toUpperCase()).filter(Boolean))]
    const names = (secs.length ? secs : ['']).map((s) => nameOf(g, s))
    const dup = names.filter(exists); if (dup.length) return toast('Already exists: ' + dup.join(', '))
    names.forEach((n, i) => add('classes', { name: n, grade: g, section: (secs.length ? secs : [''])[i], subjects: subjectsOfGrade(g) }))
    toast(`${names.length} section(s) added to ${g}`); setModal(null)
  }
  const saveSection = () => {
    const s = f.section.trim().toUpperCase(); if (!s) return toast('Section is required')
    const n = nameOf(modal.grade, s); if (exists(n)) return toast(n + ' already exists')
    add('classes', { name: n, grade: modal.grade, section: s, subjects: subjectsOfGrade(modal.grade) }); toast(n + ' added'); setModal(null)
  }
  const saveEdit = () => {
    const c = modal.c; const g = f.grade.trim(); const s = f.section.trim().toUpperCase(); if (!g) return toast('Class name is required')
    const n = nameOf(g, s)
    if (!same(n, c.name) && exists(n)) return toast(n + ' already exists')
    patch('classes', c.id, { name: n, grade: g, section: s })
    if (n !== c.name) {
      db.students.filter((x) => x.cls === c.name).forEach((x) => patch('students', x.id, { cls: n, grade: g, section: s }))
      db.staff.filter((x) => (x.classes || []).includes(c.name)).forEach((x) => patch('staff', x.id, { classes: x.classes.map((y) => (y === c.name ? n : y)) }))
      db.profiles.filter((p) => (p.class_teacher_of || []).includes(c.name)).forEach((p) => setProfile(p.id, { class_teacher_of: p.class_teacher_of.map((y) => (y === c.name ? n : y)) }))
      db.homework.filter((x) => x.cls === c.name).forEach((x) => patch('homework', x.id, { cls: n }))
      db.timetable.filter((x) => x.cls === c.name).forEach((x) => patch('timetable', x.id, { cls: n }))
    }
    toast('Saved'); setModal(null)
  }
  const del = (c) => { if (strength(c.name)) return toast('Move the students out of this class first'); if (window.confirm(`Delete ${c.name}?`)) remove('classes', c.id) }
  const moveStray = (from, to) => { if (!to) return; db.students.filter((s) => s.cls === from).forEach((s) => { const c = classes.find((x) => x.name === to); patch('students', s.id, { cls: to, grade: c.grade, section: c.section }) }); toast(`Moved to ${to}`) }

  return (
    <>
      <PageHeader eyebrow="Academics" title="Classes & Sections" subtitle="Define each class once with its sections. Admissions and attendance pick from this list." actions={<button className="btn-primary" onClick={() => open({ kind: 'class' })}><Plus size={15} />Add class</button>} />

      {stray.length > 0 && (
        <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50 p-4">
          <div className="mb-2 flex items-center gap-2 text-sm font-bold text-amber-800"><AlertTriangle size={16} />Students in classes that are not defined</div>
          <div className="space-y-2">{stray.map((c) => (
            <div key={c} className="flex flex-wrap items-center gap-3 text-sm"><Badge tone="amber">{c}</Badge><span className="text-slate-600">{db.students.filter((s) => s.cls === c).length} student(s) — move to:</span>
              <select className="input !w-auto" defaultValue="" onChange={(e) => moveStray(c, e.target.value)}><option value="">Select class…</option>{classes.map((x) => <option key={x.id} value={x.name}>{x.name}</option>)}</select></div>))}</div>
          {!classes.length && <div className="mt-2 text-xs text-amber-700">Add your classes first, then move these students.</div>}
        </div>
      )}

      {grades.length ? <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">{grades.map((g) => {
        const list = classes.filter((c) => c.grade === g)
        return (
          <div key={g} className="card p-5">
            <div className="mb-3 flex items-center justify-between"><div className="text-lg font-bold">Class {g}</div><button className="btn-soft !py-1.5" onClick={() => open({ kind: 'section', grade: g })}><Plus size={13} />Add section</button></div>
            <div className="divide-y divide-slate-100">{list.map((c) => (
              <div key={c.id} className="flex items-center justify-between gap-2 py-2.5">
                <div><div className="font-semibold">{c.name}{c.section ? <span className="ml-2 text-xs font-normal text-slate-400">Section {c.section}</span> : null}</div><div className="text-xs text-slate-500">{strength(c.name)} students • Class teacher: {teacherOf(c.name) || '—'}</div></div>
                <div className="flex gap-1"><button className="rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-brand" title="Edit" onClick={() => open({ kind: 'edit', c }, { grade: c.grade, section: c.section })}><Pencil size={15} /></button><button className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600" title="Delete" onClick={() => del(c)}><Trash2 size={15} /></button></div>
              </div>))}</div>
            <div className="mt-4 border-t border-slate-100 pt-3">
              <div className="label mb-2">Subjects of Class {g} (same for all sections)</div>
              <div className="mb-2 flex flex-wrap gap-1.5">{subjectsOfGrade(g).map((s) => <span key={s} className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-brand">{s}<button className="text-slate-400 hover:text-red-600" onClick={() => setSubjects(g, subjectsOfGrade(g).filter((x) => x !== s))}>×</button></span>)}{!subjectsOfGrade(g).length && <span className="text-xs text-slate-400">No subjects yet</span>}</div>
              <div className="flex gap-2"><input className="input !py-1.5" list="subject-opts" placeholder="Add subject…" value={subIn[g] || ''} onChange={(e) => setSubIn({ ...subIn, [g]: e.target.value })} onKeyDown={(e) => e.key === 'Enter' && addSubject(g)} /><button className="btn-soft !py-1.5" onClick={() => addSubject(g)}>Add</button></div>
            </div>
          </div>)
      })}</div> : <Section><Empty text="No classes yet. Click “Add class” — for example class 10 with sections A, B." /></Section>}

      <datalist id="subject-opts">{subjectNames.map((s) => <option key={s} value={s} />)}</datalist>
      <Modal open={!!modal} onClose={() => setModal(null)} title={modal?.kind === 'class' ? 'Add class' : modal?.kind === 'section' ? `Add section to Class ${modal.grade}` : 'Edit class / section'}
        footer={<><button className="btn-soft" onClick={() => setModal(null)}>Cancel</button><button className="btn-primary" onClick={modal?.kind === 'class' ? saveClass : modal?.kind === 'section' ? saveSection : saveEdit}>Save</button></>}>
        <div className="space-y-4">
          {modal?.kind === 'class' && <>
            <Field label="Class" required hint="Write it one way only, e.g. 10TH or 10 — it is reused everywhere."><input className="input" list="grade-opts" value={f.grade} onChange={(e) => setF({ ...f, grade: e.target.value })} /><datalist id="grade-opts">{grades.map((g) => <option key={g} value={g} />)}</datalist></Field>
            <Field label="Sections" hint="Comma separated, e.g. A, B. Leave empty if the class has no sections."><input className="input" value={f.sections} onChange={(e) => setF({ ...f, sections: e.target.value })} /></Field></>}
          {modal?.kind === 'section' && <Field label="Section" required hint="e.g. B"><input className="input" autoFocus value={f.section} onChange={(e) => setF({ ...f, section: e.target.value })} /></Field>}
          {modal?.kind === 'edit' && <>
            <Field label="Class" required><input className="input" value={f.grade} onChange={(e) => setF({ ...f, grade: e.target.value })} /></Field>
            <Field label="Section"><input className="input" value={f.section} onChange={(e) => setF({ ...f, section: e.target.value })} /></Field>
            <div className="rounded-lg bg-slate-50 p-3 text-xs text-slate-500">Renaming also updates its students, teachers' class lists, class teacher, homework and timetable. Old attendance and marks stay under the old name.</div></>}
        </div>
      </Modal>
    </>
  )
}
