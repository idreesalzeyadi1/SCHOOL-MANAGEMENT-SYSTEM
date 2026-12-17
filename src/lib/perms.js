// Per-user permissions. Super Admin / Admin always have everything; others use the defaults below,
// overridden by whatever the administrator ticked for that user (profiles.permissions).
export const PERMS = [
  ['attendance', 'Mark attendance'],
  ['marks', 'Enter exam marks'],
  ['homework', 'Assign homework'],
  ['students', 'View class students'],
]
const DEFAULTS = { teacher: { attendance: true, marks: true, homework: false, students: false } }
export const can = (user, key) => {
  if (!user) return false
  if (user.role === 'super' || user.role === 'admin') return true
  const v = user.permissions?.[key]
  return v !== undefined ? !!v : !!DEFAULTS[user.role]?.[key]
}
export const effectivePerms = (p) => Object.fromEntries(PERMS.map(([k]) => [k, can({ role: p.role, permissions: p.permissions }, k)]))

// Teacher allocation: exact (class, subject) pairs. Older staff records (no `assignments` yet) are read as classes × subjects.
export const assignmentsOf = (st) => {
  if (!st) return []
  if (Array.isArray(st.assignments)) return st.assignments
  const subs = String(st.subject || '').split(/[,&/]/).map((x) => x.trim()).filter(Boolean)
  return (st.classes || []).flatMap((cls) => subs.map((subject) => ({ cls, subject })))
}
