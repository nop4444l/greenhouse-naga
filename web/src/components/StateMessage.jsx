// Pesan state wajib (WEBSITE_PLAN.md bagian 7): loading, kosong, error.
// tone="dark" dipakai di atas panel bergradient, tone="light" di latar putih.
export default function StateMessage({ kind, error, tone = 'light', onRetry }) {
  const muted = tone === 'dark' ? 'text-surface' : 'text-ink-muted'

  if (kind === 'loading') {
    return (
      <p role="status" className={`text-sm ${muted}`}>
        Mengambil data sensor…
      </p>
    )
  }

  if (kind === 'empty') {
    return (
      <p role="status" className={`text-sm ${tone === 'dark' ? 'text-white' : 'text-ink'}`}>
        Belum ada data. Pastikan ESP32 menyala dan Node-RED berjalan.
      </p>
    )
  }

  if (kind === 'error') {
    const button =
      tone === 'dark'
        ? 'bg-white text-blue-deep hover:bg-surface active:bg-line'
        : 'bg-blue text-white hover:bg-blue-deep active:bg-ink'
    return (
      <div role="alert" className="flex flex-col items-start gap-3">
        <p className={`text-sm ${tone === 'dark' ? 'text-white' : 'text-danger'}`}>
          Gagal memuat data: {error}. Coba muat ulang halaman.
        </p>
        <button
          type="button"
          onClick={onRetry ?? (() => window.location.reload())}
          className={`inline-flex min-h-11 items-center rounded-md px-4 text-sm font-semibold transition-colors duration-150 ${button}`}
        >
          Muat ulang
        </button>
      </div>
    )
  }

  return null
}
