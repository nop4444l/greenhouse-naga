import { GAP_BREAK_MS } from './config'

const NUMERIC_KEYS = ['temp_c', 'rh', 'soil_pct']

// Ubah baris Supabase menjadi titik grafik. Celah data yang panjang (misalnya Node-RED mati)
// diberi titik kosong supaya garis terputus dan tidak terlihat seperti data yang ada.
// Kalau titiknya terlalu banyak, dirata-rata per kelompok supaya grafik tetap ringan.
export function toChartSeries(rows, maxPoints = 500) {
  const points = rows.map((r) => ({
    t: new Date(r.created_at).getTime(),
    temp_c: r.temp_c,
    rh: r.rh,
    soil_pct: r.soil_pct,
  }))

  const bucketed = points.length > maxPoints ? average(points, Math.ceil(points.length / maxPoints)) : points

  const withGaps = []
  for (let i = 0; i < bucketed.length; i++) {
    const prev = bucketed[i - 1]
    if (prev && bucketed[i].t - prev.t > GAP_BREAK_MS) {
      withGaps.push({ t: prev.t + 1, temp_c: null, rh: null, soil_pct: null })
    }
    withGaps.push(bucketed[i])
  }
  return withGaps
}

function average(points, size) {
  const out = []
  for (let i = 0; i < points.length; i += size) {
    const group = points.slice(i, i + size)
    const p = { t: group[group.length - 1].t }
    for (const k of NUMERIC_KEYS) {
      const vals = group.map((g) => g[k]).filter((v) => v !== null && v !== undefined)
      p[k] = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null
    }
    out.push(p)
  }
  return out
}

// Ringkasan dari data mentah (bukan data rata-rata grafik).
export function summarize(rows, key) {
  const vals = rows.map((r) => r[key]).filter((v) => v !== null && v !== undefined)
  if (!vals.length) return null
  let min = Infinity
  let max = -Infinity
  let sum = 0
  for (const v of vals) {
    if (v < min) min = v
    if (v > max) max = v
    sum += v
  }
  return { min, max, avg: sum / vals.length, count: vals.length }
}
