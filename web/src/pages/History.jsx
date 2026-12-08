import { useState } from 'react'
import ReadingsCharts from '../components/ReadingsCharts'
import { usePageTitle } from '../hooks/usePageTitle'
import { useReadings } from '../hooks/useReadings'
import { MAX_RANGE_DAYS } from '../lib/config'
import { downloadCsv } from '../lib/csv'
import { formatNumber, toDateInputValue } from '../lib/format'

const DAY_MS = 24 * 60 * 60 * 1000

function toRange(fromValue, toValue) {
  const from = new Date(`${fromValue}T00:00:00`)
  const to = new Date(new Date(`${toValue}T00:00:00`).getTime() + DAY_MS) // sampai akhir hari terpilih
  return { from, to, fromValue, toValue }
}

function validate(fromValue, toValue) {
  if (!fromValue || !toValue) return 'Isi kedua tanggal.'
  const { from, to } = toRange(fromValue, toValue)
  if (from >= to) return 'Tanggal awal harus sebelum atau sama dengan tanggal akhir.'
  if ((to - from) / DAY_MS > MAX_RANGE_DAYS) return `Rentang maksimal ${MAX_RANGE_DAYS} hari.`
  return null
}

const inputClass =
  'mt-1 block min-h-11 w-full rounded-md border border-field-border bg-white px-3 text-ink tabular sm:w-48'

export default function History() {
  usePageTitle('Riwayat')
  // Default: 7 hari terakhir termasuk hari ini. Dihitung sekali saat halaman dibuka.
  const [{ today, weekAgo }] = useState(() => ({
    today: toDateInputValue(new Date()),
    weekAgo: toDateInputValue(new Date(Date.now() - 6 * DAY_MS)),
  }))

  const [fromInput, setFromInput] = useState(weekAgo)
  const [toInput, setToInput] = useState(today)
  const [range, setRange] = useState(() => toRange(weekAgo, today))
  const [formError, setFormError] = useState(null)

  const readings = useReadings({ from: range.from, to: range.to })
  const canDownload = readings.status === 'ready'

  function handleSubmit(event) {
    event.preventDefault()
    const message = validate(fromInput, toInput)
    setFormError(message)
    if (message) return
    if (fromInput === range.fromValue && toInput === range.toValue) readings.reload()
    else setRange(toRange(fromInput, toInput))
  }

  function handleDownload() {
    downloadCsv(readings.rows, `greenhouse-naga_${range.fromValue}_${range.toValue}.csv`)
  }

  return (
    <>
      <h1 className="text-3xl font-bold text-ink">Riwayat data</h1>
      <p className="mt-2 max-w-2xl text-ink-muted">
        Pilih rentang tanggal untuk melihat grafik dan mengunduh data mentah dalam format CSV. Rentang maksimal{' '}
        {MAX_RANGE_DAYS} hari.
      </p>

      <form onSubmit={handleSubmit} noValidate className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-end">
        <div>
          <label htmlFor="dari" className="text-sm font-semibold text-ink">Dari tanggal</label>
          <input
            id="dari"
            type="date"
            value={fromInput}
            max={today}
            onChange={(e) => setFromInput(e.target.value)}
            aria-describedby={formError ? 'form-error' : undefined}
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="sampai" className="text-sm font-semibold text-ink">Sampai tanggal</label>
          <input
            id="sampai"
            type="date"
            value={toInput}
            max={today}
            onChange={(e) => setToInput(e.target.value)}
            aria-describedby={formError ? 'form-error' : undefined}
            className={inputClass}
          />
        </div>
        <button
          type="submit"
          className="inline-flex min-h-11 items-center justify-center rounded-md bg-blue px-5 font-semibold text-white transition-colors duration-150 hover:bg-blue-deep active:bg-ink"
        >
          Tampilkan data
        </button>
      </form>
      {formError && (
        <p id="form-error" role="alert" className="mt-3 text-sm font-semibold text-danger">{formError}</p>
      )}

      <section aria-labelledby="hasil" className="mt-12">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <h2 id="hasil" className="text-2xl font-bold text-ink">Grafik rentang terpilih</h2>
          <div className="flex flex-col items-start gap-1 sm:items-end">
            <button
              type="button"
              onClick={handleDownload}
              disabled={!canDownload}
              aria-describedby="csv-info"
              className="inline-flex min-h-11 items-center justify-center rounded-md border-2 border-blue px-5 font-semibold text-blue-deep transition-colors duration-150 hover:bg-surface active:bg-line disabled:border-field-border disabled:text-ink-muted disabled:hover:bg-transparent"
            >
              Unduh CSV
            </button>
            <p id="csv-info" className="text-sm text-ink-muted">
              {canDownload
                ? `${formatNumber(readings.rows.length, 0)} baris data mentah`
                : 'Aktif setelah data tampil'}
            </p>
          </div>
        </div>
        <div className="mt-4">
          <ReadingsCharts {...readings} onRetry={readings.reload} />
        </div>
      </section>
    </>
  )
}
