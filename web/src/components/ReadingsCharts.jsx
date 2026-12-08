import { useMemo } from 'react'
import { useNow } from '../hooks/useNow'
import { STALE_AFTER_MS } from '../lib/config'
import { formatDateTime, formatNumber } from '../lib/format'
import { toChartSeries } from '../lib/series'
import HistoryChart from './HistoryChart'
import StateMessage from './StateMessage'

// Tiga grafik (suhu, RH, tanah) dengan satu penanganan state untuk ketiganya.
export default function ReadingsCharts({ rows, status, error, onRetry, live = false }) {
  const series = useMemo(() => toChartSeries(rows), [rows])
  const now = useNow(30000)

  if (status === 'loading') {
    return (
      <div>
        <div className="grid gap-6 lg:grid-cols-2" aria-hidden="true">
          <div className="h-60 rounded-xl bg-surface" />
          <div className="h-60 rounded-xl bg-surface" />
        </div>
        <div className="mt-4">
          <StateMessage kind="loading" />
        </div>
      </div>
    )
  }

  if (status === 'empty' || status === 'error') {
    return (
      <div className="rounded-xl border border-line p-5">
        <StateMessage kind={status} error={error} onRetry={onRetry} />
      </div>
    )
  }

  const last = rows[rows.length - 1]
  const stale = live && last && now - new Date(last.created_at).getTime() > STALE_AFTER_MS

  return (
    <div>
      <p className="text-sm text-ink-muted">
        {formatNumber(rows.length, 0)} data tersimpan, {formatDateTime(rows[0].created_at)} sampai {formatDateTime(last.created_at)}.
        {stale && (
          <>
            {' '}
            <span className="font-semibold text-danger">Offline:</span> belum ada data baru sejak {formatDateTime(last.created_at)}.
          </>
        )}
      </p>
      <div className="mt-6 grid gap-x-8 gap-y-10 lg:grid-cols-2">
        <HistoryChart title="Suhu udara" rows={rows} series={series} dataKey="temp_c" unit="°C" />
        <HistoryChart title="Kelembapan udara" rows={rows} series={series} dataKey="rh" unit="%" domain={[0, 100]} />
        <div className="lg:col-span-2">
          <HistoryChart
            title="Kelembapan tanah"
            rows={rows}
            series={series}
            dataKey="soil_pct"
            unit="%"
            decimals={0}
            domain={[0, 100]}
            band
          />
        </div>
      </div>
    </div>
  )
}
