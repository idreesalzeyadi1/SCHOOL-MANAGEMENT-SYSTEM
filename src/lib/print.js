import QRCode from 'qrcode'
import { money, fmtDate, fmtTime } from './utils'
import { school } from '../config'
const signImg = (h = 46) => school.signature ? `<img src="${location.origin}${school.signature}" onerror="this.style.display='none'" style="position:absolute;bottom:100%;left:50%;transform:translateX(-50%);max-height:${h}px;max-width:150px">` : ''

export function printReceipt({ rec, student, voucher }) {
  const w = window.open('', '_blank', 'width=820,height=900')
  if (!w) return
  const esc = (v) => String(v ?? '').replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]))
  const bal = voucher ? Math.max(0, voucher.payable - voucher.paid) : 0
  QRCode.toString(`${school.name}|${rec.id}|${student?.grn || ''}|${rec.amount}`, { type: 'svg', margin: 0, width: 70 }).then((qr) => {
    const rows = (voucher?.items || []).map((i) => `<tr><td>${esc(i.head)}</td><td class="r">${money(i.amount)}</td></tr>`).join('')
    const copy = (label, col) => `<div class="rc"><div class="top"><span class="tag" style="background:${col}">${label}</span><span>Receipt No. <b>${esc(rec.id)}</b></span></div>
      ${logoIn(34)}<div class="nm">${esc(school.name.toUpperCase())}</div><div class="ct">Accounts &amp; Bursar Office${school.city ? ' • ' + esc(school.city) : ''}${school.whatsapp ? ' • ' + esc(school.whatsapp) : ''}</div><div class="ttl">FEE RECEIPT</div>
      <div class="g"><div><small>STUDENT</small><b>${esc(student?.name)}</b></div><div><small>GRN / ROLL</small><b>${esc(student?.grn)} / ${esc(student?.roll)}</b></div><div><small>CLASS</small><b>${esc(student?.cls)}</b></div><div><small>GUARDIAN</small><b>${esc(student?.father)}</b></div><div><small>DATE</small><b>${esc(fmtDate(rec.at))} ${esc(fmtTime(rec.at))}</b></div><div><small>FEE FOR</small><b>${esc(voucher?.label || voucher?.term || '—')}</b></div></div>
      <table><thead><tr><th>PARTICULARS</th><th class="r">AMOUNT</th></tr></thead><tbody>${rows}</tbody></table>
      <div class="sum"><div><span>Payment mode</span><b>${esc(rec.channel)}${rec.ref ? ' (' + esc(rec.ref) + ')' : ''}</b></div><div class="paid"><span>Amount paid</span><b>${money(rec.amount)}</b></div>${voucher ? `<div><span>Balance remaining</span><b style="color:${bal ? '#dc2626' : '#047857'}">${money(bal)}</b></div>` : ''}</div>
      <div class="bt"><div class="qr">${qr}</div><div class="stamp">RECEIVED</div><div class="sg"><span style="position:relative">${school.signature ? `<img src="${location.origin}${school.signature}" onerror="this.style.display='none'" style="position:absolute;bottom:100%;left:50%;transform:translateX(-50%);max-height:34px;max-width:110px">` : ''}Cashier / Stamp</span><small>Received by ${esc(rec.by)}</small></div></div></div>`
    w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${esc(rec.id)}</title><style>
    @page{size:A4;margin:8mm} *{box-sizing:border-box} body{font-family:Inter,Arial,sans-serif;color:#0f172a;margin:0;font-size:11px}
    .rc{height:136mm;border:1.5px solid #064e3b;border-radius:8px;padding:9px 14px;display:flex;flex-direction:column;margin-bottom:5mm;page-break-inside:avoid} .rc+.rc{margin-bottom:0}
    .top{display:flex;justify-content:space-between;align-items:center;color:#64748b;font-size:10px} .tag{color:#fff;border-radius:99px;padding:2px 10px;font-size:9px;font-weight:800;letter-spacing:.5px}
    .nm{text-align:center;font-weight:800;font-size:17px;color:#064e3b;margin-top:4px} .ct{text-align:center;color:#64748b;font-size:10px;border-bottom:3px solid #f5a524;padding-bottom:5px} .ttl{text-align:center;font-weight:800;letter-spacing:2px;margin:6px 0;color:#12804f}
    small{display:block;font-size:8px;color:#64748b;letter-spacing:.3px} .g{display:grid;grid-template-columns:repeat(3,1fr);gap:5px 10px;margin-bottom:6px} .g b{font-size:11.5px}
    table{width:100%;border-collapse:collapse} th{background:#e6f4ec;text-align:left;font-size:9px;padding:4px 6px} td{padding:4px 6px;border-bottom:1px solid #eef2f7;font-size:11.5px} .r{text-align:right}
    .sum{margin-top:8px;display:grid;gap:3px} .sum>div{display:flex;justify-content:space-between;padding:2px 6px} .paid{background:#0f172a;color:#fff;border-radius:5px;padding:5px 8px!important;font-size:13px} .paid b{color:#fff}
    .bt{margin-top:auto;display:flex;align-items:flex-end;justify-content:space-between;gap:14px} .qr svg{width:70px;height:70px} .stamp{border:3px solid #047857;color:#047857;border-radius:8px;padding:4px 14px;font-weight:900;letter-spacing:2px;transform:rotate(-6deg);font-size:15px}
    .sg{text-align:center;color:#64748b;min-width:150px} .sg span{display:block;border-top:1px solid #94a3b8;padding-top:3px;margin-bottom:2px}
    </style></head><body>${copy('PARENT COPY', '#12804f')}${copy('SCHOOL COPY', '#f5a524')}<script>window.onload=()=>setTimeout(()=>window.print(),300)</script></body></html>`)
    w.document.close()
  })
}

export function printGatePass(gp) {
  const w = window.open('', '_blank', 'width=520,height=640')
  if (!w) return
  w.document.write(`<html><body style="font-family:Arial;padding:28px"><h2 style="text-align:center">EARLY GATE PASS</h2>
  ${logoIn(40)}<p style="text-align:center;color:#64748b">${school.name}</p><hr/>
  ${gp.photo ? `<img src="${gp.photo}" style="float:right;width:84px;height:105px;object-fit:cover;border:2px solid #0a4636;border-radius:6px;margin:0 0 8px 12px">` : ''}<p><b>Student:</b> ${gp.student} (GRN ${gp.grn})</p><p><b>Reason:</b> ${gp.reason}</p>
  <p><b>Picked up by:</b> ${gp.pickup} &nbsp; <b>CNIC last 4:</b> ${gp.cnic4 || '—'}</p>
  <p style="position:relative"><b>Authorized by:</b> ${gp.by} <span style="position:relative;display:inline-block;width:110px">${signImg(34)}</span></p><p><b>Time:</b> ${new Date(gp.at).toLocaleString()}</p>
  <script>window.onload=()=>window.print()</script></body></html>`)
  w.document.close()
}

// Class-wise fee status report. sections: [{ cls, rows:[{name,roll,grn,father,phone,billed,paid,bal,status}], summary:{students,billed,paid,bal,paidCount,unpaidCount,overdueCount} }]
export function printFeeReport({ sections, filterLabel, periodLabel }) {
  const w = window.open('', '_blank', 'width=900,height=1000')
  if (!w) return
  const esc = (s) => String(s ?? '').replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]))
  const pages = sections.map((sec) => `
    <section>
      ${logoIn(42)}<h2>${esc(school.name.toUpperCase())}</h2>
      <div class="s">Fee Status Report${school.city ? ' • ' + esc(school.city) : ''}</div>
      <table class="meta"><tr><td><b>Class:</b> ${esc(sec.cls)}</td><td><b>Showing:</b> ${esc(filterLabel)}</td><td><b>Period:</b> ${esc(periodLabel)}</td><td style="text-align:right"><b>Printed:</b> ${fmtDate(new Date().toISOString())}</td></tr></table>
      <table class="sum"><tr>
        <td>Students<br><b>${sec.summary.students}</b></td><td>Billed<br><b>${money(sec.summary.billed)}</b></td><td>Collected<br><b class="g">${money(sec.summary.paid)}</b></td>
        <td>Outstanding<br><b class="r">${money(sec.summary.bal)}</b></td><td>Paid / Unpaid<br><b>${sec.summary.paidCount} / ${sec.summary.unpaidCount}</b></td><td>Overdue<br><b class="r">${sec.summary.overdueCount}</b></td></tr></table>
      <table class="list"><thead><tr><th>#</th><th>Roll</th><th>Student</th><th>Guardian / Phone</th><th class="n">Billed</th><th class="n">Paid</th><th class="n">Balance</th><th>Status</th></tr></thead><tbody>
      ${sec.rows.map((r, i) => `<tr><td>${i + 1}</td><td>${esc(r.roll)}</td><td><b>${esc(r.name)}</b><br><span class="m">GRN ${esc(r.grn)}</span></td><td>${esc(r.father)}<br><span class="m">${esc(r.phone)}</span></td><td class="n">${money(r.billed)}</td><td class="n">${money(r.paid)}</td><td class="n"><b>${money(r.bal)}</b></td><td><span class="b ${r.statusKey}">${esc(r.status)}</span></td></tr>`).join('') || '<tr><td colspan="8" style="text-align:center;color:#64748b;padding:18px">No students in this view.</td></tr>'}
      </tbody></table>
      <div class="sig"><span>Prepared by (Accountant)</span><span style="position:relative">${signImg()}Principal</span></div>
    </section>`).join('')
  w.document.write(`<html><head><title>Fee Status Report</title><style>
  @page{size:A4;margin:14mm} body{font-family:Inter,Arial,sans-serif;color:#0f172a;margin:0;font-size:12px}
  section{page-break-after:always;padding:6px} section:last-child{page-break-after:auto}
  h2{margin:0;text-align:center;font-size:20px;letter-spacing:.5px} .s{text-align:center;color:#64748b;margin:2px 0 10px}
  table{width:100%;border-collapse:collapse} .meta td{padding:4px 0;font-size:12px}
  .sum{margin:8px 0 12px} .sum td{border:1px solid #cbd5e1;padding:7px 9px;font-size:11px;color:#475569} .sum b{font-size:14px;color:#0f172a} .g{color:#047857!important} .r{color:#b91c1c!important}
  .list th{background:#f1f5f9;border:1px solid #cbd5e1;padding:6px;text-align:left;font-size:11px} .list td{border:1px solid #e2e8f0;padding:6px;vertical-align:top}
  .n{text-align:right} .m{color:#64748b;font-size:10.5px} thead{display:table-header-group} tr{page-break-inside:avoid}
  .b{display:inline-block;padding:2px 8px;border-radius:99px;font-weight:700;font-size:10.5px;border:1px solid} .paid{color:#047857;border-color:#047857} .unpaid{color:#b91c1c;border-color:#b91c1c} .partial{color:#b45309;border-color:#b45309} .none{color:#64748b;border-color:#94a3b8}
  .sig{display:flex;justify-content:space-between;margin-top:42px;color:#475569} .sig span{border-top:1px solid #94a3b8;padding-top:4px;min-width:180px;text-align:center}
  </style></head><body>${pages}<script>window.onload=()=>window.print()</script></body></html>`)
  w.document.close()
}

// Report cards. cards: [{ student, exam, rows:[{subject,total,obtained,pct,grade}], sum, max, pct, grade, passed, attendance }]


// Generic A4 table report (expenses, payroll sheet …)
export function printTable({ title, subtitle, cols, rows, summary = [] }) {
  const w = window.open('', '_blank', 'width=900,height=900'); if (!w) return
  const esc = (v) => String(v ?? '').replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]))
  w.document.write(`<html><head><title>${esc(title)}</title><style>
  @page{size:A4;margin:14mm} body{font-family:Inter,Arial,sans-serif;color:#0f172a;font-size:12px}
  .h{text-align:center;border-bottom:3px solid #f5a524;padding-bottom:8px;margin-bottom:12px} .h h1{margin:0;font-size:20px;color:#064e3b} .h h2{margin:4px 0 0;font-size:14px} .h div{color:#64748b;font-size:11px}
  table{width:100%;border-collapse:collapse} th{background:#e6f4ec;text-align:left;padding:6px;font-size:11px;border:1px solid #cfe5d8} td{padding:6px;border:1px solid #e2e8f0} .n{text-align:right}
  .s{display:flex;gap:10px;margin:10px 0} .s div{flex:1;border:1px solid #cfe5d8;border-radius:8px;padding:8px;text-align:center;color:#64748b} .s b{display:block;color:#0f172a;font-size:15px}
  .sig{display:flex;justify-content:space-between;margin-top:60px} .sig span{border-top:1px solid #94a3b8;padding-top:4px;min-width:160px;text-align:center;color:#475569}
  </style></head><body><div class="h">${logoIn(42)}<h1>${esc(school.name.toUpperCase())}</h1><h2>${esc(title)}</h2><div>${esc(subtitle || '')}</div></div>
  ${summary.length ? `<div class="s">${summary.map(([a, b]) => `<div>${esc(a)}<b>${esc(b)}</b></div>`).join('')}</div>` : ''}
  <table><thead><tr>${cols.map((c) => `<th class="${c.n ? 'n' : ''}">${esc(c.h)}</th>`).join('')}</tr></thead><tbody>
  ${rows.map((r) => `<tr>${cols.map((c) => `<td class="${c.n ? 'n' : ''}">${esc(r[c.k])}</td>`).join('')}</tr>`).join('')}</tbody></table>
  <div class="sig"><span>Prepared by (Accountant)</span><span style="position:relative">${signImg()}Principal</span></div>
  <script>window.onload=()=>window.print()</script></body></html>`)
  w.document.close()
}

export function printPayslip(r) {
  const w = window.open('', '_blank', 'width=720,height=860'); if (!w) return
  const esc = (v) => String(v ?? '').replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]))
  const line = (a, b, cls = '') => `<tr class="${cls}"><td>${a}</td><td style="text-align:right">${money(b)}</td></tr>`
  w.document.write(`<html><head><title>Payslip</title><style>
  body{font-family:Inter,Arial,sans-serif;padding:30px;color:#0f172a;font-size:13px} h1{margin:0;text-align:center;color:#064e3b;font-size:20px} .s{text-align:center;color:#64748b;font-size:12px;margin-bottom:6px}
  .t{text-align:center;border-top:3px solid #f5a524;margin:10px 0 16px;padding-top:8px;font-weight:700;letter-spacing:1px} table{width:100%;border-collapse:collapse;margin:8px 0} td{padding:7px 6px;border-bottom:1px solid #e2e8f0}
  .net td{font-weight:700;font-size:15px;color:#12804f;border-top:2px solid #12804f} .st{display:inline-block;border:2px solid ${r.status === 'Paid' ? '#047857' : '#b45309'};color:${r.status === 'Paid' ? '#047857' : '#b45309'};padding:3px 12px;border-radius:8px;font-weight:700}
  .sig{display:flex;justify-content:space-between;margin-top:60px} .sig span{border-top:1px solid #94a3b8;padding-top:4px;min-width:160px;text-align:center;color:#475569}
  </style></head><body>${logoIn(42)}<h1>${esc(school.name.toUpperCase())}</h1><div class="s">${esc(school.city || '')}</div><div class="t">SALARY SLIP — ${esc(r.monthLabel)}</div>
  <table><tr><td>Employee</td><td style="text-align:right"><b>${esc(r.name)}</b></td></tr><tr><td>Designation</td><td style="text-align:right">${esc(r.role || '—')}</td></tr>
  <tr><td>Status</td><td style="text-align:right"><span class="st">${esc(r.status.toUpperCase())}</span>${r.paidAt ? ' ' + esc(fmtDate(r.paidAt)) : ''}</td></tr></table>
  <table>${line('Basic salary', r.basic)}${line('Allowances', r.allowances)}${line('Bonus', r.bonus)}${line('Deductions', -r.deductions)}${line('Net payable', r.net, 'net')}</table>
  ${r.note ? `<p style="color:#64748b">Note: ${esc(r.note)}</p>` : ''}
  <div class="sig"><span>Accountant</span><span>Employee</span></div>
  <script>window.onload=()=>window.print()</script></body></html>`)
  w.document.close()
}

// Fee voucher: Bank / School / Parent copy side by side on one landscape A4 page per voucher.
export function printFeeSlips(slips, history = {}, { single = true } = {}) {
  const w = window.open('', '_blank', 'width=1100,height=800'); if (!w) return false
  Promise.all(slips.map((x) => QRCode.toString(`${school.name}|${x.v.id}|GRN ${x.s?.grn}|${x.s?.name}|${x.v.payable - x.v.paid}`, { type: 'svg', margin: 0, width: 56 }))).then((qrs) => { slips.forEach((x, i) => { x.qr = qrs[i] }); render() })
  function render() {
  const esc = (v) => String(v ?? '').replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]))
  const late = Number(school.lateFee) || 0
  const bars = (id) => { let x = 7, out = '', pos = 0; for (const ch of String(id).repeat(3) + 'FEE') { x = (x * 31 + ch.charCodeAt(0)) % 997; const wd = 1 + (x % 3); if (x % 2) out += `<rect x="${pos}" y="0" width="${wd}" height="26"/>`; pos += wd + 1 } return `<svg viewBox="0 0 ${pos} 26" preserveAspectRatio="none" width="100%" height="26" fill="#0f172a">${out}</svg>` }
  const copies = [['BANK COPY', '#2563eb', '#eff6ff'], ['SCHOOL COPY', '#f5a524', '#fff7e6'], ['PARENT COPY', '#12804f', '#ecfdf5']]
  const copy = (x, [label, col, bg]) => {
    const { v, s } = x, bal = v.payable - v.paid, hist = history[s?.id] || []
    return `<div class="c"><div class="top"><span class="tag" style="background:${col}">${label}</span><span class="no">No. ${esc(v.id)}</span></div>
    ${logoIn(26)}<div class="nm">${esc(school.name.toUpperCase())}</div><div class="ct">${esc(school.city || '')}${school.whatsapp ? ' • ' + esc(school.whatsapp) : ''}</div>
    <div class="ttl" style="color:${col}">FEE VOUCHER — ${esc((v.label || v.term || '').toUpperCase())}</div>
    <div class="pay" style="background:${bg};border-color:${col}55"><div><small>PAYABLE BY ${esc(fmtDate(v.due).toUpperCase())}</small><b>${money(bal)}</b></div><div style="text-align:right"><small>After due date</small><b style="color:#dc2626;font-size:13px">${money(bal + late)}</b></div></div>
    <div class="g"><div><small>STUDENT</small><b>${esc(s?.name)}</b></div><div><small>GRN / ROLL</small><b>${esc(s?.grn)} / ${esc(s?.roll)}</b></div><div><small>PARENT</small><b>${esc(s?.father)}</b></div><div><small>CLASS</small><b>${esc(s?.cls)}</b></div></div>
    <table><thead><tr><th>FEE</th><th class="r">AMOUNT</th></tr></thead><tbody>${(v.items || []).map((i) => `<tr><td>${esc(i.head)}</td><td class="r">${money(i.amount)}</td></tr>`).join('')}${v.paid ? `<tr><td>Already paid</td><td class="r">- ${money(v.paid)}</td></tr>` : ''}</tbody></table>
    <div class="tot" style="background:#0f172a"><span>Total payable</span><span>${money(bal)}</span></div>
    <div class="bank"><small>PAY AT</small>${esc(school.bank || 'School accounts office')}</div>
    <div class="bc"><div class="qrrow"><div class="qr">${x.qr || ''}</div><div style="flex:1">${bars(v.id)}<small style="text-align:center;margin-top:2px">Scan to verify voucher</small></div></div></div>
    <small class="hl">STUDENT FEE HISTORY</small><div class="hist">${hist.map((h) => `<div><i class="${h.st}"></i><em>${h.m}</em></div>`).join('')}</div>
    <div class="leg"><span><i class="paid"></i>paid</span><span><i class="part"></i>part</span><span><i class="due"></i>due</span></div>
    <div class="note"><b>Notice:</b> This is a computer generated fee voucher. No manual corrections are acceptable. Late fee of ${money(late)} applies after the due date.</div>
    <div class="sg"><span style="position:relative">${signImg(34)}Authorized signature</span><span>Bank / School stamp</span></div></div>`
  }
  const chunk = (a, n) => a.reduce((o, x, i) => (i % n ? o[o.length - 1].push(x) : o.push([x]), o), [])
  const pages = single ? chunk(slips, 6).map((g) => `<div class="pg single">${g.map((x) => copy(x, ['STUDENT SLIP', '#12804f', '#ecfdf5'])).join('')}</div>`).join('') : slips.map((x) => `<div class="pg">${copies.map((c) => copy(x, c)).join('')}</div>`).join('')
  w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Fee Vouchers</title><style>
  @page{size:A4 landscape;margin:6mm} *{box-sizing:border-box} body{font-family:Inter,Arial,sans-serif;color:#0f172a;font-size:9px;margin:0}
  .pg{display:flex;gap:4mm;height:196mm;page-break-after:always;padding:0} .pg:last-child{page-break-after:auto}
  .c{flex:1;display:flex;flex-direction:column;border-right:1px dashed #94a3b8;padding:0 3mm 0 0;min-width:0} .c:last-child{border-right:0}
  .top{display:flex;justify-content:space-between;align-items:center} .tag{color:#fff;border-radius:99px;padding:2px 9px;font-size:8px;font-weight:800;letter-spacing:.5px} .no{color:#64748b;font-size:8px}
  .nm{font-weight:800;font-size:12px;margin-top:5px;color:#064e3b} .ct{color:#64748b;font-size:8px} .ttl{font-weight:800;font-size:9.5px;margin:6px 0;letter-spacing:.3px}
  .pay{display:flex;justify-content:space-between;align-items:center;border:1px solid;border-radius:8px;padding:6px 8px} .pay small{display:block;font-size:7px;color:#64748b} .pay b{font-size:18px}
  small{font-size:7px;color:#64748b;letter-spacing:.3px;display:block} .g{display:grid;grid-template-columns:1fr 1fr;gap:4px 8px;margin:7px 0} .g b{font-size:9.5px}
  table{width:100%;border-collapse:collapse} th{font-size:7px;color:#64748b;text-align:left;padding:3px 2px;border-bottom:1px solid #cbd5e1} td{padding:3px 2px;border-bottom:1px solid #eef2f7} .r{text-align:right}
  .tot{display:flex;justify-content:space-between;color:#fff;font-weight:800;font-size:10px;padding:5px 8px;border-radius:5px;margin-top:3px} .bank{border:1px solid #e2e8f0;border-radius:6px;padding:5px 7px;margin:7px 0;font-size:8px;color:#334155} .bc{margin:2px 0 6px}
  .single{flex-wrap:wrap;align-content:flex-start;gap:0 4mm} .single .c{flex:0 0 32.2%;height:97mm;padding:2mm 3mm 2mm 0;border-bottom:1px dashed #94a3b8;overflow:hidden} .single .c:nth-child(n+4){border-bottom:0;padding-top:3mm}
  .single .nm{font-size:10.5px;margin-top:2px} .single .ttl{margin:3px 0;font-size:8.5px} .single .pay{padding:3px 7px} .single .pay b{font-size:15px} .single .g{margin:4px 0;gap:2px 6px} .single .g b{font-size:8.5px}
  .single td{padding:1.5px 2px;font-size:8px} .single .tot{padding:3px 7px;font-size:9px} .single .bank{margin:4px 0;padding:3px 6px;font-size:7px} .single .bc{margin:0 0 3px} .single .qrrow{gap:6px} .single .qr,.single .qr svg{width:40px;height:40px} .single .qrrow > div:last-child svg{display:none} .single .qrrow > div:last-child small{margin-top:0!important;font-size:8px}
  .single .hist i,.single .leg i{height:9px} .single .leg{margin:1px 0} .single .note{padding:3px 6px;font-size:6.5px;margin-top:2px} .single .sg span{margin-top:12px;font-size:6.5px} .qrrow{display:flex;gap:8px;align-items:center} .qr{width:56px;height:56px} .qr svg{width:56px;height:56px}
  .hl{font-weight:800;margin-bottom:3px} .hist{display:grid;grid-template-columns:repeat(12,1fr);gap:2px} .hist div{text-align:center} .hist i,.leg i{display:block;height:14px;border-radius:3px;background:#eef2f7} .hist em{font-style:normal;font-size:6px;color:#94a3b8}
  .hist .paid,.leg .paid{background:#22a06b} .hist .part,.leg .part{background:#f5a524} .hist .due,.leg .due{background:#f87171} .leg{display:flex;gap:8px;justify-content:flex-end;font-size:7px;color:#64748b;margin:2px 0} .leg i{display:inline-block;width:7px;height:7px;border-radius:50%;margin-right:2px;vertical-align:middle}
  .note{background:#f8fafc;border-radius:6px;padding:5px 7px;font-size:7.5px;color:#475569;line-height:1.4;margin-top:4px} .sg{margin-top:auto;display:flex;justify-content:space-between;gap:10px;font-size:7.5px;color:#64748b} .sg span{flex:1;text-align:center;border-top:1px solid #94a3b8;padding-top:3px;margin-top:22px}
  </style></head><body>${pages}
  <script>window.onload=()=>setTimeout(()=>window.print(),300)</script></body></html>`)
  w.document.close()
  }
  return true
}

// Student ID cards (CR80 size 85.6 x 54 mm), 10 per A4 page. Fronts first, then backs (mirrored per row for duplex printing).

// ---------- shared print helpers ----------
const escH = (v) => String(v ?? '').replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]))
const absUrl = (p) => !p ? '' : /^(https?:|data:)/.test(p) ? p : location.origin + (p.startsWith('/') ? '' : '/') + p
const logoIn = (h = 38) => school.logo ? `<img src="${escH(absUrl(school.logo))}" onerror="this.style.display='none'" style="display:block;margin:0 auto 3px;height:${h}px;max-width:${h * 2.2}px;object-fit:contain">` : ''
// faint logo used as a background watermark (opacity 0-1, size in mm)
const logoWm = (css, mm, op) => school.logo ? `<img class="wmi" src="${escH(absUrl(school.logo))}" onerror="this.style.display='none'" style="position:absolute;${css};width:${mm}mm;height:${mm}mm;object-fit:contain;opacity:${op};pointer-events:none">` : ''
const logoTag = (cls = '') => school.logo ? `<img class="${cls}" src="${escH(absUrl(school.logo))}" onerror="this.style.display='none'">` : ''
const signBlock = (label = 'Principal', h = 52) => `<div class="sgb">${school.signature ? `<img src="${escH(absUrl(school.signature))}" onerror="this.style.display='none'" style="max-height:${h}px;max-width:170px">` : '<span style="height:' + h + 'px;display:block"></span>'}<div class="sgl"><b>${escH(label)}</b>${label === 'Principal' && school.principalName ? '<br>' + escH(school.principalName) : ''}</div></div>`
const PRINT_BASE = '*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact} body{margin:0;font-family:Inter,"Segoe UI",Arial,sans-serif;color:#0f172a}'
const remarkFor = (p) => (p >= 80 ? 'Outstanding performance. Keep it up!' : p >= 65 ? 'Very good work. Keep improving.' : p >= 50 ? 'Satisfactory. More effort will bring better results.' : p >= 40 ? 'Fair. Needs regular practice and attention.' : 'Needs serious improvement and extra support.')

export function printReportCards(cards, passMark) {
  const w = window.open('', '_blank', 'width=900,height=1000')
  if (!w) return
  const esc = escH
  const pages = cards.map((c) => `
  <section><div class="in">
    ${school.logo ? logoWm('left:50%;bottom:34mm;margin-left:-45mm', 90, 0.08) : `<div class="wm">${esc((school.name || '').toUpperCase())}</div>`}
    <div class="top">${logoTag('lg')}<div class="tt"><h2>${esc(school.name.toUpperCase())}</h2><div class="s">${esc(school.tagline || '')}${school.city ? ' • ' + esc(school.city) : ''}</div></div><div class="lg2"></div></div>
    <div class="title"><span>REPORT CARD</span><i>${esc(c.exam)} • Session ${esc(school.session)}</i></div>
    <div class="idbox">
      <div class="pic">${c.student.photo ? `<img src="${esc(c.student.photo)}" onerror="this.remove()">` : `<b>${esc((c.student.name || '?').trim()[0] || '?')}</b>`}</div>
      <table class="info"><tr><td class="k">Student</td><td class="v">${esc(c.student.name)}</td><td class="k">Class</td><td class="v">${esc(c.student.cls)}</td></tr>
      <tr><td class="k">Guardian</td><td class="v">${esc(c.student.father || '—')}</td><td class="k">Roll No.</td><td class="v">${esc(c.student.roll)}</td></tr>
      <tr><td class="k">GRN</td><td class="v">${esc(c.student.grn)}</td><td class="k">Attendance</td><td class="v">${c.attendance == null ? '—' : Math.round(c.attendance) + '%'}</td></tr></table>
    </div>
    <table class="m"><thead><tr><th style="width:34px">#</th><th>Subject</th><th class="n">Total</th><th class="n">Obtained</th><th class="n">%</th><th class="c">Grade</th></tr></thead><tbody>
    ${c.rows.map((r, i) => `<tr class="${r.pct < passMark ? 'low' : ''}"><td>${i + 1}</td><td>${esc(r.subject)}</td><td class="n">${r.total}</td><td class="n"><b>${r.obtained}</b></td><td class="n">${r.pct.toFixed(1)}</td><td class="c"><span class="gr g${esc(String(r.grade).replace('+', 'p'))}">${r.grade}</span></td></tr>`).join('')}
    <tr class="tt2"><td></td><td>Grand Total</td><td class="n">${c.max}</td><td class="n">${c.sum}</td><td class="n">${c.pct.toFixed(1)}</td><td class="c">${c.grade}</td></tr></tbody></table>
    <div class="sum"><div><span>Percentage</span><b>${c.pct.toFixed(1)}%</b></div><div><span>Class Position</span><b>${c.position ? c.position + ' / ' + c.classSize : '—'}</b></div><div><span>Overall Grade</span><b>${c.grade}</b></div><div class="res ${c.passed ? 'ok' : 'bad'}"><span>Result</span><b>${c.passed ? 'PASS' : 'FAIL'}</b></div></div>
    <div class="rem"><b>Remarks:</b> ${esc(remarkFor(c.pct))}</div>
    <div class="note">Pass mark: ${passMark}% in every subject &nbsp;•&nbsp; Grading: A+ ≥ 90 &nbsp; A ≥ 80 &nbsp; B+ ≥ 70 &nbsp; B ≥ 60 &nbsp; C ≥ 50 &nbsp; D ≥ 40 &nbsp; F below 40</div>
    <div class="sigs"><div class="sgb"><span style="height:52px;display:block"></span><div class="sgl"><b>Class Teacher</b></div></div>${signBlock('Principal')}</div>
    <div class="ft">${esc(school.name)}${school.whatsapp ? ' • ' + esc(school.whatsapp) : ''} • Computer generated report card</div>
  </div></section>`).join('')
  w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Report Cards</title><style>
  @page{size:A4;margin:8mm} ${PRINT_BASE}
  section{page-break-after:always;border:2.2mm solid #0a4636;padding:1.2mm;height:281mm;position:relative} section:last-child{page-break-after:auto}
  .in{border:.5mm solid #f5a524;height:100%;position:relative;padding:7mm 9mm 5mm;overflow:hidden;display:flex;flex-direction:column}
  .wm{position:absolute;left:-10mm;right:-10mm;top:48%;transform:rotate(-28deg);text-align:center;font-size:34pt;font-weight:900;color:#0a4636;opacity:.045;letter-spacing:2mm;pointer-events:none;white-space:nowrap}
  .top{display:flex;align-items:center;gap:5mm;padding-bottom:4mm;border-bottom:.8mm solid #f5a524;position:relative} .top .lg{height:18mm;width:18mm;object-fit:contain} .lg2{width:18mm;flex:none} .top .lg:not([src]){display:none}
  .tt{flex:1;text-align:center} h2{margin:0;font-size:19pt;color:#0a4636;letter-spacing:.6px;line-height:1.1} .s{color:#64748b;font-size:9.5pt;margin-top:1mm}
  .title{margin:4mm 0 4mm;text-align:center;position:relative} .title span{display:inline-block;background:#0a4636;color:#fff;padding:2mm 10mm;border-radius:99px;font-weight:800;font-size:11pt;letter-spacing:1.5px;border:.6mm solid #f5a524} .title i{display:block;margin-top:2mm;color:#92520a;font-style:normal;font-weight:700;font-size:9.5pt;letter-spacing:.5px}
  .idbox{display:flex;gap:5mm;align-items:center;border:.35mm solid #b7d3c6;background:#f4faf6;border-radius:3mm;padding:3.5mm 4mm;position:relative}
  .pic{width:25mm;height:31mm;border-radius:2mm;border:.7mm solid #0a4636;background:#e3f4ea;display:flex;align-items:center;justify-content:center;overflow:hidden;flex:none;color:#0a4636;font-size:24pt} .pic img{width:100%;height:100%;object-fit:cover}
  table{width:100%;border-collapse:collapse} .info td{padding:1.6mm 2mm;font-size:10pt} .info .k{color:#64748b;font-size:8.5pt;text-transform:uppercase;letter-spacing:.4px;width:21mm} .info .v{font-weight:700;color:#0f172a}
  .m{margin-top:5mm;position:relative} .m th{background:#0a4636;color:#fff;padding:2.2mm 3mm;text-align:left;font-size:9.5pt;letter-spacing:.3px} .m td{border-bottom:.3mm solid #d6e6dd;padding:2.4mm 3mm;font-size:10.5pt} .m tbody tr:nth-child(even) td{background:#f4faf6} .m tr.low td{color:#b91c1c}
  .n{text-align:right} .c{text-align:center} .m th.n{text-align:right} .m th.c{text-align:center}
  .gr{display:inline-block;min-width:8mm;padding:.6mm 2mm;border-radius:99px;font-weight:800;font-size:9pt;background:#e3f4ea;color:#0a4636} .gF{background:#fee2e2;color:#b91c1c} .gD{background:#ffedd5;color:#9a3412}
  .tt2 td{background:#fff4dc!important;font-weight:800;border-top:.6mm solid #f5a524;border-bottom:.6mm solid #f5a524!important;font-size:11pt!important}
  .sum{display:grid;grid-template-columns:repeat(4,1fr);gap:3mm;margin-top:5mm;position:relative} .sum div{border:.4mm solid #b7d3c6;border-top:1.2mm solid #0a4636;border-radius:2mm;text-align:center;padding:2.5mm 1mm;background:#fff} .sum span{display:block;color:#64748b;font-size:8pt;text-transform:uppercase;letter-spacing:.5px} .sum b{font-size:15pt;color:#0f172a} .sum .res.ok{border-top-color:#047857;background:#ecfdf5} .sum .res.ok b{color:#047857} .sum .res.bad{border-top-color:#b91c1c;background:#fef2f2} .sum .res.bad b{color:#b91c1c}
  .rem{margin-top:5mm;padding:3mm 4mm;border-left:1.2mm solid #f5a524;background:#fffaf0;font-size:10pt;position:relative} .note{margin-top:3mm;font-size:8pt;color:#64748b;position:relative}
  .sigs{margin-top:auto;display:flex;justify-content:space-between;padding:0 6mm;position:relative} .sgb{text-align:center;min-width:50mm} .sgb img{display:block;margin:0 auto 1mm} .sgl{border-top:.4mm solid #475569;padding-top:1.5mm;font-size:9.5pt;color:#334155}
  .ft{margin-top:5mm;text-align:center;font-size:7.5pt;color:#94a3b8;border-top:.3mm dashed #cbd5e1;padding-top:2mm}
  </style></head><body>${pages}<script>window.onload=()=>setTimeout(()=>window.print(),400)</script></body></html>`)
  w.document.close()
}

export function printAnnouncements(list) {
  const w = window.open('', '_blank', 'width=820,height=1000'); if (!w) return
  const esc = escH
  const pages = list.map((n) => `<section><div class="in">
    ${school.logo ? logoWm('left:50%;top:50%;margin:-60mm 0 0 -60mm', 120, 0.06) : `<div class="wm">${esc((school.name || '').toUpperCase())}</div>`}
    <div class="top">${logoTag('lg')}<div class="tt"><h1>${esc(school.name.toUpperCase())}</h1><div class="s">${esc(school.tagline || '')}${school.city ? ' • ' + esc(school.city) : ''}</div></div><div class="lg2"></div></div>
    <div class="tag"><span>OFFICIAL NOTICE</span></div>
    <div class="meta"><div><b>Date:</b> ${esc(fmtDate(n.at))}</div><div><b>Issued by:</b> ${esc(n.by || 'Administration')}</div></div>
    <h2>${esc(n.title)}</h2>
    <div class="bar"></div>
    <p>${esc(n.body)}</p>
    <div class="sg">${signBlock('Principal')}</div>
    <div class="ft">${esc(school.name)}${school.whatsapp ? ' • ' + esc(school.whatsapp) : ''}${school.city ? ' • ' + esc(school.city) : ''}</div>
  </div></section>`).join('')
  w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Announcements</title><style>
  @page{size:A4;margin:8mm} ${PRINT_BASE}
  section{page-break-after:always;border:2.2mm solid #0a4636;padding:1.2mm;min-height:281mm;display:flex} section:last-child{page-break-after:auto}
  .in{border:.5mm solid #f5a524;flex:1;position:relative;padding:8mm 14mm 6mm;display:flex;flex-direction:column;overflow:hidden}
  .wm{position:absolute;left:-10mm;right:-10mm;top:48%;transform:rotate(-28deg);text-align:center;font-size:36pt;font-weight:900;color:#0a4636;opacity:.04;letter-spacing:2mm;white-space:nowrap}
  .top{display:flex;align-items:center;gap:5mm;padding-bottom:5mm;border-bottom:.8mm solid #f5a524;position:relative} .lg{height:20mm;width:20mm;object-fit:contain} .lg2{width:20mm;flex:none} .tt{flex:1;text-align:center}
  h1{margin:0;font-size:21pt;color:#0a4636;letter-spacing:.6px;line-height:1.1} .s{color:#64748b;font-size:10pt;margin-top:1mm}
  .tag{text-align:center;margin:7mm 0 5mm;position:relative} .tag span{display:inline-block;background:#0a4636;color:#fff;padding:2mm 9mm;border-radius:99px;font-weight:800;font-size:10.5pt;letter-spacing:1.6px;border:.6mm solid #f5a524}
  .meta{display:flex;justify-content:space-between;font-size:10pt;color:#475569;border-bottom:.3mm dashed #cbd5e1;padding-bottom:3mm;position:relative}
  h2{margin:7mm 0 3mm;font-size:19pt;color:#0a4636;text-align:center;line-height:1.25;position:relative} .bar{height:1mm;width:30mm;background:#f5a524;border-radius:9px;margin:0 auto 7mm;position:relative}
  p{white-space:pre-wrap;line-height:1.85;font-size:12.5pt;margin:0;text-align:justify;position:relative;color:#1e293b}
  .sg{margin-top:auto;padding-top:22mm;display:flex;justify-content:flex-end;position:relative} .sgb{text-align:center;min-width:55mm} .sgb img{display:block;margin:0 auto 1mm} .sgl{border-top:.4mm solid #475569;padding-top:1.5mm;font-size:10pt;color:#334155}
  .ft{margin-top:8mm;text-align:center;font-size:8pt;color:#94a3b8;border-top:.3mm dashed #cbd5e1;padding-top:2.5mm;position:relative}
  </style></head><body>${pages}<script>window.onload=()=>setTimeout(()=>window.print(),400)</script></body></html>`)
  w.document.close()
}

// Vertical CR80 ID card (54 x 86 mm), 9 per A4 page: fronts, then mirrored backs for double-sided printing.
export function printIdCards(students) {
  const w = window.open('', '_blank', 'width=1000,height=900'); if (!w) return false
  const esc = escH
  Promise.all(students.map((s) => QRCode.toString(`${school.name}|GRN ${s.grn}|${s.name}|${s.cls}`, { type: 'svg', margin: 0, width: 80, color: { dark: '#0a3d2e', light: '#ffffff' } }))).then((qrs) => {
    const init = (n) => (String(n || '?').trim().split(/\s+/).slice(0, 2).map((x) => x[0]).join('')).toUpperCase()
    const bgFront = `<svg class="bg" viewBox="0 0 54 86" preserveAspectRatio="none"><path d="M0,21 C14,23 41,31 54,47 L54,52 C41,36 14,28 0,27 Z" fill="#f5a524"/><path d="M0,27 C14,28 41,36 54,52 L54,86 L0,86 Z" fill="#0a3d2e"/><path d="M0,29.5 C14,30.5 41,38.5 54,54.5" fill="none" stroke="#12804f" stroke-width=".35"/></svg>`
    const bgBack = `<svg class="bg" viewBox="0 0 54 86" preserveAspectRatio="none"><rect width="54" height="86" fill="#fff"/><path d="M0,15 C8,31 34,37 54,23 L54,27 C34,41 8,35 0,20 Z" fill="#f5a524"/><path d="M0,20 C8,35 34,41 54,27 L54,86 L0,86 Z" fill="#0a3d2e"/></svg>`
    const front = (s, i) => `<div class="id">${logoWm('left:-4mm;top:-3mm', 34, 0.11)}${bgFront}
      <div class="brand">${logoTag('bl')}<div class="bn">${esc(school.name.toUpperCase())}</div><div class="bt">${esc(school.tagline || 'Student Identity Card')}</div></div>
      <div class="ph">${s.photo ? `<img src="${esc(s.photo)}" onerror="this.remove()">` : `<span>${esc(init(s.name))}</span>`}</div>
      <div class="nm">${esc(s.name)}</div><div class="cl">Class ${esc(s.cls)}</div>
      <table class="dt"><tr><td>GRN</td><td>: ${esc(s.grn)}</td></tr><tr><td>Roll No</td><td>: ${esc(s.roll)}</td></tr><tr><td>Guardian</td><td>: ${esc(s.father || '—')}</td></tr><tr><td>Phone</td><td>: ${esc(s.phone || '—')}</td></tr></table>
      <div class="qr">${qrs[i]}</div><div class="sc">SCAN HERE</div>
      <div class="fs">Session ${esc(school.session)}</div></div>`
    const back = (s) => `<div class="id">${bgBack}
      <div class="bk">${logoTag('bl2')}<div class="bn2">${esc(school.name.toUpperCase())}</div><div class="bt2">${esc(school.tagline || '')}</div></div>
      <div class="tc"><div class="th">TERMS AND CONDITIONS</div><ul><li>This card is the property of ${esc(school.name)}.</li><li>It must be carried inside the school premises.</li><li>If found, please return it to the school office${school.city ? ' in ' + esc(school.city) : ''}.</li><li>Not transferable. Report loss immediately.</li></ul></div>
      <div class="ct">${school.whatsapp ? `<div><b>Office:</b> +${esc(String(school.whatsapp).replace(/\D/g, ''))}</div>` : ''}${s.address ? `<div><b>Address:</b> ${esc(s.address)}</div>` : ''}</div>
      <div class="sgx">${school.signature ? `<img src="${esc(absUrl(school.signature))}" onerror="this.style.display='none'">` : ''}<div class="sl">Principal${school.principalName ? ' • ' + esc(school.principalName) : ''}</div></div></div>`
    const chunk = (a, n) => a.reduce((o, x, i) => (i % n ? o[o.length - 1].push(x) : o.push([x]), o), [])
    const pages = chunk(students.map((s, i) => ({ s, i })), 9).map((g) => {
      const mir = chunk(g, 3).flatMap((r) => r.slice().reverse())
      return `<div class="pg">${g.map((x) => front(x.s, x.i)).join('')}</div><div class="pg">${mir.map((x) => back(x.s)).join('')}</div>`
    }).join('')
    w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>ID Cards</title><style>
    @page{size:A4;margin:8mm} ${PRINT_BASE}
    .pg{display:grid;grid-template-columns:repeat(3,54mm);grid-auto-rows:86mm;gap:5mm 6mm;justify-content:center;align-content:start;page-break-after:always} .pg:last-child{page-break-after:auto}
    .id{width:54mm;height:86mm;position:relative;overflow:hidden;border-radius:3mm;border:.25mm solid #cbd5e1;background:#fff}
    .bg{position:absolute;inset:0;width:100%;height:100%} .id>*:not(.bg){position:absolute}
    .brand{right:3.5mm;top:2.5mm;width:34mm;text-align:right} .bl{height:9mm;max-width:14mm;object-fit:contain;display:block;margin-left:auto;margin-bottom:1mm} .bn{font-weight:900;font-size:8.2pt;color:#0a3d2e;line-height:1.1;letter-spacing:.1mm} .bt{font-size:5pt;color:#64748b;margin-top:.7mm}
    .ph{left:4mm;top:19mm;width:25mm;height:25mm;border-radius:50%;border:1.1mm solid #f5a524;background:#e3f4ea;overflow:hidden;display:flex;align-items:center;justify-content:center;box-shadow:0 0 0 .8mm #fff} .ph img{width:100%;height:100%;object-fit:cover} .ph span{font-weight:900;font-size:18pt;color:#0a3d2e}
    .nm{left:4mm;right:4mm;top:46.5mm;color:#fff;font-weight:900;font-size:10.5pt;line-height:1.1;letter-spacing:.2mm;text-transform:uppercase} .cl{left:4mm;top:54.8mm;color:#f5a524;font-weight:700;font-size:7.4pt}
    .dt{left:4mm;top:60.3mm;border-collapse:collapse;width:29mm} .dt td{font-size:5.6pt;color:#fff;padding:.35mm 0;vertical-align:top;line-height:1.25} .dt td:first-child{width:10mm;color:#bfe6d2}
    .qr{right:4mm;top:58.5mm;width:15mm;height:15mm;background:#fff;padding:1mm;border-radius:1mm} .qr svg{width:100%;height:100%;display:block} .sc{right:4mm;top:74mm;width:15mm;text-align:center;color:#fff;font-size:3.8pt;font-weight:700;letter-spacing:.2mm}
    .fs{left:0;right:0;bottom:2.6mm;text-align:center;color:#bfe6d2;font-size:5pt;letter-spacing:.3mm}
    .bk{left:0;right:0;top:3.5mm;text-align:center} .bl2{height:9mm;max-width:16mm;object-fit:contain;display:block;margin:0 auto 1mm} .bn2{font-weight:900;font-size:8.6pt;color:#0a3d2e;line-height:1.1;padding:0 3.5mm} .bt2{font-size:5.2pt;color:#64748b;margin-top:.4mm}
    .tc{left:5mm;right:5mm;top:40mm;color:#fff} .th{font-weight:800;font-size:6.4pt;letter-spacing:.3mm;color:#f5a524;margin-bottom:1.4mm} .tc ul{margin:0;padding-left:3mm} .tc li{font-size:5.1pt;line-height:1.45;color:#e2f2ea;margin-bottom:.8mm}
    .ct{left:5mm;right:5mm;top:66mm;color:#fff;font-size:5pt;line-height:1.5} .ct b{color:#f5a524}
    .sgx{left:0;right:0;bottom:3mm;text-align:center} .sgx img{max-height:9mm;max-width:26mm;display:block;margin:0 auto -1mm;filter:brightness(0) invert(1)} .sl{display:inline-block;border-top:.2mm solid #86b8a0;padding-top:.7mm;color:#bfe6d2;font-size:4.8pt;min-width:26mm}
    </style></head><body>${pages}<script>window.onload=()=>setTimeout(()=>window.print(),400)</script></body></html>`)
    w.document.close()
  })
  return true
}

// Award lists: one sheet per (class, subject). sheets = [{cls, subject, rows:[{roll,name,father,marks}]}]
export function printAwardLists(sheets, { exam = '', date = '', total = '', session = '' } = {}) {
  const w = window.open('', '_blank', 'width=900,height=1000'); if (!w) return false
  const esc = escH; const PER = 28
  const pages = []
  sheets.forEach((sh) => {
    const chunks = []; for (let i = 0; i < Math.max(sh.rows.length, 1); i += PER) chunks.push(sh.rows.slice(i, i + PER))
    chunks.forEach((rows, ci) => {
      const blanks = ci === chunks.length - 1 ? Math.max(0, 0) : 0
      pages.push(`<section><div class="in">
      ${school.logo ? logoWm('left:50%;top:50%;margin:-55mm 0 0 -55mm', 110, 0.07) : `<div class="wm">${esc((school.name || '').toUpperCase())}</div>`}
      <div class="top">${logoTag('lg')}<div class="tt"><h1>${esc(school.name.toUpperCase())}</h1><div class="s">${esc(school.tagline || '')}${school.city ? ' • ' + esc(school.city) : ''}</div></div><div class="lg2"></div></div>
      <div class="tag"><span>AWARD LIST</span></div>
      <div class="meta"><div><b>Exam:</b> ${esc(exam)}</div><div><b>Class:</b> ${esc(sh.cls)}</div><div><b>Subject:</b> ${esc(sh.subject)}</div><div><b>Date:</b> ${esc(date || '____ / ____ / ________')}</div><div><b>Total marks:</b> ${esc(total || '______')}</div></div>
      <table><thead><tr><th style="width:11mm">Sr.</th><th style="width:13mm">Roll</th><th>Student name</th><th>Father name</th><th style="width:24mm">Marks</th><th style="width:30mm">Signature</th></tr></thead><tbody>
      ${rows.map((r, i) => `<tr><td>${ci * PER + i + 1}</td><td>${esc(r.roll ?? '')}</td><td class="l">${esc(r.name)}</td><td class="l">${esc(r.father || '')}</td><td><b>${esc(r.marks ?? '')}</b></td><td></td></tr>`).join('') || '<tr><td colspan="6" style="padding:8mm">No students in this class.</td></tr>'}
      </tbody></table>
      <div class="sg"><div class="sgb2"><div class="sgl">Subject Teacher</div></div><div class="sgb2"><div class="sgl">Examination In-charge</div></div>${signBlock('Principal')}</div>
      <div class="ft">${esc(school.name)} • ${esc(sh.cls)} • ${esc(sh.subject)} • Page ${ci + 1} of ${chunks.length}${session ? ' • Session ' + esc(session) : ''}</div>
    </div></section>`)
    })
  })
  w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Award List</title><style>
  @page{size:A4;margin:8mm} ${PRINT_BASE}
  section{page-break-after:always;border:2.2mm solid #0a4636;padding:1.2mm;height:281mm;display:flex} section:last-child{page-break-after:auto}
  .in{border:.5mm solid #f5a524;flex:1;position:relative;padding:5mm 8mm 4mm;display:flex;flex-direction:column;overflow:hidden}
  .wm{position:absolute;left:-10mm;right:-10mm;top:48%;transform:rotate(-28deg);text-align:center;font-size:36pt;font-weight:900;color:#0a4636;opacity:.05;letter-spacing:2mm;white-space:nowrap}
  .top{display:flex;align-items:center;gap:4mm;padding-bottom:3mm;border-bottom:.7mm solid #f5a524;position:relative} .lg{height:16mm;width:16mm;object-fit:contain} .lg2{width:16mm;flex:none} .tt{flex:1;text-align:center}
  h1{margin:0;font-size:17pt;color:#0a4636;letter-spacing:.5px;line-height:1.1} .s{color:#64748b;font-size:9pt;margin-top:1mm}
  .tag{text-align:center;margin:3mm 0 2.5mm;position:relative} .tag span{display:inline-block;background:#0a4636;color:#fff;padding:1.3mm 8mm;border-radius:99px;font-weight:800;font-size:10pt;letter-spacing:1.6px;border:.5mm solid #f5a524}
  .meta{display:flex;flex-wrap:wrap;gap:2mm 6mm;justify-content:space-between;font-size:9.5pt;color:#334155;border:.3mm solid #cbd5e1;border-radius:2mm;padding:2mm 3mm;margin-bottom:3mm;position:relative;background:rgba(240,249,245,.7)}
  table{width:100%;border-collapse:collapse;position:relative;font-size:10pt} th{background:#0a4636;color:#fff;padding:1.8mm 1.5mm;font-size:9pt;border:.3mm solid #0a4636}
  td{border:.3mm solid #94a3b8;padding:0 1.5mm;height:7.6mm;text-align:center} td.l{text-align:left} tbody tr:nth-child(even){background:rgba(10,70,54,.04)}
  .sg{margin-top:auto;padding-top:6mm;display:flex;justify-content:space-between;align-items:flex-end;position:relative} .sgb,.sgb2{text-align:center;min-width:45mm} .sgb img{display:block;margin:0 auto 1mm} .sgb2{padding-top:10mm} .sgl{border-top:.4mm solid #475569;padding-top:1.2mm;font-size:9pt;color:#334155}
  .ft{margin-top:3mm;text-align:center;font-size:7.5pt;color:#94a3b8;border-top:.3mm dashed #cbd5e1;padding-top:1.5mm;position:relative}
  </style></head><body>${pages.join('')}<script>window.onload=()=>setTimeout(()=>window.print(),500)</script></body></html>`)
  w.document.close(); return true
}

const PRINT_L = `@page{size:A4 landscape;margin:8mm} ${PRINT_BASE}
section{page-break-after:always;border:2mm solid #0a4636;padding:1mm;min-height:194mm;display:flex} section:last-child{page-break-after:auto}
.in{border:.45mm solid #f5a524;flex:1;position:relative;padding:4mm 6mm 3mm;display:flex;flex-direction:column;overflow:hidden}
.top{display:flex;align-items:center;gap:4mm;padding-bottom:2mm;border-bottom:.6mm solid #f5a524;position:relative} .lg{height:13mm;width:13mm;object-fit:contain} .lg2{width:13mm;flex:none} .tt{flex:1;text-align:center}
h1{margin:0;font-size:15pt;color:#0a4636;line-height:1.1} .s{color:#64748b;font-size:8.5pt;margin-top:.6mm}
.tag{text-align:center;margin:2mm 0;position:relative} .tag span{display:inline-block;background:#0a4636;color:#fff;padding:1mm 7mm;border-radius:99px;font-weight:800;font-size:9.5pt;letter-spacing:1.4px;border:.4mm solid #f5a524}
.meta{display:flex;flex-wrap:wrap;gap:1mm 6mm;justify-content:space-between;font-size:9pt;color:#334155;border:.3mm solid #cbd5e1;border-radius:2mm;padding:1.5mm 3mm;margin-bottom:2mm;position:relative}
table{width:100%;border-collapse:collapse;position:relative;font-size:8.5pt} th{background:#0a4636;color:#fff;padding:1.3mm 1mm;font-size:7.8pt;border:.25mm solid #0a4636} th small{display:block;font-weight:500;opacity:.8}
td{border:.25mm solid #94a3b8;padding:0 1mm;height:6.3mm;text-align:center} td.l{text-align:left;white-space:nowrap} tbody tr:nth-child(even){background:rgba(10,70,54,.045)} .bad{color:#b91c1c;font-weight:800} .dr{color:#b45309} .pos{font-weight:800;color:#0a4636}
.sg{margin-top:auto;padding-top:5mm;display:flex;justify-content:space-between;align-items:flex-end;position:relative} .sgb,.sgb2{text-align:center;min-width:48mm} .sgb img{display:block;margin:0 auto 1mm} .sgb2{padding-top:8mm} .sgl{border-top:.35mm solid #475569;padding-top:1mm;font-size:8.5pt;color:#334155}
.ft{margin-top:2mm;text-align:center;font-size:7pt;color:#94a3b8;border-top:.3mm dashed #cbd5e1;padding-top:1mm;position:relative} .note{font-size:7.5pt;color:#64748b;margin-top:1.5mm;position:relative}`
const lHead = (title, metaHtml) => `${logoWm('left:50%;top:50%;margin:-45mm 0 0 -45mm', 90, 0.06)}
<div class="top">${logoTag('lg')}<div class="tt"><h1>${escH((school.name || '').toUpperCase())}</h1><div class="s">${escH(school.tagline || '')}${school.city ? ' • ' + escH(school.city) : ''}</div></div><div class="lg2"></div></div>
<div class="tag"><span>${title}</span></div><div class="meta">${metaHtml}</div>`
const lFoot = (txt) => `<div class="sg"><div class="sgb2"><div class="sgl">Class Teacher</div></div><div class="sgb2"><div class="sgl">Examination In-charge</div></div>${signBlock('Principal', 40)}</div><div class="ft">${escH(txt)}</div>`
const openL = (title, pages) => { const w = window.open('', '_blank', 'width=1100,height=800'); if (!w) return false
  w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${title}</title><style>${PRINT_L}</style></head><body>${pages.join('')}<script>window.onload=()=>setTimeout(()=>window.print(),500)</script></body></html>`); w.document.close(); return true }

// Master sheet (cross-check): one landscape page set per class. sheets = [{cls, subjects:[{name,total}], rows:[{roll,name,marks:{subject:value}, sum,max,pct,grade,position}]}]
export function printMasterSheets(sheets, { exam = '', passMark = 33 } = {}) {
  const PER = 22; const pages = []
  sheets.forEach((sh) => {
    const chunks = []; for (let i = 0; i < Math.max(sh.rows.length, 1); i += PER) chunks.push(sh.rows.slice(i, i + PER))
    chunks.forEach((rows, ci) => pages.push(`<section><div class="in">${lHead('MASTER SHEET', `<div><b>Exam:</b> ${escH(exam)}</div><div><b>Class:</b> ${escH(sh.cls)}</div><div><b>Students:</b> ${sh.rows.length}</div><div><b>Pass mark:</b> ${passMark}%</div><div><b>Printed:</b> ${escH(fmtDate(new Date().toISOString()))}</div>`)}
    <table><thead><tr><th style="width:8mm">Sr.</th><th style="width:10mm">Roll</th><th>Student name</th>${sh.subjects.map((s) => `<th>${escH(s.name)}<small>/ ${s.total}</small></th>`).join('')}<th>Total<small>/ ${sh.subjects.reduce((a, s) => a + s.total, 0)}</small></th><th>%</th><th>Grade</th><th>Pos.</th></tr></thead><tbody>
    ${rows.map((r, i) => `<tr><td>${ci * PER + i + 1}</td><td>${escH(r.roll ?? '')}</td><td class="l">${escH(r.name)}</td>${sh.subjects.map((s) => { const m = r.marks[s.name]; if (!m) return '<td>—</td>'; const bad = m.value / s.total * 100 < passMark; return `<td class="${bad ? 'bad' : ''}">${escH(m.value)}${m.draft ? '<sup class="dr">*</sup>' : ''}</td>` }).join('')}<td><b>${r.sum}</b></td><td>${r.pct == null ? '—' : r.pct.toFixed(1)}</td><td>${escH(r.grade || '—')}</td><td class="pos">${r.position || '—'}</td></tr>`).join('') || `<tr><td colspan="${sh.subjects.length + 7}" style="padding:6mm">No students.</td></tr>`}
    </tbody></table>
    <div class="note">Red = below pass mark • — = marks not entered • <span class="dr">*</span> = draft (not yet submitted by teacher). Please verify every entry and report errors to the examination in-charge.</div>
    ${lFoot(`${school.name} • Master sheet • ${sh.cls} • ${exam} • Page ${ci + 1} of ${chunks.length}`)}</div></section>`))
  })
  return openL('Master Sheet', pages)
}

// Top-N standings. groups = [{cls, rows:[{position,name,roll,father,sum,max,pct,grade}]}]
export function printStandings(groups, { exam = '', top = 3 } = {}) {
  const medal = ['#f5a524', '#94a3b8', '#b45309']
  const cards = groups.map((g) => `<div class="cg"><div class="ch">Class ${escH(g.cls)}</div><table><thead><tr><th style="width:12mm">Pos.</th><th>Student</th><th>Father name</th><th>Marks</th><th>%</th><th>Grade</th></tr></thead><tbody>
    ${g.rows.map((r) => `<tr><td><span class="md" style="background:${medal[r.position - 1] || '#0a4636'}">${r.position}</span></td><td class="l"><b>${escH(r.name)}</b><br><small>Roll ${escH(r.roll ?? '')}</small></td><td class="l">${escH(r.father || '')}</td><td>${r.sum} / ${r.max}</td><td><b>${r.pct.toFixed(1)}%</b></td><td>${escH(r.grade)}</td></tr>`).join('') || '<tr><td colspan="6" style="padding:4mm">No results yet.</td></tr>'}</tbody></table></div>`)
  const per = 3; const pages = []
  for (let i = 0; i < Math.max(cards.length, 1); i += per) pages.push(`<section><div class="in">${lHead('TOP POSITIONS', `<div><b>Exam:</b> ${escH(exam)}</div><div><b>Showing:</b> Top ${top} per class</div><div><b>Date:</b> ${escH(fmtDate(new Date().toISOString()))}</div>`)}
    <div class="grid">${cards.slice(i, i + per).join('')}</div>${lFoot(`${school.name} • Top ${top} standings • ${exam}`)}</div></section>`)
  const extra = '<style>.cg{margin-bottom:3mm;position:relative}.ch{background:#f5a524;color:#3b2500;font-weight:800;padding:1mm 3mm;font-size:9.5pt;border-radius:1.5mm 1.5mm 0 0}.md{display:inline-block;width:6mm;height:6mm;line-height:6mm;border-radius:50%;color:#fff;font-weight:800}td small{color:#64748b}.cg td{height:8mm}</style>'
  const w = window.open('', '_blank', 'width=1100,height=800'); if (!w) return false
  w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Top Positions</title><style>${PRINT_L}</style>${extra}</head><body>${pages.join('')}<script>window.onload=()=>setTimeout(()=>window.print(),500)</script></body></html>`); w.document.close(); return true
}

// ---- Certificates: one distinct design per certificate type ----
const CERT_FONTS = '<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700;800;900&family=Great+Vibes&family=Playfair+Display:ital,wght@0,600;0,800;1,500&display=swap" rel="stylesheet">'
const PORTRAIT = ['slc', 'bonafide', 'character', 'experience']
const LOGO_FALLBACK = (col) => `<svg viewBox="0 0 24 24" width="62%" height="62%" fill="none" stroke="${col}" stroke-width="1.6"><path d="M22 10 12 5 2 10l10 5 10-5z"/><path d="M6 12v5c3 2 9 2 12 0v-5"/></svg>`
const corner4 = (inner) => ['', 'transform="translate(297,0) scale(-1,1)"', 'transform="translate(0,210) scale(1,-1)"', 'transform="translate(297,210) scale(-1,-1)"'].map((t) => `<g ${t}>${inner}</g>`).join('')

function certPage(c) {
  const e = escH, d = c.design || 'achievement'
  const logo = (col = '#f5c542') => school.logo ? `<img src="${e(absUrl(school.logo))}" onerror="this.style.display='none'" style="width:100%;height:100%;object-fit:contain">` : LOGO_FALLBACK(col)
  const sig = (label, img, inv) => `<div class="sg1">${img && school.signature ? `<img src="${e(absUrl(school.signature))}" onerror="this.style.display='none'" ${inv ? 'style="filter:brightness(0) invert(1)"' : ''}>` : '<span class="sp"></span>'}<div class="sgl">${e(label)}</div></div>`
  const sigs = (inv, l1 = 'Class Teacher') => `<div class="sigs">${sig(c.sig1 || l1, false, inv)}${sig(c.sig2 || 'Principal', true, inv)}</div>`
  const p = (t) => e(t || '').replace(/\*\*(.+?)\*\*/g, '<b><i>$1</i></b>').replace(/\n/g, '<br>')
  const ref = `<div class="ref">Certificate No: ${e(c.serial || '')} &nbsp;•&nbsp; Date: ${e(c.date || '')}</div>`
  const sch = `<div class="sch">${e((school.name || '').toUpperCase())}</div>`
  const core = `<div class="nm">${e(c.name || '')}</div><div class="hd">${e(c.heading || '')}</div><p>${p(c.body)}</p>`
  const wrap = (inner, svg = '') => `<div class="cert d-${d}">${svg ? `<svg class="bg" viewBox="0 0 297 210" preserveAspectRatio="none">${svg}</svg>` : ''}${inner}</div>`

  if (d === 'achievement') {
    const scal = Array.from({ length: 28 }, (_, i) => { const a = (i / 28) * Math.PI * 2; return `<circle cx="${(238 + Math.cos(a) * 29).toFixed(2)}" cy="${(52 + Math.sin(a) * 29).toFixed(2)}" r="4.6" fill="#f7cf4a"/>` }).join('')
    return wrap(`<div class="rl">${logo()}</div>${sch}<h1>CERTIFICATE</h1><h2>${e(c.sub)}</h2><div class="rib">${e(c.ribbon)}</div>${core}<div class="nl"></div>${sigs()}${ref}`,
      `<defs><radialGradient id="m1" cx="30%" cy="35%"><stop offset="0" stop-color="#eceff0"/><stop offset="1" stop-color="#fff"/></radialGradient></defs><rect width="297" height="210" fill="#fff"/><rect width="297" height="210" fill="url(#m1)" opacity=".7"/><path d="M40,40 C90,10 120,70 170,40 M0,120 C60,90 90,150 150,110 M120,210 C170,160 220,200 280,150" stroke="#c9cfd2" stroke-width=".35" fill="none" opacity=".5"/><rect x="10" y="10" width="277" height="190" fill="none" stroke="#e3b93c" stroke-width=".7"/><path d="M168,0 L297,0 L297,210 L275,210 C282,150 262,70 168,0 Z" fill="#e1bf45"/><path d="M176,0 L297,0 L297,210 L283,210 C290,140 266,66 176,0 Z" fill="#d4ad2f" opacity=".55"/><path d="M190,0 L297,0 L297,210 L290,210 C295,130 275,60 190,0 Z" fill="#143a2e"/><path d="M232,0 L297,0 L297,120 C285,70 262,30 232,0 Z" fill="#1f453a"/><path d="M0,172 C22,178 40,196 62,210 L0,210 Z" fill="#e1bf45"/><path d="M0,180 C18,186 34,200 50,210 L0,210 Z" fill="#143a2e"/><path d="M0,192 C10,196 20,203 28,210 L0,210 Z" fill="#1f453a"/><path d="M224,76 L242,76 L247,108 L234,98 L219,106 Z" fill="#143a2e"/><path d="M236,76 L254,72 L262,102 L249,94 L240,106 Z" fill="#1f453a"/>${scal}<circle cx="238" cy="52" r="29" fill="#f7cf4a"/><circle cx="238" cy="52" r="23.5" fill="#143a2e"/><circle cx="238" cy="52" r="21" fill="none" stroke="#f7cf4a" stroke-width=".5"/>`)
  }
  if (d === 'position') {
    return wrap(`${sch}<div class="mb">${e(c.badge || '1st')}</div><h1>CERTIFICATE</h1><h2>${e(c.sub)}</h2><div class="rib">${e(c.ribbon)}</div>${core}<div class="nl"></div>${sigs()}${ref}`,
      `<rect width="297" height="210" fill="#fffdf6"/><rect x="7" y="7" width="283" height="196" fill="none" stroke="#14213d" stroke-width="1.8"/><rect x="11" y="11" width="275" height="188" fill="none" stroke="#c9a227" stroke-width=".6"/>${corner4('<path d="M11,34 Q11,11 34,11" fill="none" stroke="#c9a227" stroke-width="1.4"/><path d="M16,30 Q16,16 30,16" fill="none" stroke="#14213d" stroke-width=".6"/><circle cx="14" cy="14" r="2.2" fill="#c9a227"/><path d="M7,7 L16,7 L7,16 Z" fill="#14213d"/>')}<polygon points="138,48 151,48 147,68 138,62" fill="#14213d"/><polygon points="146,48 159,48 159,62 150,68" fill="#c9a227"/><circle cx="148.5" cy="36" r="18" fill="#d4af37"/><circle cx="148.5" cy="36" r="15" fill="#14213d"/><circle cx="148.5" cy="36" r="13.4" fill="none" stroke="#d4af37" stroke-width=".5"/>`)
  }
  if (d === 'participation') {
    const dots = [[40, 30, '#ff7a45'], [58, 20, '#12b5a6'], [90, 14, '#e0457b'], [220, 22, '#7c4dff'], [250, 36, '#ff7a45'], [270, 18, '#12b5a6'], [30, 170, '#e0457b'], [262, 160, '#e0457b']].map(([x, y, c2]) => `<circle cx="${x}" cy="${y}" r="2.2" fill="${c2}"/>`).join('')
    return wrap(`<div class="rl">${logo('#fff')}</div>${sch}<h1>CERTIFICATE</h1><h2>${e(c.sub)}</h2><div class="rib">${e(c.ribbon)}</div>${core}<div class="nl"></div>${sigs()}${ref}`,
      `<rect width="297" height="210" fill="#fffef9"/><polygon points="0,0 96,0 0,70" fill="#12b5a6"/><polygon points="0,0 62,0 0,46" fill="#ff7a45"/><polygon points="0,0 30,0 0,22" fill="#e0457b"/><polygon points="297,210 201,210 297,140" fill="#12b5a6"/><polygon points="297,210 235,210 297,164" fill="#ff7a45"/><polygon points="297,210 267,210 297,188" fill="#e0457b"/><polygon points="297,0 262,0 297,35" fill="#7c4dff"/><polygon points="0,210 35,210 0,175" fill="#7c4dff"/><rect x="9" y="9" width="279" height="192" rx="4" fill="none" stroke="#12b5a6" stroke-width=".6" stroke-dasharray="2 1.6"/>${dots}<circle cx="148.5" cy="24" r="12" fill="#12b5a6"/><circle cx="148.5" cy="24" r="10" fill="none" stroke="#fff" stroke-width=".5" stroke-dasharray="1.2 1"/>`)
  }
  if (d === 'sports') {
    return wrap(`<div class="rl">${logo('#fff')}</div><div class="pn">${e((school.name || '').toUpperCase())}</div><div class="trophy">🏆</div><h1>CERTIFICATE</h1><h2>${e(c.sub)}</h2><div class="rib">${e(c.ribbon)}</div>${core}<div class="nl"></div>${sigs()}${ref}`,
      `<rect width="297" height="210" fill="#fff"/><polygon points="0,0 96,0 70,210 0,210" fill="#0b1f3a"/><polygon points="96,0 108,0 82,210 70,210" fill="#f97316"/><polygon points="108,0 114,0 88,210 82,210" fill="#e11d48"/><polygon points="114,0 118,0 92,210 88,210" fill="#facc15"/><circle cx="0" cy="210" r="46" fill="#f97316" opacity=".16"/><circle cx="60" cy="-6" r="34" fill="#fff" opacity=".05"/><rect x="123" y="9" width="165" height="192" fill="none" stroke="#0b1f3a" stroke-width=".5"/>`)
  }
  if (d === 'attendance') {
    const cal = [0, 1, 2, 3, 4].flatMap((r) => [0, 1, 2, 3, 4, 5].map((k) => `<rect x="${16 + k * 6.2}" y="${160 + r * 6.2}" width="4.6" height="4.6" rx=".8" fill="#16a34a" opacity="${0.16 + ((r * 6 + k) % 4) * 0.1}"/>`)).join('')
    const cal2 = [0, 1, 2, 3, 4].flatMap((r) => [0, 1, 2, 3, 4, 5].map((k) => `<rect x="${244 + k * 6.2}" y="${16 + r * 6.2}" width="4.6" height="4.6" rx=".8" fill="#16a34a" opacity="${0.16 + ((r * 6 + k) % 4) * 0.1}"/>`)).join('')
    return wrap(`<div class="seal"><b>${e(c.badge || '100%')}</b><span>ATTENDANCE</span></div>${sch}<h1>CERTIFICATE</h1><h2>${e(c.sub)}</h2><div class="rib">${e(c.ribbon)}</div>${core}<div class="nl"></div>${sigs()}${ref}`,
      `<rect width="297" height="210" fill="#f2fbf6"/><rect x="8" y="8" width="281" height="194" rx="6" fill="#fff" stroke="#16a34a" stroke-width="1.2"/><rect x="12" y="12" width="273" height="186" rx="4" fill="none" stroke="#86d6a6" stroke-width=".5" stroke-dasharray="1.5 1.5"/>${cal}${cal2}<circle cx="148.5" cy="33" r="21" fill="#16a34a"/><circle cx="148.5" cy="33" r="18.4" fill="none" stroke="#fff" stroke-width=".6" stroke-dasharray="1.3 1"/>`)
  }
  if (d === 'appreciation') {
    const fl = '<g fill="#7a1f3d" opacity=".9"><circle cx="20" cy="20" r="6"/><circle cx="31" cy="15" r="4.2"/><circle cx="15" cy="32" r="4.2"/><circle cx="29" cy="29" r="3.2"/></g><g fill="#c9a24a"><ellipse cx="44" cy="12" rx="9" ry="3" transform="rotate(14 44 12)"/><ellipse cx="12" cy="46" rx="9" ry="3" transform="rotate(76 12 46)"/><ellipse cx="38" cy="24" rx="7" ry="2.4" transform="rotate(38 38 24)"/><ellipse cx="24" cy="38" rx="7" ry="2.4" transform="rotate(52 24 38)"/></g><circle cx="20" cy="20" r="2.2" fill="#f3d98b"/>'
    return wrap(`<div class="seal2"><div>${logo('#c9a24a')}</div></div>${sch}<h1>Certificate</h1><h2>${e(c.sub)}</h2><div class="rib">${e(c.ribbon)}</div>${core}<div class="nl"></div>${sigs()}${ref}`,
      `<rect width="297" height="210" fill="#fdf8ee"/><rect x="8" y="8" width="281" height="194" fill="none" stroke="#7a1f3d" stroke-width="1.2"/><rect x="11" y="11" width="275" height="188" fill="none" stroke="#c9a24a" stroke-width=".5"/>${corner4(fl)}<circle cx="148.5" cy="24" r="12.5" fill="#7a1f3d"/><circle cx="148.5" cy="24" r="11" fill="none" stroke="#f3d98b" stroke-width=".5"/>`)
  }
  if (d === 'completion') {
    const st = Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * Math.PI * 2; return `<circle cx="${(148.5 + Math.cos(a) * 15).toFixed(1)}" cy="${(172 + Math.sin(a) * 15).toFixed(1)}" r="2.4" fill="#c9a227"/>` }).join('')
    return wrap(`<div class="rl">${logo('#c9a227')}</div>${sch}<h1>CERTIFICATE</h1><h2>${e(c.sub)}</h2><div class="rib">${e(c.ribbon)}</div>${core}<div class="nl"></div><div class="sigs">${sig(c.sig1 || 'Course Instructor', false)}${sig(c.sig2 || 'Principal', true)}</div>${ref}`,
      `<defs><pattern id="gu" width="3" height="3" patternUnits="userSpaceOnUse"><circle cx="1.5" cy="1.5" r=".7" fill="#1e3a8a" opacity=".5"/></pattern></defs><rect width="297" height="210" fill="#fbf6e6"/><rect x="6" y="6" width="285" height="198" fill="url(#gu)" opacity=".5"/><rect x="11" y="11" width="275" height="188" fill="#fbf6e6"/><rect x="11" y="11" width="275" height="188" fill="none" stroke="#1e3a8a" stroke-width="1.6"/><rect x="14" y="14" width="269" height="182" fill="none" stroke="#c9a227" stroke-width=".8"/><rect x="16.5" y="16.5" width="264" height="177" fill="none" stroke="#1e3a8a" stroke-width=".3"/>${corner4('<path d="M16.5,36 L16.5,16.5 L36,16.5" fill="none" stroke="#c9a227" stroke-width="1.4"/><circle cx="16.5" cy="16.5" r="2.4" fill="#1e3a8a"/>')}${st}<circle cx="148.5" cy="172" r="13" fill="#1e3a8a"/><circle cx="148.5" cy="172" r="10.6" fill="none" stroke="#f3d98b" stroke-width=".5"/><text x="148.5" y="175.6" text-anchor="middle" font-size="9" fill="#f3d98b" font-family="serif">★</text>`)
  }
  if (d === 'training') {
    return wrap(`<div class="rl">${logo('#fff')}</div>${sch}<h1>CERTIFICATE</h1><h2>${e(c.sub)}</h2><div class="rib">${e(c.ribbon)}</div>${core}<div class="nl"></div>${sigs(false, 'Trainer / Coordinator')}${ref}`,
      `<rect width="297" height="210" fill="#fff"/><polygon points="0,0 110,0 0,98" fill="#0e7490"/><polygon points="0,0 72,0 0,64" fill="#155e75"/><polygon points="0,0 40,0 0,36" fill="#22d3ee"/><polygon points="297,210 222,210 297,142" fill="#0e7490"/><polygon points="297,210 252,210 297,170" fill="#155e75"/><polygon points="297,210 276,210 297,191" fill="#22d3ee"/><circle cx="148.5" cy="22" r="13" fill="#0e7490"/><circle cx="148.5" cy="22" r="11" fill="none" stroke="#a5f3fc" stroke-width=".5"/>`)
  }
  if (d === 'service') {
    return wrap(`<div class="rl">${logo('#e9c46a')}</div>${sch}<h1>CERTIFICATE</h1><h2>${e(c.sub)}</h2><div class="rib">${e(c.ribbon)}</div>${core}<div class="nl"></div>${sigs(true, 'Head of Department')}${ref}`,
      `<defs><radialGradient id="dk" cx="50%" cy="40%" r="75%"><stop offset="0" stop-color="#1b4637"/><stop offset="1" stop-color="#0b2118"/></radialGradient></defs><rect width="297" height="210" fill="url(#dk)"/><rect x="8" y="8" width="281" height="194" fill="none" stroke="#e9c46a" stroke-width="1.4"/><rect x="11.5" y="11.5" width="274" height="187" fill="none" stroke="#e9c46a" stroke-width=".4"/>${corner4('<path d="M8,40 L8,8 L40,8" fill="none" stroke="#e9c46a" stroke-width="3"/><polygon points="8,8 20,8 8,20" fill="#e9c46a"/>')}<circle cx="148.5" cy="25" r="14.5" fill="none" stroke="#e9c46a" stroke-width=".8"/><circle cx="148.5" cy="25" r="13" fill="#143a2e"/>`)
  }
  // ---- formal (portrait) designs ----
  const stamp = '<div class="stamp"><span>SCHOOL<br>STAMP</span></div>'
  const pg = (inner) => `<div class="cert p d-${d}">${inner}</div>`
  const letterhead = `<div class="lh"><div class="lgb">${logo('#0a4636')}</div><div class="lht"><h1>${e((school.name || '').toUpperCase())}</h1><div class="s">${e(school.tagline || '')}${school.city ? ' • ' + e(school.city) : ''}</div>${school.whatsapp ? `<div class="s">Contact: ${e(school.whatsapp)}</div>` : ''}</div></div>`
  if (d === 'slc') {
    return pg(`${logoWm('left:50%;top:50%;margin:-62mm 0 0 -62mm', 124, 0.07)}<div class="fr"><div class="hd0"><div class="lgb">${logo('#0a4636')}</div><div class="tt"><h1>${e(school.name)}</h1><div class="ad">${e(school.tagline || '')}${school.city ? (school.tagline ? ', ' : '') + e(school.city) : ''}</div>${school.whatsapp ? `<div class="ad">Contact: ${e(school.whatsapp)}</div>` : ''}</div></div>
      <div class="ti"><span>${e(c.title)}</span></div><div class="txt">${p(c.body)}</div>
      <div class="dl">Date of Leaving: <b>${e(c.leaveDate || '____________')}</b></div>
      <div class="di"><div>Date of Issue: <b>${e(c.date || '')}</b><br><small>Certificate No: ${e(c.serial || '')}</small></div>${sig(c.sig2 || 'PRINCIPAL', true)}</div></div>`)
  }
  if (d === 'bonafide') {
    return pg(`<div class="fr">${letterhead}<div class="bar"></div><div class="meta"><div><b>Ref:</b> ${e(c.serial || '')}</div><div><b>Date:</b> ${e(c.date || '')}</div></div>
      <div class="ti"><span>${e(c.title)}</span></div><div class="to">To Whom It May Concern</div><div class="txt">${p(c.body)}</div>
      <div class="bt">${stamp}<div class="sgr">${sig(c.sig2 || 'Principal', true)}</div></div><div class="ft">${e(school.name)} • This certificate is issued without any liability on the school.</div></div>`)
  }
  if (d === 'character') {
    const orn = '<path d="M10,34 Q10,10 34,10" fill="none" stroke="#b08d2e" stroke-width="1.6"/><path d="M15,32 Q15,15 32,15" fill="none" stroke="#7f1d1d" stroke-width=".7"/><circle cx="12.5" cy="12.5" r="2.4" fill="#7f1d1d"/><path d="M40,10 L46,10 M10,40 L10,46" stroke="#b08d2e" stroke-width="1.6"/>'
    const svg = `<svg class="bg" viewBox="0 0 210 297" preserveAspectRatio="none"><rect width="210" height="297" fill="#fffdf8"/><rect x="7" y="7" width="196" height="283" fill="none" stroke="#7f1d1d" stroke-width="1.6"/><rect x="10" y="10" width="190" height="277" fill="none" stroke="#b08d2e" stroke-width=".5"/>${['', 'transform="translate(210,0) scale(-1,1)"', 'transform="translate(0,297) scale(1,-1)"', 'transform="translate(210,297) scale(-1,-1)"'].map((t) => `<g ${t}>${orn}</g>`).join('')}</svg>`
    return pg(`${svg}<div class="fr"><div class="lgc">${logo('#7f1d1d')}</div>${sch}<div class="s0">${e(school.tagline || '')}${school.city ? ' • ' + e(school.city) : ''}</div><h1>CHARACTER CERTIFICATE</h1><div class="orn">✦ &nbsp; ✦ &nbsp; ✦</div>
      <div class="meta"><div><b>No:</b> ${e(c.serial || '')}</div><div><b>Date:</b> ${e(c.date || '')}</div></div><div class="txt">${p(c.body)}</div>
      <div class="bt"><div class="wax"><div>${logo('#fff')}</div></div>${sigs(false, 'Class Teacher')}</div></div>`)
  }
  // experience
  return pg(`<div class="side"><div class="lgs">${logo('#0f766e')}</div><div class="vt">${e((school.name || '').toUpperCase())}</div></div>
    <div class="main"><div class="hdr"><div><div class="sc">${e(school.name)}</div><div class="s">${e(school.tagline || '')}${school.city ? ' • ' + e(school.city) : ''}</div></div><div class="rd"><div><b>Ref:</b> ${e(c.serial || '')}</div><div><b>Date:</b> ${e(c.date || '')}</div></div></div>
    <h1>Experience Certificate</h1><div class="ul"></div><div class="to">To Whom It May Concern,</div><div class="txt">${p(c.body)}</div>
    <div class="bt">${sig(c.sig2 || 'Principal', true)}${stamp}</div><div class="fb">${e(school.name)}${school.whatsapp ? ' • ' + e(school.whatsapp) : ''}${school.city ? ' • ' + e(school.city) : ''}</div></div>`)
}

const CERT_CSS = `*{-webkit-print-color-adjust:exact;print-color-adjust:exact;box-sizing:border-box} html,body{margin:0;padding:0;background:#fff} body{font-family:Poppins,"Segoe UI",Arial,sans-serif;color:#0f172a}
.cert{position:relative;overflow:hidden;page-break-after:always;background:#fff;width:297mm;height:210mm} .cert:last-child{page-break-after:auto} .cert.p{width:210mm;height:297mm}
.cert .bg{position:absolute;inset:0;width:100%;height:100%} .cert > *:not(.bg){position:absolute} .cert p{margin:0}
.sg1{text-align:center;min-width:46mm;min-height:24mm;display:flex;flex-direction:column;justify-content:flex-end} .sg1 img{display:block;margin:0 auto 1mm;max-height:15mm;max-width:46mm} .sg1 .sp{display:block;height:15mm} .sgl{border-top:.4mm solid #6b7f78;padding-top:1.2mm;font-size:9.5pt}
.sigs{display:flex;align-items:flex-end} .ref{font-size:7.5pt;color:#64748b;letter-spacing:.3px}
.stamp{width:30mm;height:30mm;border:.5mm dashed #94a3b8;border-radius:50%;display:flex;align-items:center;justify-content:center;text-align:center;font-size:7pt;color:#94a3b8;letter-spacing:1px}
/* ---- achievement (green/gold rosette) ---- */
.d-achievement .rl{left:223mm;top:37mm;width:30mm;height:30mm;padding:1mm;display:flex;align-items:center;justify-content:center}
.d-achievement .sch{left:30mm;top:17mm;font-size:10.5pt;font-weight:600;letter-spacing:2.4px;color:#143a2e}
.d-achievement h1{left:28mm;top:27mm;margin:0;font-size:46pt;line-height:1;font-weight:900;color:#143a2e} .d-achievement h2{left:28.5mm;top:49mm;margin:0;font-size:25pt;line-height:1;font-weight:800;color:#e9b824}
.d-achievement .rib{left:28mm;top:69mm;background:#143a2e;color:#fff;padding:1.6mm 9mm;font-size:11pt;clip-path:polygon(0 0,100% 0,96% 50%,100% 100%,0 100%,4% 50%)}
.d-achievement .nm{left:28mm;top:80mm;width:170mm;font-family:"Great Vibes","Brush Script MT",cursive;font-size:50pt;line-height:1.15;color:#e9b824;white-space:nowrap} .d-achievement .nl{left:28mm;top:106mm;width:138mm;border-top:.45mm solid #143a2e}
.d-achievement .hd{left:28mm;top:111mm;width:150mm;font-weight:700;font-size:13pt;line-height:1.35} .d-achievement p{left:28mm;top:130mm;width:160mm;font-size:11pt;line-height:1.75;color:#334155}
.d-achievement .sigs{left:28mm;bottom:25mm;gap:16mm} .d-achievement .ref{left:28mm;bottom:15mm}
/* ---- position (navy/gold trophy, centred) ---- */
.d-position .sch{left:0;right:0;top:12mm;text-align:center;font-size:9pt;letter-spacing:3px;color:#14213d;font-weight:600}
.d-position .mb{left:130.5mm;top:27mm;width:36mm;text-align:center;font-family:"Playfair Display",Georgia,serif;font-weight:800;font-size:19pt;color:#f3d98b}
.d-position h1{left:0;right:0;top:70mm;margin:0;text-align:center;font-family:"Playfair Display",Georgia,serif;font-size:34pt;color:#14213d;letter-spacing:3px} .d-position h2{left:0;right:0;top:86mm;margin:0;text-align:center;font-size:13pt;letter-spacing:7px;color:#b8901f;font-weight:700}
.d-position .rib{left:0;right:0;top:97mm;text-align:center;font-style:italic;font-size:10.5pt;color:#475569}
.d-position .nm{left:0;right:0;top:103mm;text-align:center;font-family:"Great Vibes","Brush Script MT",cursive;font-size:42pt;color:#b8901f;line-height:1.2} .d-position .nl{left:78mm;right:78mm;top:124mm;border-top:.4mm solid #14213d}
.d-position .hd{left:30mm;right:30mm;top:128mm;text-align:center;font-weight:700;font-size:12pt;color:#14213d} .d-position p{left:38mm;right:38mm;top:137mm;text-align:center;font-size:10pt;line-height:1.6;color:#334155}
.d-position .sigs{left:42mm;right:42mm;bottom:19mm;justify-content:space-between} .d-position .ref{left:0;right:0;bottom:11mm;text-align:center}
/* ---- participation (colourful corners) ---- */
.d-participation .rl{left:136.5mm;top:12mm;width:24mm;height:24mm;display:flex;align-items:center;justify-content:center;padding:3mm}
.d-participation .sch{left:0;right:0;top:40mm;text-align:center;font-size:9pt;letter-spacing:3px;color:#0f766e;font-weight:700}
.d-participation h1{left:0;right:0;top:47mm;margin:0;text-align:center;font-size:36pt;font-weight:900;color:#0f766e;letter-spacing:2px} .d-participation h2{left:0;right:0;top:67mm;margin:0;text-align:center;font-size:15pt;font-weight:800;color:#ff7a45;letter-spacing:5px}
.d-participation .rib{left:0;right:0;top:79mm;text-align:center;font-size:10.5pt;color:#64748b}
.d-participation .nm{left:0;right:0;top:85mm;text-align:center;font-family:"Great Vibes","Brush Script MT",cursive;font-size:44pt;color:#e0457b;line-height:1.2} .d-participation .nl{left:80mm;right:80mm;top:107mm;border-top:.4mm dashed #12b5a6}
.d-participation .hd{left:40mm;right:40mm;top:111mm;text-align:center;font-weight:700;font-size:12pt;color:#0f172a} .d-participation p{left:48mm;right:48mm;top:122mm;text-align:center;font-size:11pt;line-height:1.75;color:#475569}
.d-participation .sigs{left:60mm;right:60mm;bottom:19mm;justify-content:space-between} .d-participation .ref{left:0;right:0;bottom:11mm;text-align:center}
/* ---- sports (dark panel + stripes) ---- */
.d-sports .rl{left:25mm;top:16mm;width:30mm;height:30mm;border:.7mm solid #f97316;border-radius:50%;padding:3mm;display:flex;align-items:center;justify-content:center;background:rgba(255,255,255,.08)}
.d-sports .pn{left:8mm;width:66mm;top:50mm;text-align:center;color:#fff;font-weight:800;font-size:11pt;letter-spacing:1.5px;line-height:1.3} .d-sports .trophy{left:24mm;top:100mm;width:36mm;text-align:center;font-size:58pt;line-height:1}
.d-sports h1{left:128mm;top:22mm;margin:0;font-size:38pt;font-weight:900;color:#0b1f3a;line-height:1} .d-sports h2{left:129mm;top:42mm;margin:0;font-size:17pt;font-weight:800;color:#f97316;letter-spacing:1px}
.d-sports .rib{left:129mm;top:60mm;background:#0b1f3a;color:#fff;padding:1.5mm 7mm;font-size:10.5pt;font-weight:600;clip-path:polygon(0 0,100% 0,95% 50%,100% 100%,0 100%)}
.d-sports .nm{left:129mm;top:72mm;width:152mm;font-size:27pt;font-weight:900;color:#e11d48;text-transform:uppercase;line-height:1.2} .d-sports .nl{left:129mm;top:96mm;width:60mm;border-top:1.2mm solid #f97316}
.d-sports .hd{left:129mm;top:102mm;width:152mm;font-weight:800;font-size:12.5pt;color:#0b1f3a} .d-sports p{left:129mm;top:116mm;width:152mm;font-size:11pt;line-height:1.75;color:#334155}
.d-sports .sigs{left:129mm;bottom:20mm;gap:16mm} .d-sports .ref{left:129mm;bottom:12mm}
/* ---- attendance (mint calendar) ---- */
.d-attendance .seal{left:127.5mm;top:15mm;width:42mm;height:36mm;color:#fff;text-align:center;padding-top:7.5mm} .d-attendance .seal b{display:block;font-size:19pt;line-height:1} .d-attendance .seal span{font-size:5.6pt;letter-spacing:1.6px}
.d-attendance .sch{left:0;right:0;top:55mm;text-align:center;font-size:8.5pt;letter-spacing:3px;color:#15803d;font-weight:600}
.d-attendance h1{left:0;right:0;top:61mm;margin:0;text-align:center;font-size:27pt;font-weight:900;color:#15803d;letter-spacing:1.5px} .d-attendance h2{left:0;right:0;top:76mm;margin:0;text-align:center;font-size:10pt;font-weight:600;color:#64748b;letter-spacing:4px}
.d-attendance .rib{left:0;right:0;top:86mm;text-align:center;font-size:10pt;color:#64748b}
.d-attendance .nm{left:0;right:0;top:91mm;text-align:center;font-family:"Great Vibes","Brush Script MT",cursive;font-size:40pt;color:#0f766e;line-height:1.2} .d-attendance .nl{left:85mm;right:85mm;top:111mm;border-top:.4mm solid #16a34a}
.d-attendance .hd{left:40mm;right:40mm;top:115mm;text-align:center;font-weight:700;font-size:12pt} .d-attendance p{left:50mm;right:50mm;top:125mm;text-align:center;font-size:11pt;line-height:1.75;color:#475569}
.d-attendance .sigs{left:60mm;right:60mm;bottom:19mm;justify-content:space-between} .d-attendance .ref{left:0;right:0;bottom:14mm;text-align:center}
/* ---- appreciation (burgundy florals, cream) ---- */
.d-appreciation .seal2{left:136mm;top:16mm;width:25mm;height:25mm} .d-appreciation .seal2 div{width:100%;height:100%;padding:3.5mm;display:flex;align-items:center;justify-content:center}
.d-appreciation .sch{left:0;right:0;top:43mm;text-align:center;font-size:8.5pt;letter-spacing:3px;color:#7a1f3d;font-weight:600}
.d-appreciation h1{left:0;right:0;top:48mm;margin:0;text-align:center;font-family:"Great Vibes","Brush Script MT",cursive;font-size:50pt;font-weight:400;color:#7a1f3d;line-height:1.15} .d-appreciation h2{left:0;right:0;top:71mm;margin:0;text-align:center;font-size:12pt;letter-spacing:6px;color:#b08d2e;font-weight:700}
.d-appreciation .rib{left:0;right:0;top:83mm;text-align:center;font-style:italic;font-family:"Playfair Display",Georgia,serif;font-size:11pt;color:#64748b}
.d-appreciation .nm{left:0;right:0;top:90mm;text-align:center;font-family:"Playfair Display",Georgia,serif;font-style:italic;font-weight:600;font-size:30pt;color:#7a1f3d} .d-appreciation .nl{left:80mm;right:80mm;top:110mm;border-top:.35mm solid #c9a24a}
.d-appreciation .hd{left:40mm;right:40mm;top:114mm;text-align:center;font-weight:700;font-size:12pt;color:#3b0d1c} .d-appreciation p{left:48mm;right:48mm;top:124mm;text-align:center;font-size:11pt;line-height:1.75;color:#475569}
.d-appreciation .sigs{left:60mm;right:60mm;bottom:19mm;justify-content:space-between} .d-appreciation .ref{left:0;right:0;bottom:11mm;text-align:center}
/* ---- completion (classic academic) ---- */
.d-completion .rl{left:136.5mm;top:20mm;width:24mm;height:24mm;display:flex;align-items:center;justify-content:center}
.d-completion .sch{left:0;right:0;top:46mm;text-align:center;font-size:9pt;letter-spacing:3.5px;color:#1e3a8a;font-weight:600;font-family:Georgia,serif}
.d-completion h1{left:0;right:0;top:53mm;margin:0;text-align:center;font-family:Georgia,"Times New Roman",serif;font-size:32pt;color:#1e3a8a;letter-spacing:5px;font-weight:700} .d-completion h2{left:0;right:0;top:70mm;margin:0;text-align:center;font-family:Georgia,serif;font-size:13pt;letter-spacing:7px;color:#b8901f}
.d-completion .rib{left:0;right:0;top:82mm;text-align:center;font-family:Georgia,serif;font-style:italic;font-size:11pt;color:#475569}
.d-completion .nm{left:0;right:0;top:87mm;text-align:center;font-family:"Great Vibes","Brush Script MT",cursive;font-size:44pt;color:#1e3a8a;line-height:1.2} .d-completion .nl{left:75mm;right:75mm;top:109mm;border-top:.4mm solid #b8901f}
.d-completion .hd{left:40mm;right:40mm;top:113mm;text-align:center;font-family:Georgia,serif;font-weight:700;font-size:12pt;color:#0f172a} .d-completion p{left:46mm;right:46mm;top:122mm;text-align:center;font-family:Georgia,serif;font-style:italic;font-size:11.5pt;line-height:1.75;color:#334155}
.d-completion .sigs{left:34mm;right:34mm;bottom:24mm;justify-content:space-between} .d-completion .sigs .sg1:nth-child(2){margin-right:0} .d-completion .ref{left:0;right:0;bottom:14mm;text-align:center}
/* ---- training (teal corporate) ---- */
.d-training .rl{left:136.5mm;top:10mm;width:24mm;height:24mm;display:flex;align-items:center;justify-content:center;padding:3.5mm}
.d-training .sch{left:0;right:0;top:38mm;text-align:center;font-size:9pt;letter-spacing:3px;color:#155e75;font-weight:700}
.d-training h1{left:0;right:0;top:45mm;margin:0;text-align:center;font-size:36pt;font-weight:900;color:#0f172a;letter-spacing:1px} .d-training h2{left:0;right:0;top:64mm;margin:0;text-align:center;font-size:16pt;font-weight:800;color:#0e7490;letter-spacing:6px}
.d-training .rib{left:0;right:0;top:77mm;text-align:center;font-size:10.5pt;color:#64748b}
.d-training .nm{left:0;right:0;top:83mm;text-align:center;font-size:27pt;font-weight:700;color:#155e75} .d-training .nl{left:70mm;right:70mm;top:99mm;border-top:.6mm solid #22d3ee}
.d-training .hd{left:40mm;right:40mm;top:104mm;text-align:center;font-weight:700;font-size:12pt} .d-training p{left:50mm;right:50mm;top:114mm;text-align:center;font-size:11pt;line-height:1.75;color:#475569}
.d-training .sigs{left:52mm;right:78mm;bottom:20mm;justify-content:space-between} .d-training .ref{left:0;right:0;bottom:11mm;text-align:center}
/* ---- service (dark premium + gold) ---- */
.d-service .rl{left:134mm;top:13mm;width:29mm;height:24mm;display:flex;align-items:center;justify-content:center;padding:3mm}
.d-service .sch{left:0;right:0;top:42mm;text-align:center;font-size:9pt;letter-spacing:3.5px;color:#e9c46a;font-weight:600}
.d-service h1{left:0;right:0;top:49mm;margin:0;text-align:center;font-family:"Playfair Display",Georgia,serif;font-size:34pt;color:#e9c46a;letter-spacing:6px;font-weight:800} .d-service h2{left:0;right:0;top:66mm;margin:0;text-align:center;font-size:12pt;letter-spacing:7px;color:#fff;font-weight:600}
.d-service .rib{left:0;right:0;top:78mm;text-align:center;font-style:italic;font-size:10.5pt;color:#b7cdc2}
.d-service .nm{left:0;right:0;top:84mm;text-align:center;font-family:"Great Vibes","Brush Script MT",cursive;font-size:44pt;color:#e9c46a;line-height:1.2} .d-service .nl{left:80mm;right:80mm;top:106mm;border-top:.35mm solid #e9c46a}
.d-service .hd{left:40mm;right:40mm;top:110mm;text-align:center;font-weight:700;font-size:12pt;color:#fff} .d-service p{left:48mm;right:48mm;top:120mm;text-align:center;font-size:11pt;line-height:1.75;color:#d5e5dc}
.d-service .sigs{left:60mm;right:60mm;bottom:19mm;justify-content:space-between} .d-service .sgl{border-top-color:#e9c46a;color:#e9c46a} .d-service .ref{left:0;right:0;bottom:11mm;text-align:center;color:#9fb8ab}
/* ---- SLC (simple formal letter, Times) ---- */
.d-slc{font-family:"Times New Roman",Times,serif;color:#111} .d-slc .fr{inset:0;padding:16mm 20mm 14mm;display:flex;flex-direction:column}
.d-slc .hd0{display:flex;align-items:center;gap:6mm;border-bottom:.8mm solid #0a4636;padding-bottom:4mm} .d-slc .lgb{width:26mm;height:26mm;flex:none;display:flex;align-items:center;justify-content:center} .d-slc .tt{flex:1;text-align:center}
.d-slc h1{margin:0;font-size:27pt;font-weight:900;color:#0a2a20;letter-spacing:.5px;line-height:1.1;text-decoration:underline;text-decoration-color:#f5a524;text-decoration-thickness:.7mm;text-underline-offset:1.2mm} .d-slc .ad{font-size:10.5pt;font-style:italic;font-weight:600;margin-top:1.4mm;color:#334155}
.d-slc .ti{text-align:center;margin:18mm 0 12mm} .d-slc .ti span{font-size:20pt;font-weight:700;text-decoration:underline;text-underline-offset:1.6mm;letter-spacing:.5px}
.d-slc .txt{font-size:15pt;line-height:2.1;text-align:justify;text-indent:14mm;position:relative} .d-slc .txt b i{font-weight:800}
.d-slc .dl{margin-top:22mm;font-size:14pt;position:relative} .d-slc .di{margin-top:8mm;display:flex;justify-content:space-between;align-items:flex-end;font-size:14pt;position:relative} .d-slc .di small{font-size:8.5pt;color:#64748b} .d-slc .sgl{font-weight:700;font-size:13pt;border-top:.4mm solid #111;font-family:inherit}
/* ---- Bonafide (letter, blue) ---- */
.d-bonafide .fr{inset:0;margin:8mm;border:.35mm solid #1e3a8a;padding:12mm 15mm 8mm;display:flex;flex-direction:column}
.d-bonafide .lh{display:flex;align-items:center;gap:6mm} .d-bonafide .lgb{width:24mm;height:24mm;flex:none;display:flex;align-items:center;justify-content:center} .d-bonafide h1{margin:0;font-size:20pt;color:#1e3a8a;line-height:1.1} .d-bonafide .s{font-size:9pt;color:#64748b;margin-top:.8mm}
.d-bonafide .bar{height:2mm;background:linear-gradient(90deg,#1e3a8a 70%,#60a5fa);margin:5mm 0 4mm;border-radius:2mm} .d-bonafide .meta{display:flex;justify-content:space-between;font-size:10.5pt;color:#334155}
.d-bonafide .ti{text-align:center;margin:12mm 0 8mm} .d-bonafide .ti span{font-size:17pt;font-weight:800;color:#1e3a8a;letter-spacing:2px;border-bottom:.6mm solid #60a5fa;padding-bottom:1.5mm} .d-bonafide .to{font-weight:700;margin-bottom:5mm;font-size:12pt}
.d-bonafide .txt{font-size:12.5pt;line-height:2.05;text-align:justify;color:#1e293b} .d-bonafide .bt{margin-top:auto;display:flex;justify-content:space-between;align-items:flex-end;padding-top:12mm} .d-bonafide .stamp{position:relative} .d-bonafide .ft{margin-top:6mm;text-align:center;font-size:7.5pt;color:#94a3b8;border-top:.3mm solid #dbeafe;padding-top:2mm}
/* ---- Character (ornate maroon) ---- */
.d-character{font-family:Georgia,"Times New Roman",serif} .d-character .fr{inset:0;margin:0;padding:20mm 24mm 16mm;display:flex;flex-direction:column;align-items:center}
.d-character .lgc{width:24mm;height:24mm;display:flex;align-items:center;justify-content:center} .d-character .sch{position:static;margin-top:2mm;font-size:16pt;letter-spacing:2px;color:#7f1d1d;font-weight:700;text-align:center} .d-character .s0{font-size:9pt;color:#64748b;margin-top:1mm}
.d-character h1{margin:11mm 0 0;font-size:24pt;color:#7f1d1d;letter-spacing:3px;text-align:center} .d-character .orn{color:#b08d2e;margin:3mm 0 5mm;letter-spacing:3px;font-size:11pt} .d-character .meta{display:flex;justify-content:space-between;width:100%;font-size:10pt;color:#475569}
.d-character .txt{margin-top:12mm;font-size:14pt;line-height:2.05;text-align:center;font-style:italic;color:#1e293b} .d-character .bt{margin-top:auto;width:100%;display:flex;justify-content:space-between;align-items:flex-end}
.d-character .wax{width:27mm;height:27mm;border-radius:50%;background:radial-gradient(circle at 35% 30%,#b91c1c,#7f1d1d);box-shadow:inset 0 0 0 1.5mm rgba(255,255,255,.15);display:flex;align-items:center;justify-content:center;margin-bottom:4mm} .d-character .wax div{width:15mm;height:15mm;display:flex;align-items:center;justify-content:center;filter:brightness(0) invert(1);opacity:.9}
.d-character .sigs{gap:10mm} .d-character .sgl{font-family:Georgia,serif;border-top-color:#7f1d1d}
/* ---- Experience (corporate teal sidebar) ---- */
.d-experience .side{left:0;top:0;bottom:0;width:30mm;background:linear-gradient(180deg,#0f766e,#134e4a);display:flex;flex-direction:column;align-items:center;padding-top:12mm}
.d-experience .lgs{width:20mm;height:20mm;background:#fff;border-radius:50%;padding:2.5mm;display:flex;align-items:center;justify-content:center} .d-experience .vt{writing-mode:vertical-rl;transform:rotate(180deg);margin-top:16mm;color:#ccfbf1;font-size:10pt;letter-spacing:4px;font-weight:600;white-space:nowrap}
.d-experience .main{left:30mm;right:0;top:0;bottom:0;padding:14mm 16mm 0 17mm;display:flex;flex-direction:column} .d-experience .hdr{display:flex;justify-content:space-between;align-items:flex-start} .d-experience .sc{font-size:14pt;font-weight:800;color:#134e4a} .d-experience .s{font-size:8.5pt;color:#64748b} .d-experience .rd{font-size:9.5pt;color:#334155;text-align:right;line-height:1.5}
.d-experience h1{margin:20mm 0 0;font-size:25pt;font-weight:800;color:#0f766e} .d-experience .ul{width:30mm;height:1.5mm;background:#f59e0b;margin:3mm 0 12mm;border-radius:2mm} .d-experience .to{font-weight:700;font-size:12pt;margin-bottom:5mm}
.d-experience .txt{font-size:12.5pt;line-height:2.05;text-align:left;color:#1e293b} .d-experience .bt{margin-top:auto;display:flex;justify-content:space-between;align-items:flex-end;padding-bottom:10mm} .d-experience .stamp{position:relative} .d-experience .fb{margin:0 -16mm 0 -17mm;padding:3mm 17mm;background:#f0fdfa;color:#0f766e;font-size:8pt;text-align:center;border-top:.4mm solid #99f6e4}`
export function certificateDoc(list, { print = false } = {}) {
  const land = !PORTRAIT.includes(list[0]?.design)
  return `<!doctype html><html><head><meta charset="utf-8"><title>Certificate</title>${CERT_FONTS}<style>@page{size:${land ? 'A4 landscape' : 'A4'};margin:0}${CERT_CSS}</style></head><body>${list.map(certPage).join('')}${print ? '<script>window.onload=()=>setTimeout(()=>window.print(),900)</script>' : ''}</body></html>`
}
export function printCertificates(list) {
  const w = window.open('', '_blank', 'width=1100,height=800'); if (!w) return false
  w.document.write(certificateDoc(list, { print: true })); w.document.close(); return true
}

// ---- Staff attendance QR poster (A4 portrait) ----
export async function printStaffQr(url) {
  const QR = (await import('qrcode')).default
  const img = await QR.toDataURL(url, { width: 900, margin: 1 })
  const w = window.open('', '_blank', 'width=800,height=1000'); if (!w) return false
  w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Staff Attendance QR</title><style>@page{size:A4;margin:0}*{box-sizing:border-box}body{margin:0;font-family:Poppins,Arial,sans-serif;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.pg{width:210mm;height:297mm;padding:14mm;position:relative;text-align:center;border:3mm solid #0a4636}.in{border:.6mm solid #f5a524;height:100%;padding:12mm 10mm;display:flex;flex-direction:column;align-items:center}
.logo{height:26mm}h1{margin:3mm 0 0;font-size:22pt;color:#0a4636}.t{color:#64748b;font-size:10pt}h2{margin:9mm 0 1mm;font-size:26pt;background:#0a4636;color:#fff;padding:3mm 10mm;border-radius:3mm}
.qr{width:110mm;height:110mm;margin:8mm 0;border:2mm solid #f5a524;border-radius:4mm;padding:3mm}ol{text-align:left;font-size:13pt;line-height:1.7;margin:0 0 4mm;padding-left:8mm}.ur{direction:rtl;text-align:right;font-size:15pt;line-height:1.9;font-family:'Noto Nastaliq Urdu','Jameel Noori Nastaleeq',serif;color:#0a4636;margin-top:2mm}</style></head><body>
<div class="pg"><div class="in">${logoTag('logo')}<h1>${escH(school.name)}</h1><div class="t">${escH(school.tagline || '')}</div><h2>STAFF ATTENDANCE</h2><img class="qr" src="${img}">
<ol><li>Open the school app on your phone, go to <b>My Attendance</b> and tap <b>Scan school QR</b> (or scan with the phone camera).</li><li>Scan on <b>arrival</b> to check in.</li><li>Scan again when <b>leaving</b> to check out.</li></ol>
<div class="ur">آمد پر اور واپسی پر اس کوڈ کو اسکین کریں</div></div></div><script>window.onload=()=>setTimeout(()=>window.print(),600)</script></body></html>`); w.document.close(); return true
}
