import LivePanel from '../components/LivePanel'
import PumpEventsTable from '../components/PumpEventsTable'
import ReadingsCharts from '../components/ReadingsCharts'
import { usePageTitle } from '../hooks/usePageTitle'
import { usePumpEvents } from '../hooks/usePumpEvents'
import { useReadings } from '../hooks/useReadings'

const DAY_MS = 24 * 60 * 60 * 1000

export default function Monitoring() {
  usePageTitle('Monitoring')
  const readings = useReadings({ windowMs: DAY_MS, live: true })
  const pump = usePumpEvents(20)

  return (
    <>
      <h1 className="text-3xl font-bold text-ink">Monitoring</h1>
      <p className="mt-2 max-w-2xl text-ink-muted">
        Data langsung dari greenhouse. Halaman ini hanya menampilkan data; pompa dikendalikan dari dashboard Node-RED
        yang tidak dibuka untuk publik.
      </p>

      <div className="mt-8">
        <LivePanel wide details />
      </div>

      <section aria-labelledby="grafik" className="mt-14">
        <h2 id="grafik" className="text-2xl font-bold text-ink">Grafik 24 jam terakhir</h2>
        <div className="mt-4">
          <ReadingsCharts {...readings} onRetry={readings.reload} live />
        </div>
      </section>

      <section aria-labelledby="kejadian" className="mt-14">
        <h2 id="kejadian" className="text-2xl font-bold text-ink">20 kejadian pompa terakhir</h2>
        <p className="mt-2 text-sm text-ink-muted">Terbaru di atas. Kejadian baru muncul otomatis.</p>
        <div className="mt-4">
          <PumpEventsTable {...pump} />
        </div>
      </section>
    </>
  )
}
