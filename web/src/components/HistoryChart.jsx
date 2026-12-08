import { useMemo } from 'react'
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceArea,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { SOIL_OFF_ABOVE, SOIL_ON_BELOW } from '../lib/config'
import { formatDateTimeSeconds, formatDayMonth, formatNumber, formatTime } from '../lib/format'
import { summarize } from '../lib/series'
import { BAND_FILL, BAND_FILL_OPACITY, COLORS } from '../lib/theme'

const CHART_HEIGHT = 240
const DAY_MS = 24 * 60 * 60 * 1000

function ChartTooltip({ active, payload, label, unit, decimals }) {
  if (!active || !payload?.length) return null
  const value = payload[0].value
  if (value === null || value === undefined) return null
  return (
    <div className="rounded-md border border-line bg-white px-3 py-2 text-sm text-ink">
      <p className="text-ink-muted">{formatDateTimeSeconds(label)}</p>
      <p className="font-semibold tabular">
        {formatNumber(value, decimals)} {unit}
      </p>
    </div>
  )
}

/**
 * Grafik garis satu besaran (satu sumbu Y). Suhu dan RH sengaja dipisah karena satuannya berbeda.
 * rows: data mentah (untuk ringkasan), series: titik grafik dari toChartSeries().
 */
export default function HistoryChart({ title, rows, series, dataKey, unit, decimals = 1, domain = ['auto', 'auto'], band = false }) {
  const stats = useMemo(() => summarize(rows, dataKey), [rows, dataKey])
  const span = series.length ? series[series.length - 1].t - series[0].t : 0
  const tickFormatter = span > 1.5 * DAY_MS ? formatDayMonth : formatTime

  const ariaLabel = stats
    ? `Grafik ${title.toLowerCase()}. Terendah ${formatNumber(stats.min, decimals)} ${unit}, tertinggi ${formatNumber(stats.max, decimals)} ${unit}, rata-rata ${formatNumber(stats.avg, decimals)} ${unit}.`
    : `Grafik ${title.toLowerCase()}. Tidak ada nilai yang terbaca.`

  return (
    <figure className="min-w-0">
      <figcaption>
        <h3 className="text-base font-semibold text-ink">{title}</h3>
        {band && (
          <p className="mt-1 flex items-center gap-2 text-sm text-ink-muted">
            <span
              aria-hidden="true"
              className="inline-block h-3 w-5 rounded-sm"
              style={{ backgroundColor: BAND_FILL, opacity: BAND_FILL_OPACITY + 0.3, borderLeft: `2px solid ${COLORS.blue}`, borderRight: `2px solid ${COLORS.blue}` }}
            />
            Area berwarna: rentang kerja pompa {SOIL_ON_BELOW}–{SOIL_OFF_ABOVE}%
          </p>
        )}
      </figcaption>

      <div role="img" aria-label={ariaLabel} className="mt-3" style={{ height: CHART_HEIGHT }}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={series} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
            <CartesianGrid vertical={false} stroke={COLORS.line} strokeOpacity={0.8} />
            {band && (
              <ReferenceArea
                y1={SOIL_ON_BELOW}
                y2={SOIL_OFF_ABOVE}
                fill={BAND_FILL}
                fillOpacity={BAND_FILL_OPACITY}
                stroke={COLORS.blue}
                strokeOpacity={0.6}
                ifOverflow="extendDomain"
              />
            )}
            <XAxis
              dataKey="t"
              type="number"
              scale="time"
              domain={['dataMin', 'dataMax']}
              tickFormatter={tickFormatter}
              tick={{ fill: COLORS.inkMuted, fontSize: 12 }}
              tickLine={false}
              axisLine={{ stroke: COLORS.line }}
              minTickGap={32}
            />
            <YAxis
              domain={domain}
              width={40}
              tick={{ fill: COLORS.inkMuted, fontSize: 12 }}
              tickLine={false}
              axisLine={false}
              allowDecimals={false}
            />
            <Tooltip
              content={<ChartTooltip unit={unit} decimals={decimals} />}
              cursor={{ stroke: COLORS.inkMuted, strokeWidth: 1 }}
              isAnimationActive={false}
            />
            <Line
              type="monotone"
              dataKey={dataKey}
              stroke={COLORS.blue}
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 4, stroke: '#FFFFFF', strokeWidth: 2, fill: COLORS.blue }}
              connectNulls={false}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {stats && (
        <dl className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-ink-muted tabular">
          <div className="flex gap-1"><dt>Terendah</dt><dd className="font-semibold text-ink">{formatNumber(stats.min, decimals)} {unit}</dd></div>
          <div className="flex gap-1"><dt>Tertinggi</dt><dd className="font-semibold text-ink">{formatNumber(stats.max, decimals)} {unit}</dd></div>
          <div className="flex gap-1"><dt>Rata-rata</dt><dd className="font-semibold text-ink">{formatNumber(stats.avg, decimals)} {unit}</dd></div>
        </dl>
      )}
    </figure>
  )
}
