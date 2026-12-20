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
      <div class="nm">${esc(school.name.toUpperCase())}</div><div class="ct">Accounts &amp; Bursar Office${school.city ? ' • ' + esc(school.city) : ''}${school.whatsapp ? ' • ' + esc(school.whatsapp) : ''}</div><div class="ttl">FEE RECEIPT</div>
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
  <p style="text-align:center;color:#64748b">${school.name}</p><hr/>
  <p><b>Student:</b> ${gp.student} (GRN ${gp.grn})</p><p><b>Reason:</b> ${gp.reason}</p>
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
      <h2>${esc(school.name.toUpperCase())}</h2>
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
export function printReportCards(cards, passMark) {
  const w = window.open('', '_blank', 'width=900,height=1000')
  if (!w) return
  const esc = (s) => String(s ?? '').replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]))
  const pages = cards.map((c) => `
  <section>
    <div class="top"><h2>${esc(school.name.toUpperCase())}</h2><div class="s">${esc(school.tagline || '')}${school.city ? ' • ' + esc(school.city) : ''}</div><div class="t">REPORT CARD — ${esc(c.exam)}</div></div>
    <table class="info"><tr><td><b>Student:</b> ${esc(c.student.name)}</td><td><b>Class:</b> ${esc(c.student.cls)}</td><td><b>Roll No:</b> ${esc(c.student.roll)}</td></tr>
    <tr><td><b>GRN:</b> ${esc(c.student.grn)}</td><td><b>Guardian:</b> ${esc(c.student.father || '—')}</td><td><b>Session:</b> ${esc(school.session)}</td></tr></table>
    <table class="m"><thead><tr><th>#</th><th>Subject</th><th class="n">Total</th><th class="n">Obtained</th><th class="n">%</th><th>Grade</th></tr></thead><tbody>
    ${c.rows.map((r, i) => `<tr><td>${i + 1}</td><td>${esc(r.subject)}</td><td class="n">${r.total}</td><td class="n"><b>${r.obtained}</b></td><td class="n">${r.pct.toFixed(1)}</td><td>${r.grade}</td></tr>`).join('')}
    <tr class="tt"><td></td><td>Grand Total</td><td class="n">${c.max}</td><td class="n">${c.sum}</td><td class="n">${c.pct.toFixed(1)}</td><td>${c.grade}</td></tr></tbody></table>
    <table class="sum"><tr><td>Percentage<br><b>${c.pct.toFixed(1)}%</b></td><td>Class Position<br><b>${c.position ? c.position + ' / ' + c.classSize : '—'}</b></td><td>Overall Grade<br><b>${c.grade}</b></td><td>Attendance<br><b>${c.attendance == null ? '—' : Math.round(c.attendance) + '%'}</b></td><td>Result<br><b class="${c.passed ? 'ok' : 'bad'}">${c.passed ? 'PASS' : 'FAIL'}</b></td></tr></table>
    <div class="note">Pass mark: ${passMark}% in every subject. Grading: A+ ≥ 90, A ≥ 80, B+ ≥ 70, B ≥ 60, C ≥ 50, D ≥ 40, F below 40.</div>
    <div class="sig"><span>Class Teacher</span><span style="position:relative">${school.signature ? `<img src="${location.origin}${school.signature}" onerror="this.style.display='none'" style="position:absolute;bottom:100%;left:50%;transform:translateX(-50%);max-height:54px;max-width:160px">` : ''}Principal${school.principalName ? '<br><b>' + esc(school.principalName) + '</b>' : ''}</span><span>Parent / Guardian</span></div>
  </section>`).join('')
  w.document.write(`<html><head><title>Report Cards</title><style>
  @page{size:A4;margin:14mm} body{font-family:Inter,Arial,sans-serif;color:#0f172a;margin:0;font-size:13px}
  section{page-break-after:always;border:2px solid #0a4636;border-radius:10px;padding:22px;min-height:240mm;box-sizing:border-box} section:last-child{page-break-after:auto}
  .top{text-align:center;border-bottom:3px solid #f5a524;padding-bottom:10px;margin-bottom:14px} h2{margin:0;font-size:22px;color:#0a4636;letter-spacing:.5px} .s{color:#64748b;font-size:12px;margin:2px 0 8px} .t{display:inline-block;background:#0a4636;color:#fff;padding:5px 16px;border-radius:99px;font-weight:700;font-size:12px;letter-spacing:.5px}
  table{width:100%;border-collapse:collapse} .info td{padding:5px 4px;font-size:12.5px}
  .m{margin-top:10px} .m th{background:#e3f4ea;border:1px solid #b7d3c6;padding:7px;text-align:left;font-size:12px} .m td{border:1px solid #d6e6dd;padding:7px}
  .n{text-align:right} .tt td{background:#f2f6f3;font-weight:700}
  .sum{margin:16px 0} .sum td{border:1px solid #b7d3c6;padding:9px;text-align:center;color:#475569;font-size:11.5px} .sum b{font-size:17px;color:#0f172a} .ok{color:#047857!important} .bad{color:#b91c1c!important}
  .note{font-size:11px;color:#64748b} .sig{display:flex;justify-content:space-between;margin-top:70px} .sig span{border-top:1px solid #94a3b8;padding-top:4px;min-width:150px;text-align:center;color:#475569;font-size:12px}
  </style></head><body>${pages}<script>window.onload=()=>window.print()</script></body></html>`)
  w.document.close()
}

