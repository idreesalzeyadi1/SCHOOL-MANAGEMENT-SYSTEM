import { createContext, useContext, useEffect, useState } from 'react'
import { supabase, supabaseReady } from '../lib/supabase'

const Ctx = createContext(null)
export const useAuth = () => useContext(Ctx)

async function loadProfile(session) {
  if (!session) return null
  const { data, error } = await supabase.from('profiles').select('*').eq('id', session.user.id).maybeSingle()
  const p = data || {}
  const why = error ? 'Error: ' + error.message : data ? '' : 'No profile row found for this user id'
  return { uid: session.user.id, email: session.user.email, name: p.name || session.user.email, title: p.title || '', role: p.role || 'pending', disabled: !!p.disabled, why, studentId: p.student_id || null, phone: p.phone || '', cnic: p.cnic || '', address: p.address || '', permissions: p.permissions || {}, classTeacherOf: p.class_teacher_of || [], teacherId: p.teacher_id || null, photo: p.photo || '' }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(supabaseReady)

  useEffect(() => {
    if (!supabaseReady) return
    let alive = true
    // NOTE: never await Supabase calls directly inside onAuthStateChange (it deadlocks) — defer with setTimeout.
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      setTimeout(async () => {
        let u = null
        try { u = await loadProfile(session) } catch (e) { console.error(e) }
        if (alive) { setUser(u); setLoading(false) }
      }, 0)
    })
    // safety net: if the auth lock/network hangs, show the login page instead of loading forever
    const guard = setTimeout(() => { if (alive) setLoading(false) }, 6000)
    return () => { alive = false; clearTimeout(guard); sub.subscription.unsubscribe() }
  }, [])

  const login = async (email, password) => {
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
    if (error) throw new Error(error.message)
  }
  const refresh = async () => { const { data } = await supabase.auth.getSession(); setUser(await loadProfile(data.session)) }
  const logout = async () => { await supabase.auth.signOut(); setUser(null) }
  return <Ctx.Provider value={{ user, loading, login, logout, refresh, ready: supabaseReady }}>{children}</Ctx.Provider>
}
