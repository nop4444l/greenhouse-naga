import { formatDateTimeSeconds, SOURCE_LABEL } from '../lib/format'
import StateMessage from './StateMessage'

function StateChip({ state }) {
  const on = state === 'on'
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-sm font-semibold ${
        on ? 'bg-blue text-white' : 'border border-field-border text-ink'
      }`}
    >
      {on ? 'Menyala' : 'Mati'}
    </span>
  )
}

export default function PumpEventsTable({ events, status, error }) {
  if (status !== 'ready') {
    return (
      <div className="rounded-xl border border-line p-5">
        <StateMessage kind={status} error={error} />
      </div>
    )
  }

  return (
    <>
      {/* Layar lebar: tabel. */}
      <div className="hidden overflow-hidden rounded-xl border border-line sm:block">
        <table className="w-full text-left text-sm">
          <caption className="sr-only">Kejadian pompa terakhir, terbaru di atas</caption>
          <thead className="bg-surface text-ink">
            <tr>
              <th scope="col" className="px-4 py-3 font-semibold">Waktu</th>
              <th scope="col" className="px-4 py-3 font-semibold">Pompa</th>
              <th scope="col" className="px-4 py-3 font-semibold">Sumber</th>
              <th scope="col" className="px-4 py-3 font-semibold">Alasan</th>
            </tr>
          </thead>
          <tbody>
            {events.map((e) => (
              <tr key={e.id} className="border-t border-line">
                <td className="px-4 py-3 whitespace-nowrap tabular">{formatDateTimeSeconds(e.created_at)}</td>
                <td className="px-4 py-3"><StateChip state={e.state} /></td>
                <td className="px-4 py-3">{SOURCE_LABEL[e.source] ?? e.source}</td>
                <td className="px-4 py-3 text-ink-muted">{e.reason || 'Tidak dicatat'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Layar HP: daftar, supaya tidak ada scroll horizontal. */}
      <ul className="divide-y divide-line rounded-xl border border-line sm:hidden">
        {events.map((e) => (
          <li key={e.id} className="p-4">
            <div className="flex items-center justify-between gap-3">
              <StateChip state={e.state} />
              <span className="text-sm text-ink-muted tabular">{formatDateTimeSeconds(e.created_at)}</span>
            </div>
            <p className="mt-2 text-sm text-ink">Sumber: {SOURCE_LABEL[e.source] ?? e.source}</p>
            <p className="mt-1 text-sm text-ink-muted">Alasan: {e.reason || 'tidak dicatat'}</p>
          </li>
        ))}
      </ul>
    </>
  )
}