export function printAnnouncements(list) {
  const w = window.open('', '_blank', 'width=820,height=900'); if (!w) return
  const esc = (v) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;')
  w.document.write(`<html><head><title>Announcements</title><style>
  @page{size:A4;margin:16mm} body{font-family:Inter,Arial,sans-serif;color:#0f172a;font-size:14px}
  .h{text-align:center;border-bottom:3px solid #f5a524;padding-bottom:10px;margin-bottom:18px} .h h1{margin:0;font-size:22px;color:#064e3b;letter-spacing:.5px} .h div{color:#64748b;font-size:12px}
  .a{page-break-inside:avoid;margin-bottom:22px} .a h2{margin:6px 0;font-size:18px;color:#064e3b} .a .m{color:#64748b;font-size:12px} .a p{white-space:pre-wrap;line-height:1.6;margin:8px 0}
  .t{display:inline-block;background:#fff4dc;color:#92520a;border-radius:999px;padding:2px 10px;font-size:11px;font-weight:700}
  .sig{margin-top:50px;text-align:right;font-size:12px} .sig img{max-height:54px;display:block;margin-left:auto}
  </style></head><body><div class="h"><h1>${esc(school.name.toUpperCase())}</h1><div>${esc(school.tagline)}${school.city ? ' • ' + esc(school.city) : ''}</div></div>
  ${list.map((n) => `<div class="a"><span class="t">NOTICE</span><h2>${esc(n.title)}</h2><div class="m">${esc(fmtDate(n.at))}${n.by ? ' • ' + esc(n.by) : ''}</div><p>${esc(n.body)}</p></div>`).join('')}
  <div class="sig">${school.signature ? `<img src="${location.origin}${school.signature}" onerror="this.style.display='none'">` : ''}<b>Principal</b>${school.principalName ? '<br>' + esc(school.principalName) : ''}</div>
  <script>window.onload=()=>setTimeout(()=>window.print(),300)</script></body></html>`)
  w.document.close()
}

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
  </style></head><body><div class="h"><h1>${esc(school.name.toUpperCase())}</h1><h2>${esc(title)}</h2><div>${esc(subtitle || '')}</div></div>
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
  </style></head><body><h1>${esc(school.name.toUpperCase())}</h1><div class="s">${esc(school.city || '')}</div><div class="t">SALARY SLIP — ${esc(r.monthLabel)}</div>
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
    <div class="nm">${esc(school.name.toUpperCase())}</div><div class="ct">${esc(school.city || '')}${school.whatsapp ? ' • ' + esc(school.whatsapp) : ''}</div>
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
export function printIdCards(students) {
  const w = window.open('', '_blank', 'width=1000,height=900'); if (!w) return false
  const esc = (v) => String(v ?? '').replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]))
  Promise.all(students.map((s) => QRCode.toString(`${school.name}|GRN ${s.grn}|${s.name}|${s.cls}`, { type: 'svg', margin: 0, width: 56 }))).then((qrs) => {
    const init = (n) => (String(n || '?').trim().split(/\s+/).slice(0, 2).map((x) => x[0]).join('')).toUpperCase()
    const front = (s, i) => `<div class="id f"><div class="hd">${school.logo ? `<img src="${esc(school.logo)}" onerror="this.style.display='none'">` : ''}<div><b>${esc(school.name.toUpperCase())}</b><small>${esc(school.tagline || 'Student Identity Card')}</small></div></div>
      <div class="bd"><div class="ph">${s.photo ? `<img src="${esc(s.photo)}" onerror="this.remove()">` : esc(init(s.name))}</div>
      <div class="in"><div class="nm">${esc(s.name)}</div><table><tr><td>Class</td><td>${esc(s.cls)}</td></tr><tr><td>GRN</td><td>${esc(s.grn)}</td></tr><tr><td>Roll No.</td><td>${esc(s.roll)}</td></tr><tr><td>Guardian</td><td>${esc(s.father)}</td></tr></table></div></div>
      <div class="ft"><span>Session ${esc(school.session)}</span><span class="sgn" style="position:relative">${school.signature ? `<img src="${location.origin}${school.signature}" onerror="this.style.display='none'" style="position:absolute;bottom:100%;left:50%;transform:translateX(-50%);max-height:16px;max-width:60px">` : ''}Principal</span></div></div>`
    const back = (s, i) => `<div class="id b"><div class="bt">STUDENT IDENTITY CARD</div><div class="tx">This card is the property of ${esc(school.name)}. It must be carried inside the school premises. If found, please return it to the school office${school.city ? ' in ' + esc(school.city) : ''}.</div>
      <div class="bm"><div class="qr">${qrs[i]}</div><div class="ct"><b>Contact</b><div>${esc(school.whatsapp ? '+' + school.whatsapp.replace(/\D/g, '') : '')}</div><div>Phone on record: ${esc(s.phone || '—')}</div><div>${esc(s.address || '')}</div></div></div></div>`
    const chunk = (a, n) => a.reduce((o, x, i) => (i % n ? o[o.length - 1].push(x) : o.push([x]), o), [])
    const pages = chunk(students.map((s, i) => ({ s, i })), 10).map((g) => {
      const mir = chunk(g, 2).flatMap((r) => (r.length === 2 ? [r[1], r[0]] : [r[0]]))
      return `<div class="pg">${g.map((x) => front(x.s, x.i)).join('')}</div><div class="pg">${mir.map((x) => back(x.s, x.i)).join('')}</div>`
    }).join('')
    w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>ID Cards</title><style>
    @page{size:A4;margin:6mm 9mm} *{box-sizing:border-box} body{margin:0;font-family:Inter,Arial,sans-serif;color:#0f172a}
    .pg{display:grid;grid-template-columns:repeat(2,85.6mm);grid-auto-rows:54mm;gap:4mm 6mm;justify-content:center;page-break-after:always;padding-top:2mm} .pg:last-child{page-break-after:auto}
    .id{width:85.6mm;height:54mm;border-radius:3.5mm;overflow:hidden;border:.3mm solid #cbd5e1;display:flex;flex-direction:column;background:#fff}
    .hd{background:linear-gradient(135deg,#064e3b,#12804f);color:#fff;padding:2mm 3mm;display:flex;gap:2mm;align-items:center;border-bottom:1mm solid #f5a524} .hd img{height:8mm;width:8mm;object-fit:contain;background:#fff;border-radius:50%} .hd b{font-size:8.5pt;display:block;line-height:1.1} .hd small{font-size:5.5pt;opacity:.85}
    .bd{flex:1;display:flex;gap:3mm;padding:2.5mm 3mm} .ph{width:20mm;height:24mm;border-radius:2mm;background:#e6f4ec;border:.3mm solid #12804f;color:#12804f;font-weight:800;font-size:16pt;display:flex;align-items:center;justify-content:center;overflow:hidden} .ph img{width:100%;height:100%;object-fit:cover}
    .in{flex:1;min-width:0} .nm{font-weight:800;font-size:9.5pt;color:#064e3b;margin-bottom:1mm;line-height:1.1} table{border-collapse:collapse;width:100%} td{font-size:6.8pt;padding:.4mm 0} td:first-child{color:#64748b;width:14mm} td:last-child{font-weight:700}
    .ft{display:flex;justify-content:space-between;padding:1mm 3mm 1.6mm;font-size:6pt;color:#475569;background:#f8fafc;border-top:.3mm solid #e2e8f0} .sgn{border-top:.2mm solid #94a3b8;padding:0 3mm}
    .b .bt{background:#064e3b;color:#fff;text-align:center;font-weight:800;font-size:7.5pt;padding:2mm;letter-spacing:.5mm;border-bottom:1mm solid #f5a524} .b .tx{padding:2.5mm 3.5mm;font-size:6.6pt;line-height:1.45;color:#334155} .bm{margin-top:auto;display:flex;gap:3mm;padding:2mm 3.5mm 3mm;align-items:center} .qr svg{width:15mm;height:15mm} .ct{font-size:6.5pt;color:#334155;line-height:1.4}
    </style></head><body>${pages}<script>window.onload=()=>setTimeout(()=>window.print(),400)</script></body></html>`)
    w.document.close()
  })
  return true
}
