import { downloadWorkbook } from './excel'
import { school } from '../config'

const stamp = () => new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
const iso = () => new Date().toISOString().slice(0, 10)
const byClass = (list) => { const g = {}; list.forEach((r) => (g[r.cls || 'Unknown'] ||= []).push(r)); return Object.keys(g).sort((a, b) => a.localeCompare(b, undefined, { numeric: true })).map((k) => [k, g[k].sort((a, b) => Number(a.roll) - Number(b.roll))]) }

export async function exportStudents(students) {
  const cols = [{ header: 'Roll', key: 'roll', width: 7, align: 'center' }, { header: 'GRN', key: 'grn', width: 11 }, { header: 'Student', key: 'name', width: 26 }, { header: 'Gender', key: 'gender', width: 9 }, { header: 'Date of birth', key: 'dob', width: 13, align: 'center' }, { header: 'Father / Guardian', key: 'father', width: 24 }, { header: 'Guardian CNIC', key: 'fatherCnic', width: 18 }, { header: 'Phone', key: 'phone', width: 15 }, { header: 'Address', key: 'address', width: 34 }, { header: 'Admission fee', key: 'admissionFee', width: 14, money: true }, { header: 'Monthly fee', key: 'monthlyFee', width: 13, money: true }]
  const groups = byClass(students)
  const sheets = [{ name: 'Summary', title: 'Students — class-wise summary', subtitle: `${school.session} • Generated ${stamp()}`, columns: [{ header: 'Class', key: 'cls', width: 16 }, { header: 'Students', key: 'n', width: 12, align: 'center' }, { header: 'Boys', key: 'm', width: 10, align: 'center' }, { header: 'Girls', key: 'f', width: 10, align: 'center' }, { header: 'Monthly fee total', key: 'fee', width: 18, money: true }], rows: groups.map(([k, r]) => ({ cls: k, n: r.length, m: r.filter((x) => x.gender === 'Male').length, f: r.filter((x) => x.gender === 'Female').length, fee: r.reduce((a, x) => a + (Number(x.monthlyFee) || 0), 0) })), totals: { cls: 'TOTAL', n: 'sum', m: 'sum', f: 'sum', fee: 'sum' } },
    ...groups.map(([k, r]) => ({ name: 'Class ' + k, title: `Class ${k} — student list`, subtitle: `${school.session} • Generated ${stamp()} • ${r.length} student(s)`, columns: cols, rows: r, totals: { name: 'TOTAL', admissionFee: 'sum', monthlyFee: 'sum' } }))]
  await downloadWorkbook(`Students ${iso()}.xlsx`, sheets, { sub: 'Student Register' })
}

// rows: [{cls, roll, grn, name, father, phone, billed, paid, bal, status}]
export async function exportClassFees(rows, periodLabel) {
  const cols = [{ header: 'Roll', key: 'roll', width: 7, align: 'center' }, { header: 'GRN', key: 'grn', width: 11 }, { header: 'Student', key: 'name', width: 26 }, { header: 'Father / Guardian', key: 'father', width: 24 }, { header: 'Phone', key: 'phone', width: 15 }, { header: 'Billed', key: 'billed', width: 12, money: true }, { header: 'Paid', key: 'paid', width: 12, money: true }, { header: 'Balance', key: 'bal', width: 13, money: true }, { header: 'Status', key: 'status', width: 18, align: 'center' }]
  const groups = byClass(rows)
  const sheets = [{ name: 'Summary', title: `Class-wise fee status — ${periodLabel}`, subtitle: `Generated ${stamp()}`, columns: [{ header: 'Class', key: 'cls', width: 16 }, { header: 'Students', key: 'n', width: 11, align: 'center' }, { header: 'Paid in full', key: 'p', width: 13, align: 'center' }, { header: 'Unpaid / partial', key: 'u', width: 16, align: 'center' }, { header: 'Billed', key: 'billed', width: 14, money: true }, { header: 'Collected', key: 'paid', width: 14, money: true }, { header: 'Balance', key: 'bal', width: 14, money: true }], rows: groups.map(([k, r]) => ({ cls: k, n: r.length, p: r.filter((x) => x.statusKey === 'paid').length, u: r.filter((x) => x.bal > 0).length, billed: r.reduce((a, x) => a + x.billed, 0), paid: r.reduce((a, x) => a + x.paid, 0), bal: r.reduce((a, x) => a + x.bal, 0) })), totals: { cls: 'TOTAL', n: 'sum', p: 'sum', u: 'sum', billed: 'sum', paid: 'sum', bal: 'sum' } },
    ...groups.map(([k, r]) => ({ name: 'Class ' + k, title: `Class ${k} — fee status`, subtitle: `${periodLabel} • Generated ${stamp()}`, columns: cols, rows: r, totals: { name: 'TOTAL', billed: 'sum', paid: 'sum', bal: 'sum' } }))]
  await downloadWorkbook(`Class fee status ${iso()}.xlsx`, sheets, { sub: 'Class-wise Fee Status' })
}

export async function exportReceipts(payments, stu) {
  const rows = [...payments].sort((a, b) => String(b.at).localeCompare(String(a.at))).map((p) => { const s = stu(p.studentId) || {}; return { id: p.id, date: String(p.at || '').slice(0, 10), name: s.name || 'Deleted student', cls: s.cls || '', grn: s.grn || '', amount: p.amount, channel: p.channel || '', ref: p.ref || '', by: p.by || '', remarks: p.remarks || '' } })
  const cols = [{ header: 'Receipt', key: 'id', width: 16 }, { header: 'Date', key: 'date', width: 12, align: 'center' }, { header: 'Student', key: 'name', width: 26 }, { header: 'Class', key: 'cls', width: 10, align: 'center' }, { header: 'GRN', key: 'grn', width: 11 }, { header: 'Amount', key: 'amount', width: 13, money: true }, { header: 'Channel', key: 'channel', width: 14 }, { header: 'Reference', key: 'ref', width: 18 }, { header: 'Received by', key: 'by', width: 16 }, { header: 'Remarks', key: 'remarks', width: 28 }]
  await downloadWorkbook(`Payment receipts ${iso()}.xlsx`, [{ name: 'Receipts', title: 'Payment receipts register', subtitle: `Generated ${stamp()} • ${rows.length} receipt(s)`, columns: cols, rows, totals: { name: 'TOTAL', amount: 'sum' } }], { sub: 'Payment Receipts' })
}
