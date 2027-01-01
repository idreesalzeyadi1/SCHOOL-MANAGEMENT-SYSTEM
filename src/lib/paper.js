import { school } from '../config'

const esc = (v) => String(v ?? '').replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]))
const absUrl = (p) => !p ? '' : /^(https?:|data:)/.test(p) ? p : location.origin + (p.startsWith('/') ? '' : '/') + p
const WORDS = ['ZERO', 'ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX', 'SEVEN', 'EIGHT', 'NINE', 'TEN', 'ELEVEN', 'TWELVE', 'THIRTEEN', 'FOURTEEN', 'FIFTEEN', 'SIXTEEN', 'SEVENTEEN', 'EIGHTEEN', 'NINETEEN', 'TWENTY']
export const numWord = (n) => { n = Number(n) || 0; return `${WORDS[n] || n} (${String(n).padStart(2, '0')})` }
const ROMAN = ['i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii', 'ix', 'x', 'xi', 'xii', 'xiii', 'xiv', 'xv', 'xvi', 'xvii', 'xviii', 'xix', 'xx', 'xxi', 'xxii', 'xxiii', 'xxiv', 'xxv', 'xxvi', 'xxvii', 'xxviii', 'xxix', 'xxx']
const roman = (i) => ROMAN[i] || String(i + 1)

// remove "1.", "Q.3", "(a)", "iv)", "-", "•" at the start of a pasted line
const strip = (l) => l.replace(/^\s*(?:Q\.?\s*\d+\s*[.):-]?|\d+\s*[.):-]|\(?[ivxlc]+\)|\([a-zA-Z]\)|[a-eA-E][).]\s|[-•*]\s)\s*/i, '').trim()

export const parseLines = (text) => String(text || '').split(/\r?\n/).map((l) => strip(l)).filter(Boolean)

// MCQs: JSON  [{q:"..", options:[..]}]   or text  "question | opt | opt | opt | opt"   or question line followed by A) B) C) D) lines
export function parseMcqs(text) {
  const t = String(text || '').trim(); if (!t) return []
  if (t[0] === '[' || t[0] === '{') {
    try {
      const j = JSON.parse(t); const arr = Array.isArray(j) ? j : (j.mcqs || j.questions || [])
      return arr.map((x) => ({ q: String(x.q ?? x.question ?? ''), options: (x.options ?? x.opts ?? x.choices ?? []).map(String) })).filter((x) => x.q)
    } catch { /* fall through to text */ }
  }
  const out = []
  for (const raw of t.split(/\r?\n/)) {
    const line = raw.trim(); if (!line) continue
    if (line.includes('|')) { const [q, ...o] = line.split('|').map((x) => x.trim()); out.push({ q: strip(q), options: o.filter(Boolean) }); continue }
    const m = line.match(/^\(?([a-dA-D])[).]\s*(.+)$/)
    if (m && out.length) { out[out.length - 1].options.push(m[2].trim()); continue }
    out.push({ q: strip(line), options: [] })
  }
  return out
}

export const blankPaper = () => ({
  cls: '', subject: '', exam: school.exam || '', session: school.session || '', date: new Date().toISOString().slice(0, 10), time: '3 Hours',
  rtl: false, showSchool: true, breakB: true,
  timeA: '15 minutes', timeBC: '2 Hours and 45 minutes',
  blanksOn: true, blanksTitle: 'Fill in the blanks', blanksMarks: 5, blanks: '',
  mcqOn: true, mcqTitle: 'Choose the correct option', mcqMarks: 10, mcqs: '',
  bOn: true, bTitle: 'short questions', bAttempt: 9, bEach: 5, bQs: '',
  cOn: true, cTitle: 'long questions', cAttempt: 4, cEach: 10, cQs: '',
})

export function paperTotals(p) {
  const a = (p.blanksOn ? Number(p.blanksMarks) || 0 : 0) + (p.mcqOn ? Number(p.mcqMarks) || 0 : 0)
  const b = p.bOn ? (Number(p.bAttempt) || 0) * (Number(p.bEach) || 0) : 0
  const c = p.cOn ? (Number(p.cAttempt) || 0) * (Number(p.cEach) || 0) : 0
  return { a, b, c, total: a + b + c }
}

