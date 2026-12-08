import { useLatestReading } from '../hooks/useLatestReading'
import { useNow } from '../hooks/useNow'
import { SOIL_OFF_ABOVE, SOIL_ON_BELOW, STALE_AFTER_MS } from '../lib/config'
import { formatAgo, formatDateTime, formatNumber, MODE_LABEL } from '../lib/format'
import { IconDroplet, IconPump, IconSoil, IconThermometer } from './Icons'
import SensorCard from './SensorCard'
import SoilBand from './SoilBand'
import StateMessage from './StateMessage'

// Panel "Kondisi sekarang": titik fokus halaman dan satu-satunya elemen bergradient (DESIGN.md).
export default function LivePanel({ wide = false, details = false }) {
  const { data, device, status, error } = useLatestReading()
  const now = useNow(1000)

  const grid = wide ? 'sm:grid-cols-2 lg:grid-cols-4' : 'sm:grid-cols-2'

  let online = false
  let offlineReason = null
  if (data) {
    const readingTime = new Date(data.created_at).getTime()
    const stale = now - readingTime > STALE_AFTER_MS
    // Pesan LWT "offline" hanya dipercaya kalau datang setelah data terakhir.
    const lwtOffline = device && device.online === false && new Date(device.updated_at).getTime() > readingTime
    online = !stale && !lwtOffline
    if (lwtOffline) offlineReason = 'ESP32 terputus dari MQTT.'
    else if (stale) offlineReason = 'Belum ada data baru lebih dari 2 menit.'
  }

  return (
    <section aria-labelledby="live-title" className="live-panel rounded-xl p-5 text-white sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="live-title" className="text-xl font-bold">Kondisi sekarang</h2>
          {status === 'ready' && (
            <p className="mt-1 text-sm text-surface">
              {online ? `Diperbarui ${formatAgo(data.created_at, now)}` : `Data terakhir: ${formatDateTime(data.created_at)}`}
            </p>
          )}
        </div>
        {status === 'ready' && (
          <span
            className={`inline-flex items-center rounded-full px-3 py-1 text-sm font-semibold text-white ${online ? 'bg-ok' : 'bg-danger'}`}
          >
            {online ? 'Online' : 'Offline'}
          </span>
        )}
      </div>

      {status === 'loading' && (
        <div className="mt-6">
          <div className={`grid gap-4 ${grid}`} aria-hidden="true">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-24 rounded-md bg-white/15" />
            ))}
          </div>
          <div className="mt-4">
            <StateMessage kind="loading" tone="dark" />
          </div>
        </div>
      )}

      {(status === 'empty' || status === 'error') && (
        <div className="mt-6">
          <StateMessage kind={status} error={error} tone="dark" />
        </div>
      )}

      {status === 'ready' && (
        <>
          {!online && (
            <p className="mt-4 text-sm text-white">
              {offlineReason} Angka di bawah adalah data terakhir yang tersimpan, bukan kondisi saat ini.
            </p>
          )}
          <div className={`mt-6 grid gap-x-6 gap-y-5 ${grid}`}>
            <SensorCard
              icon={IconThermometer}
              label="Suhu udara"
              value={formatNumber(data.temp_c)}
              unit="°C"
              animKey={`${data.created_at}-t`}
            />
            <SensorCard
              icon={IconDroplet}
              label="Kelembapan udara"
              value={formatNumber(data.rh)}
              unit="%"
              animKey={`${data.created_at}-rh`}
            />
            <SensorCard
              icon={IconSoil}
              label="Kelembapan tanah"
              value={formatNumber(data.soil_pct, 0)}
              unit="%"
              animKey={`${data.created_at}-soil`}
            >
              <div className="mt-3">
                <SoilBand value={data.soil_pct} tone="dark" />
              </div>
              <p className="mt-1 text-xs text-surface">
                Rentang kerja pompa {SOIL_ON_BELOW}–{SOIL_OFF_ABOVE}%
              </p>
              {details && data.soil_raw !== null && (
                <p className="mt-1 text-xs text-surface tabular">Nilai mentah sensor: {data.soil_raw}</p>
              )}
            </SensorCard>
            <SensorCard icon={IconPump} label="Pompa">
              <p className="mt-2">
                <span
                  key={String(data.pump_on)}
                  className={`chip-pop inline-flex items-center rounded-full px-3 py-1 text-base font-semibold ${
                    data.pump_on ? 'bg-white text-blue-deep' : 'border border-white text-white'
                  }`}
                >
                  {data.pump_on ? 'Pompa menyala' : 'Pompa mati'}
                </span>
              </p>
              <p className="mt-2 text-sm text-surface">Mode: {MODE_LABEL[data.mode] ?? data.mode}</p>
              {details && (
                <p className="mt-1 text-sm text-surface">
                  Tangki air:{' '}
                  {data.tank_ok === null || data.tank_ok === undefined
                    ? 'tidak ada data float switch'
                    : data.tank_ok
                      ? 'air tersedia'
                      : 'air habis'}
                </p>
              )}
            </SensorCard>
          </div>
        </>
      )}
    </section>
  )
}
