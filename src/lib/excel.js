import { school } from '../config'

// Decorated multi-sheet Excel export. sheets: [{ name, title, subtitle, columns:[{header,key,width,money,align}], rows:[{...}], totals:{key:'sum'|'text'} }]
// Brand: dark green header band, orange accent, zebra rows, frozen header, print-ready (landscape, fit to width).
export async function downloadWorkbook(filename, sheets, meta = {}) {
  const ExcelJS = (await import('exceljs')).default
  const wb = new ExcelJS.Workbook(); wb.creator = school.name; wb.created = new Date()
  const GREEN = 'FF0A4636', ORANGE = 'FFF5A524', SOFT = 'FFE3F4EA', ZEBRA = 'FFF6FAF7', LINE = 'FFD6E6DD'
  const border = { top: { style: 'thin', color: { argb: LINE } }, left: { style: 'thin', color: { argb: LINE } }, bottom: { style: 'thin', color: { argb: LINE } }, right: { style: 'thin', color: { argb: LINE } } }
  const used = new Set()
  for (const sh of sheets) {
    let nm = String(sh.name || 'Sheet').replace(/[\\/?*[\]:]/g, '-').slice(0, 28) || 'Sheet'; let n = nm, i = 2
    while (used.has(n.toLowerCase())) n = nm.slice(0, 25) + ' ' + i++
    used.add(n.toLowerCase())
    const ws = wb.addWorksheet(n, { views: [{ state: 'frozen', ySplit: 4, showGridLines: false }], pageSetup: { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0, paperSize: 9 } })
    const cols = sh.columns; const last = cols.length
    ws.columns = cols.map((c) => ({ key: c.key, width: c.width || 14 }))
    // title band
    ws.mergeCells(1, 1, 1, last); const t = ws.getCell(1, 1)
    t.value = `${school.name.toUpperCase()}${meta.sub ? '  •  ' + meta.sub : ''}`; t.font = { bold: true, size: 15, color: { argb: 'FFFFFFFF' } }
    t.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: GREEN } }; t.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 }; ws.getRow(1).height = 30
    ws.mergeCells(2, 1, 2, last); const s2 = ws.getCell(2, 1)
    s2.value = sh.title || ''; s2.font = { bold: true, size: 12, color: { argb: GREEN } }; s2.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: SOFT } }; s2.alignment = { vertical: 'middle', indent: 1 }; ws.getRow(2).height = 22
    ws.mergeCells(3, 1, 3, last); const s3 = ws.getCell(3, 1)
    s3.value = sh.subtitle || ''; s3.font = { italic: true, size: 10, color: { argb: 'FF64748B' } }; s3.alignment = { indent: 1 }
    ws.getRow(3).border = { bottom: { style: 'medium', color: { argb: ORANGE } } }
    // header
    const h = ws.getRow(4); h.height = 24
    cols.forEach((c, k) => { const cell = h.getCell(k + 1); cell.value = c.header; cell.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 }; cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: GREEN } }; cell.alignment = { vertical: 'middle', horizontal: c.money ? 'right' : (c.align || 'left'), wrapText: true }; cell.border = border })
    // rows
    sh.rows.forEach((r, ri) => {
      const row = ws.getRow(5 + ri); row.height = 19
      cols.forEach((c, k) => {
        const cell = row.getCell(k + 1); cell.value = r[c.key] ?? ''
        cell.border = border; cell.alignment = { vertical: 'middle', horizontal: c.money ? 'right' : (c.align || 'left') }; cell.font = { size: 10.5 }
        if (c.money) cell.numFmt = '#,##0'
        if (ri % 2) cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: ZEBRA } }
        if (c.flag && r[c.key] && c.flag(r)) cell.font = { size: 10.5, bold: true, color: { argb: 'FFB91C1C' } }
      })
    })
    // totals
    if (sh.totals && sh.rows.length) {
      const tr = ws.getRow(5 + sh.rows.length); tr.height = 22; const a = 5, b = 4 + sh.rows.length
      cols.forEach((c, k) => {
        const cell = tr.getCell(k + 1); const tv = sh.totals[c.key]
        if (tv === 'sum') { const L = ws.getColumn(k + 1).letter; cell.value = { formula: `SUM(${L}${a}:${L}${b})`, result: sh.rows.reduce((x, r) => x + (Number(r[c.key]) || 0), 0) }; cell.numFmt = '#,##0' }
        else if (tv) cell.value = tv
        cell.font = { bold: true, size: 11, color: { argb: GREEN } }; cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: SOFT } }
        cell.border = { ...border, top: { style: 'medium', color: { argb: ORANGE } } }; cell.alignment = { vertical: 'middle', horizontal: c.money ? 'right' : 'left' }
      })
    }
    ws.autoFilter = { from: { row: 4, column: 1 }, to: { row: 4 + Math.max(1, sh.rows.length), column: last } }
  }
  const buf = await wb.xlsx.writeBuffer()
  const url = URL.createObjectURL(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }))
  const a = document.createElement('a'); a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 4000)
}