const CSS = `@page{size:A4;margin:12mm 13mm}*{box-sizing:border-box}html,body{margin:0}body{font-family:Cambria,'Times New Roman',Georgia,serif;font-size:10.5pt;color:#111;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.pg{width:184mm;margin:0 auto}.pt{width:100%;border-collapse:collapse}.pt>thead>tr>td,.pt>tbody>tr>td{padding:0}.sch{display:flex;align-items:center;min-height:15mm;margin-bottom:2.5mm;text-align:center}.sch .lg,.sch .sp{width:28mm;flex:none}.sch img{height:15mm;max-width:28mm;object-fit:contain;display:block}.sch .nm{flex:1}.sch b{display:block;font-size:16pt;letter-spacing:.3px}.sch small{display:block;font-size:8.5pt;color:#444}
.hd{display:flex;gap:2mm;margin-bottom:2mm}.box{border:.35mm solid #111}.l{flex:1;display:grid;grid-template-columns:1fr 1fr;font-size:9pt}.l div{padding:1.6mm 2.2mm;min-height:7.5mm}.l b{font-weight:700}
.r{width:52mm;display:grid;grid-template-columns:1fr 1fr;grid-template-rows:auto 1fr auto;font-size:8.5pt;font-weight:700}.r .oh{grid-column:1/3;border-bottom:.35mm solid #111;padding:1.2mm 2mm}.r .ob{grid-column:1/3;display:flex;justify-content:flex-end;padding:2mm}.r .ob i{width:21mm;height:11mm;border:.35mm solid #111;border-radius:1.5mm;display:block}.r .tm{padding:1.2mm 2mm;border-top:.35mm solid #111}.r .tv{padding:1mm 2mm;border-top:.35mm solid #111;text-align:center;font-size:10pt}
.tl{font-size:8.5pt;font-weight:700;margin:1.5mm 0 3mm}.sec{text-align:center;font-weight:800;font-size:9.5pt;letter-spacing:.5px;margin:3mm 0 2.5mm;position:relative}.sec span{position:absolute;right:0}
.qh{display:flex;justify-content:space-between;font-weight:800;font-size:10pt;margin:3mm 0 1.8mm}.note{font-size:8.5pt;font-weight:700;margin:0 0 2.5mm}
.bl{margin:1.8mm 0;line-height:1.5;break-inside:avoid}.bl b{display:inline-block;width:6mm}.ln{display:inline-block;border-bottom:.3mm solid #111;width:30mm;height:3.2mm;vertical-align:baseline}
.mq{margin:2.2mm 0;break-inside:avoid}.mq .t{font-weight:600}.mq .t i{font-style:normal;font-weight:700;display:inline-block;width:7mm}.op{display:grid;gap:1mm 3mm;margin:1.2mm 0 0 7mm;font-size:9.5pt}.op span{display:flex;align-items:baseline;gap:1.6mm}.op em{width:3mm;height:3mm;border:.3mm solid #111;border-radius:50%;display:inline-block;flex:none;transform:translateY(.5mm)}
.sq{display:flex;gap:2.5mm;margin:1.7mm 0;font-size:9.8pt;break-inside:avoid}.sq b{flex:none;width:11mm;font-size:8.5pt;padding-top:.6mm}.pb{break-before:page}
.rtl .qh,.rtl .note,.rtl .bl,.rtl .mq,.rtl .sq{direction:rtl;text-align:right;font-family:'Noto Nastaliq Urdu','Jameel Noori Nastaleeq','Times New Roman',serif;line-height:2}.rtl .op{margin:1.2mm 7mm 0 0;direction:rtl}`

const dateFmt = (d) => { if (!d) return ''; const [y, m, dd] = d.split('-'); return `${dd} / ${m} / ${y}` }

