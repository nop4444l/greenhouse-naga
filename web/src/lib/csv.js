const COLUMNS = ['waktu_lokal', 'created_at_utc', 'temp_c', 'rh', 'soil_pct', 'soil_raw', 'pump_on', 'mode', 'tank_ok']

function localTimestamp(iso) {
  const d = new Date(iso)
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`
}

function cell(value) {
  if (value === null || value === undefined) return ''
  const s = String(value)
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

// CSV standar: pemisah koma, desimal titik. Diawali BOM supaya Excel membaca UTF-8 dengan benar.
export function buildCsv(rows) {
  const lines = [COLUMNS.join(',')]
  for (const r of rows) {
    lines.push(
      [localTimestamp(r.created_at), new Date(r.created_at).toISOString(), r.temp_c, r.rh, r.soil_pct, r.soil_raw, r.pump_on, r.mode, r.tank_ok]
        .map(cell)
        .join(','),
    )
  }
  return '﻿' + lines.join('\r\n')
}

export function downloadCsv(rows, filename) {
  const blob = new Blob([buildCsv(rows)], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
