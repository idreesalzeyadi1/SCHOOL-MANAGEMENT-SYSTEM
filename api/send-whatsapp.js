// Vercel serverless function — sends WhatsApp messages from the SERVER so the API token never reaches the browser.
// Only a logged-in Super Admin / Principal / Accountant (checked against Supabase) may call it.
//
// Server-side environment variables (Vercel › Settings › Environment Variables, NOT prefixed with VITE_):
//   WHATSAPP_PROVIDER   meta (default) | ultramsg | greenapi | waapi
//   --- meta (WhatsApp Cloud API, official) ---
//   WHATSAPP_TOKEN, WHATSAPP_PHONE_ID, WHATSAPP_TEMPLATE (approved template name), WHATSAPP_TEMPLATE_LANG (default en)
//        template body variables, in order: {{1}} student, {{2}} class, {{3}} date, {{4}} school
//   --- greenapi (Green API, plain text; link your WhatsApp number by QR) ---
//   GREENAPI_INSTANCE (idInstance), GREENAPI_TOKEN (apiTokenInstance), optional GREENAPI_HOST
//   --- waapi (waapi.app, plain text; link your WhatsApp number by QR) ---
//   WAAPI_INSTANCE (instance id, e.g. 109408), WAAPI_TOKEN (API token from WaAPI account settings)
//   --- ultramsg (UltraMsg gateway, plain text) ---
//   ULTRAMSG_INSTANCE, ULTRAMSG_TOKEN
export const config = { maxDuration: 60 }

const env = process.env
const SB_URL = env.VITE_SUPABASE_URL || env.SUPABASE_URL
const SB_KEY = env.VITE_SUPABASE_ANON_KEY || env.SUPABASE_ANON_KEY
const ALLOWED = ['super', 'admin', 'accountant']

async function who(token) {
  const h = { apikey: SB_KEY, Authorization: `Bearer ${token}` }
  const u = await fetch(`${SB_URL}/auth/v1/user`, { headers: h }); if (!u.ok) return null
  const { id } = await u.json()
  const p = await fetch(`${SB_URL}/rest/v1/profiles?id=eq.${id}&select=role`, { headers: h }); if (!p.ok) return null
  return (await p.json())[0]?.role || null
}

async function sendOne(m) {
  let to = String(m.to).replace(/\D/g, ''); if (to.startsWith('0')) to = '92' + to.slice(1)
  if (to.length < 10) return { ok: false, error: 'invalid number' }
  try {
    if (env.WHATSAPP_PROVIDER === 'waapi') {
      const r = await fetch(`https://waapi.app/api/v1/instances/${String(env.WAAPI_INSTANCE).trim()}/client/action/send-message`, { method: 'POST', headers: { Authorization: `Bearer ${env.WAAPI_TOKEN}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ chatId: `${to}@c.us`, message: String(m.text || '') }) })
      const j = await r.json().catch(() => ({})); const okk = r.ok && j.status === 'success' && (!j.data?.status || j.data.status === 'success')
      return okk ? { ok: true } : { ok: false, error: String(j.data?.message || j.data?.error || j.message || j.error || r.status) }
    }
    if (env.WHATSAPP_PROVIDER === 'greenapi') {
      const id = String(env.GREENAPI_INSTANCE || '').trim()
      const host = env.GREENAPI_HOST || (id.length >= 10 ? `https://${id.slice(0, 4)}.api.greenapi.com` : 'https://api.green-api.com')
      const r = await fetch(`${host}/waInstance${id}/sendMessage/${env.GREENAPI_TOKEN}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ chatId: `${to}@c.us`, message: String(m.text || '') }) })
      const j = await r.json().catch(() => ({})); return r.ok && j.idMessage ? { ok: true } : { ok: false, error: String(j.message || j.error || r.status) }
    }
    if ((env.WHATSAPP_PROVIDER || 'meta') === 'ultramsg') {
      const r = await fetch(`https://api.ultramsg.com/${env.ULTRAMSG_INSTANCE}/messages/chat`, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ token: env.ULTRAMSG_TOKEN, to: '+' + to, body: String(m.text || '') }) })
      const j = await r.json().catch(() => ({})); return r.ok && !j.error ? { ok: true } : { ok: false, error: String(j.error || r.status) }
    }
    const vars = (m.vars || []).slice(0, 4).map((t) => ({ type: 'text', text: String(t ?? '-').slice(0, 200) }))
    const r = await fetch(`https://graph.facebook.com/v20.0/${env.WHATSAPP_PHONE_ID}/messages`, { method: 'POST', headers: { Authorization: `Bearer ${env.WHATSAPP_TOKEN}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ messaging_product: 'whatsapp', to, type: 'template', template: { name: env.WHATSAPP_TEMPLATE, language: { code: env.WHATSAPP_TEMPLATE_LANG || 'en' }, components: [{ type: 'body', parameters: vars }] } }) })
    const j = await r.json().catch(() => ({})); return r.ok ? { ok: true } : { ok: false, error: j.error?.message || String(r.status) }
  } catch (e) { return { ok: false, error: e.message } }
}

export default async function handler(req, res) {
  if (req.method === 'GET') return res.status(200).json({ configured: env.WHATSAPP_PROVIDER === 'waapi' ? !!(env.WAAPI_INSTANCE && env.WAAPI_TOKEN) : env.WHATSAPP_PROVIDER === 'greenapi' ? !!(env.GREENAPI_INSTANCE && env.GREENAPI_TOKEN) : (env.WHATSAPP_PROVIDER || 'meta') === 'ultramsg' ? !!(env.ULTRAMSG_INSTANCE && env.ULTRAMSG_TOKEN) : !!(env.WHATSAPP_TOKEN && env.WHATSAPP_PHONE_ID && env.WHATSAPP_TEMPLATE) })
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' })
  const token = (req.headers.authorization || '').replace(/^Bearer /i, '')
  if (!token || !SB_URL || !SB_KEY) return res.status(401).json({ error: 'Not signed in' })
  const role = await who(token).catch(() => null)
  if (!ALLOWED.includes(role)) return res.status(403).json({ error: 'Not allowed' })
  const msgs = Array.isArray(req.body?.messages) ? req.body.messages.slice(0, 50) : []
  const results = []
  for (let i = 0; i < msgs.length; i += 8) results.push(...(await Promise.all(msgs.slice(i, i + 8).map(sendOne))))
  res.status(200).json({ results })
}
