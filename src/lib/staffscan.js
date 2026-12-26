import { supabase } from './supabase'
const getPos = () => new Promise((res) => {
  if (!navigator.geolocation) return res(null)
  navigator.geolocation.getCurrentPosition((p) => res({ lat: p.coords.latitude, lng: p.coords.longitude }), () => res(null), { enableHighAccuracy: true, timeout: 9000, maximumAge: 15000 })
})
// The signed-in staff member scans the school QR: first scan = check-in, later scan = check-out.
export async function markStaffScan(token) {
  let r = await supabase.rpc('staff_scan', { p_token: token, p_lat: null, p_lng: null })
  if (r.data?.error === 'LOCATION_REQUIRED') {
    const pos = await getPos()
    if (!pos) return { ok: false, error: 'This school needs your location to mark attendance. Allow location access for this site and scan again.' }
    r = await supabase.rpc('staff_scan', { p_token: token, p_lat: pos.lat, p_lng: pos.lng })
  }
  if (r.error) return { ok: false, error: /staff_scan/.test(r.error.message) ? 'Staff QR attendance is not set up yet. Ask the administrator to run the latest schema.sql.' : r.error.message }
  return r.data || { ok: false, error: 'No response' }
}
export const staffTokenFrom = (text) => (String(text).match(/staff-scan\/([A-Za-z0-9]+)/) || [])[1] || null
export const staffQrUrl = (token) => `${location.origin}${location.pathname}#/staff-scan/${token}`
export const hhmm = (t) => (t ? new Date(t).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : '—')
