import { useEffect, useRef, useState } from 'react'
import jsQR from 'jsqr'
import { CameraOff } from 'lucide-react'

// Live camera QR scanner (jsQR). Calls onScan(text) when a code is seen (same code is repeated at most every 2.5s).
export default function QrScanner({ onScan, paused = false, className = '' }) {
  const vid = useRef(null), cv = useRef(null); const [err, setErr] = useState(''); const [ready, setReady] = useState(false)
  const cb = useRef(onScan); cb.current = onScan
  const pz = useRef(paused); pz.current = paused
  useEffect(() => {
    let stream, timer, stop = false, last = '', lastAt = 0
    ;(async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error('Camera is not available here. Open the app with its https link in Chrome or Safari.')
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 } }, audio: false })
        if (stop) { stream.getTracks().forEach((t) => t.stop()); return }
        const v = vid.current; v.srcObject = stream; v.setAttribute('playsinline', 'true'); await v.play(); setReady(true)
        const ctx = cv.current.getContext('2d', { willReadFrequently: true })
        const tick = () => {
          if (stop) return
          if (v.readyState >= 2 && v.videoWidth && !pz.current) {
            const w = 640, h = Math.round((w * v.videoHeight) / v.videoWidth); cv.current.width = w; cv.current.height = h
            ctx.drawImage(v, 0, 0, w, h)
            const img = ctx.getImageData(0, 0, w, h); const c = jsQR(img.data, w, h, { inversionAttempts: 'attemptBoth' })
            if (c?.data && (c.data !== last || Date.now() - lastAt > 2500)) { last = c.data; lastAt = Date.now(); cb.current(c.data) }
          }
          timer = setTimeout(tick, 110)
        }
        tick()
      } catch (e) { setErr(e.name === 'NotAllowedError' ? 'Camera permission was denied. Allow camera access for this site in the browser settings, then reload.' : e.message || 'Could not start the camera') }
    })()
    return () => { stop = true; clearTimeout(timer); stream?.getTracks().forEach((t) => t.stop()) }
  }, [])
  if (err) return <div className={`flex aspect-square flex-col items-center justify-center gap-3 rounded-2xl bg-slate-100 p-6 text-center text-sm text-slate-600 ${className}`}><CameraOff size={32} className="text-slate-400" />{err}</div>
  return (
    <div className={`relative aspect-square overflow-hidden rounded-2xl bg-black ${className}`}>
      <video ref={vid} muted playsInline className="h-full w-full object-cover" /><canvas ref={cv} className="hidden" />
      <div className="pointer-events-none absolute inset-[14%] rounded-2xl border-[3px] border-white/80 shadow-[0_0_0_999px_rgba(0,0,0,.35)]" />
      {!ready && <div className="absolute inset-0 grid place-items-center text-sm text-white/80">Starting camera…</div>}
    </div>
  )
}
export const beep = (ok = true) => { try { const c = new (window.AudioContext || window.webkitAudioContext)(); const o = c.createOscillator(), g = c.createGain(); o.frequency.value = ok ? 880 : 220; o.type = 'sine'; g.gain.value = 0.15; o.connect(g); g.connect(c.destination); o.start(); o.stop(c.currentTime + (ok ? 0.12 : 0.3)); navigator.vibrate?.(ok ? 60 : [120, 60, 120]) } catch { /* ignore */ } }
