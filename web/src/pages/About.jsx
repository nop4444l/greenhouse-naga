import { usePageTitle } from '../hooks/usePageTitle'

const INFO = [
  { label: 'Judul tugas akhir', value: '[JUDUL TA]' },
  { label: 'Penulis', value: '[Nama / NIM]' },
  { label: 'Pembimbing', value: '[Nama pembimbing]' },
  { label: 'Institusi', value: 'Universitas Telkom' },
]

const PIPELINE = [
  { name: 'ESP32', text: 'Membaca sensor dan mengendalikan pompa di greenhouse.' },
  { name: 'HiveMQ Cloud', text: 'Broker MQTT. ESP32 mengirim data ke sini lewat koneksi terenkripsi (TLS).' },
  { name: 'Node-RED', text: 'Menerima data dari MQTT dan menyimpannya ke database tiap 60 detik.' },
  { name: 'Supabase', text: 'Database PostgreSQL yang menyimpan riwayat data dan mengirim data baru secara langsung.' },
  { name: 'Website ini', text: 'Membaca data dari Supabase dan menampilkannya.' },
]

export default function About() {
  usePageTitle('Tentang')

  return (
    <>
      <h1 className="text-3xl font-bold text-ink">Tentang</h1>

      <div className="mt-8 grid gap-10 lg:grid-cols-12">
        <dl className="border-t border-line lg:col-span-7">
          {INFO.map((row) => (
            <div key={row.label} className="grid gap-1 border-b border-line py-4 sm:grid-cols-[11rem_1fr] sm:gap-6">
              <dt className="font-semibold text-ink">{row.label}</dt>
              <dd className={row.value.startsWith('[') ? 'text-ink-muted' : 'text-ink'}>{row.value}</dd>
            </div>
          ))}
        </dl>

        {/* Foto asli prototype belum tersedia. Ganti blok ini dengan <img> foto alat (beri width, height, dan alt). */}
        <figure className="lg:col-span-5">
          <div className="flex aspect-[4/3] items-center justify-center rounded-xl border-2 border-dashed border-field-border bg-surface p-6 text-center text-ink-muted">
            [FOTO ALAT]
          </div>
          <figcaption className="mt-2 text-sm text-ink-muted">Foto prototype akan ditambahkan.</figcaption>
        </figure>
      </div>

      <section aria-labelledby="jalur-data" className="mt-16 max-w-3xl">
        <h2 id="jalur-data" className="text-2xl font-bold text-ink">Jalur data</h2>
        <ol className="mt-6 space-y-4">
          {PIPELINE.map((p, i) => (
            <li key={p.name} className="grid gap-1 sm:grid-cols-[11rem_1fr] sm:gap-6">
              <span className="font-semibold text-ink">
                <span className="text-blue-deep tabular">{i + 1}.</span> {p.name}
              </span>
              <span className="text-ink-muted">{p.text}</span>
            </li>
          ))}
        </ol>

        <h2 className="mt-14 text-2xl font-bold text-ink">Kenapa website ini hanya menampilkan data</h2>
        <p className="mt-4 text-ink-muted">
          Website ini bisa dibuka siapa saja. Kalau tombol pompa ada di sini, siapa pun bisa menyalakan pompa. Karena
          itu kontrol pompa hanya ada di dashboard Node-RED yang privat. Website juga tidak terhubung langsung ke MQTT,
          supaya username dan password broker tidak ikut terkirim ke browser pengunjung.
        </p>
      </section>
    </>
  )
}
