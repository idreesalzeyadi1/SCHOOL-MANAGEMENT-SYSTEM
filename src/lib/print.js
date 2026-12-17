import { money, fmtDate, fmtTime } from './utils'
import { school } from '../config'

export function printReceipt({ rec, student, voucher }) {
  const w = window.open('', '_blank', 'width=720,height=900')
  if (!w) return
  const rows = (voucher?.items || []).map((i) => `<tr><td>${i.head}</td><td style="text-align:right">${money(i.amount)}</td></tr>`).join('')
  w.document.write(`<html><head><title>${rec.id}</title><style>
  body{font-family:Inter,Arial,sans-serif;padding:32px;color:#0f172a} h2{margin:0;text-align:center;letter-spacing:.5px}
  .s{text-align:center;color:#64748b;font-size:12px;margin-bottom:18px} table{width:100%;border-collapse:collapse;margin:14px 0}
  td{padding:7px 4px;border-bottom:1px solid #e2e8f0;font-size:13px} .tot{font-weight:700;font-size:16px;color:#12804f}
  .paid{display:inline-block;border:2px solid #047857;color:#047857;padding:4px 12px;border-radius:8px;font-weight:700;margin-top:10px}
  </style></head><body>
  <h2>${school.name.toUpperCase()}</h2><div class="s">Accounts & Bursar Office${school.city ? ' • ' + school.city : ''}</div>
  <table><tr><td>Receipt No.</td><td style="text-align:right"><b>${rec.id}</b></td></tr>
  <tr><td>Issued</td><td style="text-align:right">${fmtDate(rec.at)} ${fmtTime(rec.at)}</td></tr>
  <tr><td>Student</td><td style="text-align:right">${student?.name || ''} (GRN ${student?.grn || ''})</td></tr>
  <tr><td>Class</td><td style="text-align:right">${student?.cls || ''}</td></tr>
  <tr><td>Guardian</td><td style="text-align:right">${student?.father || ''}</td></tr></table>
  <b>Particulars</b><table>${rows}</table>
  <table><tr><td>Payment Mode</td><td style="text-align:right">${rec.channel}${rec.ref ? ' (' + rec.ref + ')' : ''}</td></tr>
  <tr><td class="tot">Net Amount Paid</td><td style="text-align:right" class="tot">${money(rec.amount)}</td></tr></table>
  <div class="paid">RECEIVED</div><p style="font-size:12px;color:#64748b">Received by: ${rec.by}</p>
  <script>window.onload=()=>window.print()</script></body></html>`)
  w.document.close()
}

export function printGatePass(gp) {
  const w = window.open('', '_blank', 'width=520,height=640')
  if (!w) return
  w.document.write(`<html><body style="font-family:Arial;padding:28px"><h2 style="text-align:center">EARLY GATE PASS</h2>
  <p style="text-align:center;color:#64748b">${school.name}</p><hr/>
  <p><b>Student:</b> ${gp.student} (GRN ${gp.grn})</p><p><b>Reason:</b> ${gp.reason}</p>
  <p><b>Picked up by:</b> ${gp.pickup} &nbsp; <b>CNIC last 4:</b> ${gp.cnic4 || '—'}</p>
  <p><b>Authorized by:</b> ${gp.by}</p><p><b>Time:</b> ${new Date(gp.at).toLocaleString()}</p>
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
      <div class="sig"><span>Prepared by (Accountant)</span><span>Principal</span></div>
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
    <table class="sum"><tr><td>Percentage<br><b>${c.pct.toFixed(1)}%</b></td><td>Overall Grade<br><b>${c.grade}</b></td><td>Attendance<br><b>${c.attendance == null ? '—' : Math.round(c.attendance) + '%'}</b></td><td>Result<br><b class="${c.passed ? 'ok' : 'bad'}">${c.passed ? 'PASS' : 'FAIL'}</b></td></tr></table>
    <div class="note">Pass mark: ${passMark}% in every subject. Grading: A+ ≥ 90, A ≥ 80, B+ ≥ 70, B ≥ 60, C ≥ 50, D ≥ 40, F below 40.</div>
    <div class="sig"><span>Class Teacher</span><span>Principal</span><span>Parent / Guardian</span></div>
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
