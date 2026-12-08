import { SOIL_OFF_ABOVE, SOIL_ON_BELOW } from '../lib/config'
import { BAND_FILL, COLORS, USE_ACCENT_BAND } from '../lib/theme'

// Pita setpoint kelembapan tanah (motif identitas, DESIGN.md).
// Menunjukkan rentang kerja pompa 30–45% dan posisi nilai tanah saat ini.
export default function SoilBand({ value = null, tone = 'light', size = 'sm' }) {
  const dark = tone === 'dark'
  const clamped = value === null ? null : Math.min(100, Math.max(0, value))
  const trackHeight = size === 'lg' ? 'h-5' : 'h-3'
  const markerHeight = size === 'lg' ? 'h-8 -top-1.5' : 'h-5 -top-1'

  const bandColor = dark && !USE_ACCENT_BAND ? 'rgb(255 255 255 / 0.55)' : BAND_FILL
  const edgeColor = dark ? '#FFFFFF' : COLORS.blue

  const label =
    clamped === null
      ? `Rentang kerja pompa ${SOIL_ON_BELOW} sampai ${SOIL_OFF_ABOVE} persen. Nilai tanah tidak terbaca.`
      : `Kelembapan tanah ${Math.round(clamped)} persen. Rentang kerja pompa ${SOIL_ON_BELOW} sampai ${SOIL_OFF_ABOVE} persen.`

  return (
    <div role="img" aria-label={label} className="w-full">
      <div className={`relative ${trackHeight} rounded-full ${dark ? 'bg-white/20' : 'border border-field-border bg-white'}`}>
        <div
          className="absolute inset-y-0"
          style={{
            left: `${SOIL_ON_BELOW}%`,
            width: `${SOIL_OFF_ABOVE - SOIL_ON_BELOW}%`,
            backgroundColor: bandColor,
            borderLeft: `2px solid ${edgeColor}`,
            borderRight: `2px solid ${edgeColor}`,
          }}
        />
        {clamped !== null && (
          <div
            className={`absolute ${markerHeight} w-1 -translate-x-1/2 rounded-sm transition-[left] duration-300 ${dark ? 'bg-white' : 'bg-ink'}`}
            style={{ left: `${clamped}%` }}
          />
        )}
      </div>
      <div className={`relative mt-2 h-4 text-xs tabular ${dark ? 'text-surface' : 'text-ink-muted'}`} aria-hidden="true">
        <span className="absolute left-0">0</span>
        <span className="absolute -translate-x-1/2" style={{ left: `${SOIL_ON_BELOW}%` }}>{SOIL_ON_BELOW}</span>
        <span className="absolute -translate-x-1/2" style={{ left: `${SOIL_OFF_ABOVE}%` }}>{SOIL_OFF_ABOVE}</span>
        <span className="absolute right-0">100%</span>
      </div>
    </div>
  )
}
