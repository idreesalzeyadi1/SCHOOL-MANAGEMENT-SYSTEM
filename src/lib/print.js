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
