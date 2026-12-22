import { useRef } from 'react'
import { Camera, X } from 'lucide-react'
import { useToast } from './ui'

// Resize + compress an image file to a small WebP data-URL (passport style 3:4).
export async function toWebp(file, w = 240, h = 300, q = 0.78) {
  const url = URL.createObjectURL(file)
  try {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url })
    const c = document.createElement('canvas'); c.width = w; c.height = h
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, w, h)
    const r = Math.max(w / img.width, h / img.height) // cover-crop, keep top (faces)
    const dw = img.width * r, dh = img.height * r
    x.drawImage(img, (w - dw) / 2, Math.min(0, (h - dh) * 0.25), dw, dh)
    let out = c.toDataURL('image/webp', q)
    if (!out.startsWith('data:image/webp')) out = c.toDataURL('image/jpeg', q)
    return out
  } finally { URL.revokeObjectURL(url) }
}

export default function PhotoInput({ value, onChange, compact }) {
  const ref = useRef(); const toast = useToast()
  const pick = async (e) => {
    const file = e.target.files?.[0]; e.target.value = ''
    if (!file) return
    if (!file.type.startsWith('image/')) return toast('Please choose an image file')
    try { onChange(await toWebp(file)) } catch { toast('Could not read this image') }
  }
  if (compact) return (
    <div className="mt-4 flex flex-wrap justify-center gap-2">
      <button type="button" className="btn-soft !py-1.5" onClick={() => ref.current.click()}><Camera size={14} />{value ? 'Change picture' : 'Upload picture'}</button>
      {value && <button type="button" className="btn-soft !py-1.5" onClick={() => onChange('')}><X size={13} />Remove</button>}
      <input ref={ref} type="file" accept="image/*" className="hidden" onChange={pick} />
    </div>
  )
  return (
    <div className="flex items-center gap-4">
      <div className="grid h-24 w-[77px] shrink-0 place-items-center overflow-hidden rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 text-slate-400">
        {value ? <img src={value} alt="" className="h-full w-full object-cover" /> : <Camera size={22} />}
      </div>
      <div className="text-sm">
        <div className="flex gap-2">
          <button type="button" className="btn-soft !py-1.5" onClick={() => ref.current.click()}>{value ? 'Change photo' : 'Upload photo'}</button>
          {value && <button type="button" className="btn-soft !py-1.5" onClick={() => onChange('')}><X size={13} />Remove</button>}
        </div>
        <div className="mt-1 text-xs text-slate-500">Auto-converted to a small WebP. Used on ID card, report card and gate pass.</div>
      </div>
      <input ref={ref} type="file" accept="image/*" className="hidden" onChange={pick} />
    </div>
  )
}