export function paperHtml(p, { print = false } = {}) {
  const T = paperTotals(p); let n = 0
  const blanks = parseLines(p.blanks); const mcqs = parseMcqs(p.mcqs); const bq = parseLines(p.bQs); const cq = parseLines(p.cQs)
  const blank = (s) => esc(s).replace(/_{2,}/g, '<span class="ln"></span>')
  const secA = (p.blanksOn || p.mcqOn)
  let h = '', head = ''
  if (p.showSchool) head += `<div class="sch"><div class="lg">${school.logo ? `<img src="${esc(absUrl(school.logo))}" onerror="this.style.display='none'">` : ''}</div><div class="nm"><b>${esc(school.name)}</b>${school.tagline ? `<small>${esc(school.tagline)}</small>` : ''}</div><div class="sp"></div></div>`
  head += `<div class="hd"><div class="box l"><div><b>Name:</b> ____________</div><div><b>Roll No:</b></div><div><b>Class:</b> ${esc(p.cls)}</div><div><b>Exam:</b> ${esc(p.exam)}</div><div><b>Paper:</b> ${esc(p.subject)}</div><div><b>Time Allowed</b> ${esc(p.time)}</div><div><b>Session:</b> ${esc(p.session)}</div><div><b>Date:</b> ${esc(dateFmt(p.date))}</div></div>
    <div class="box r"><div class="oh">Obtained Marks</div><div class="ob"><i></i></div><div class="tm">Total Marks</div><div class="tv">${T.total}</div></div></div>`
  if (secA) {
    h += `<div class="tl">Time allowed for section – A is ${esc(p.timeA)}</div><div class="sec">SECTION-A${''}</div>`
    if (p.blanksOn) { n++; h += `<div class="qh"><span>Q.${n} ${esc(p.blanksTitle)}</span><span>(${p.blanksMarks})</span></div>${blanks.map((b, i) => `<div class="bl"><b>${String.fromCharCode(97 + i)}.</b> ${blank(b)}</div>`).join('')}` }
    if (p.mcqOn) {
      n++; h += `<div class="qh"><span>Q.${n} ${esc(p.mcqTitle)}</span><span>(${p.mcqMarks})</span></div>`
      h += mcqs.map((m, i) => { const mx = Math.max(0, ...m.options.map((o) => o.length)); const cols = !m.options.length ? 1 : mx <= 16 ? Math.min(4, m.options.length) : mx <= 38 ? 2 : 1
        return `<div class="mq"><div class="t"><i>${roman(i)}.</i>${esc(m.q)}</div>${m.options.length ? `<div class="op" style="grid-template-columns:repeat(${cols},1fr)">${m.options.map((o) => `<span><em></em>${esc(o)}</span>`).join('')}</div>` : ''}</div>` }).join('')
    }
  }
  const sect = (on, letter, attempt, each, title, qs, first) => {
    if (!on) return ''
    let o = ''
    const nm = (k) => `<div class="qh" style="display:none"></div>`
    if (first) o += `<div class="${p.breakB && secA ? 'pb' : ''}"><div class="tl" style="text-align:right">Time allowed for section – ${p.bOn && p.cOn ? 'B and section – C' : letter} is ${esc(p.timeBC)}</div>`
    else o += '<div>'
    o += `<div class="sec">SECTION-${letter}<span>(${attempt * each})</span></div><div class="note">Note: Attempt any ${numWord(attempt)} of the following ${esc(title)}. Each question carries ${each} marks.</div>`
    o += qs.map((q) => { n++; return `<div class="sq"><b>Q.${n}</b><div>${esc(q)}</div></div>` }).join('') + '</div>'
    return o
  }
  const bFirst = p.bOn
  h += sect(p.bOn, 'B', Number(p.bAttempt) || 0, Number(p.bEach) || 0, p.bTitle, bq, true)
  h += sect(p.cOn, 'C', Number(p.cAttempt) || 0, Number(p.cEach) || 0, p.cTitle, cq, !bFirst)
  return `<!doctype html><html><head><meta charset="utf-8"><title>${esc(p.subject || 'Question paper')} — ${esc(p.cls)}</title><style>${CSS}</style></head><body class="${p.rtl ? 'rtl' : ''}"><div class="pg"><table class="pt"><thead><tr><td>${head}</td></tr></thead><tbody><tr><td>${h}</td></tr></tbody></table></div>${print ? '<script>window.onload=()=>setTimeout(()=>window.print(),500)</script>' : ''}</body></html>`
}

export function printPaper(p) {
  const w = window.open('', '_blank', 'width=900,height=1000'); if (!w) return false
  w.document.write(paperHtml(p, { print: true })); w.document.close(); return true
}
