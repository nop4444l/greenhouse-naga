import { Link } from 'react-router-dom'
import LivePanel from '../components/LivePanel'
import SoilBand from '../components/SoilBand'
import { usePageTitle } from '../hooks/usePageTitle'
import { useReveal } from '../hooks/useReveal'
import {
  DHT_INTERVAL_SECONDS,
  MANUAL_MAX_SECONDS,
  PUMP_COOLDOWN_MINUTES,
  PUMP_MAX_SECONDS,
  REMOTE_MAX_SECONDS,
  SAVE_INTERVAL_SECONDS,
  SOIL_INTERVAL_SECONDS,
  SOIL_OFF_ABOVE,
  SOIL_ON_BELOW,
} from '../lib/config'
import { formatNumber } from '../lib/format'

// Alur nyata alat sesuai firmware greenhouse_naga_v1.ino (angka dari lib/config.js).
const FLOW = [
  {
    title: 'Membaca sensor',
    text: `DHT22 membaca suhu dan kelembapan udara tiap ${formatNumber(DHT_INTERVAL_SECONDS)} detik. Sensor tanah dibaca tiap ${SOIL_INTERVAL_SECONDS} detik dan hanya diberi daya saat dibaca supaya probe tidak cepat berkarat, lalu nilai mentahnya diubah menjadi persen. Hasilnya tampil di LCD.`,
  },
  {
    title: 'Memutuskan di ESP32',
    text: `ESP32 membandingkan kelembapan tanah dengan dua batas: ${SOIL_ON_BELOW}% dan ${SOIL_OFF_ABOVE}%. Pompa dinyalakan kalau tanah di bawah ${SOIL_ON_BELOW}% dan alat tidak sedang masa jeda.`,
  },
  {
    title: 'Menyiram',
    text: `Relay menyalakan pompa 12V. Pompa mati saat tanah mencapai ${SOIL_OFF_ABOVE}% atau setelah menyala ${PUMP_MAX_SECONDS} detik, mana yang lebih dulu. Setelah itu ada jeda ${PUMP_COOLDOWN_MINUTES} menit supaya air sempat meresap sebelum pompa boleh menyala lagi.`,
  },
  {
    title: 'Tombol manual di alat',
    text: `Selama push button ditahan, pompa menyala, paling lama ${MANUAL_MAX_SECONDS} detik sekali tekan. Saat tombol dilepas, alat langsung kembali ke mode otomatis.`,
  },
  {
    title: 'Mengirim data (firmware v2)',
    text: `ESP32 mengirim data lewat MQTT ke HiveMQ Cloud. Node-RED menyimpannya ke database tiap ${SAVE_INTERVAL_SECONDS} detik, lalu website ini membacanya. Dari dashboard Node-RED yang privat, pompa juga bisa dinyalakan jarak jauh, paling lama ${REMOTE_MAX_SECONDS} detik. Kalau WiFi putus, alat tetap menyiram seperti biasa.`,
  },
]

const COMPONENTS = [
  { name: 'ESP32 DevKit V1', role: 'Membaca sensor, menjalankan logika pompa, dan mengirim data lewat WiFi.' },
  { name: 'DHT22', role: 'Mengukur suhu dan kelembapan udara.' },
  { name: 'Sensor tanah (modul MH)', role: 'Mengukur kadar air tanah lewat keluaran analog.' },
  { name: 'Relay 1 channel', role: 'Menyambung dan memutus listrik 12V ke pompa.' },
  { name: 'Pompa 12V', role: 'Menyiram tanah.' },
  { name: 'LCD I2C 16x2', role: 'Menampilkan suhu, kelembapan, kelembapan tanah, mode, dan status pompa di alat.' },
  { name: 'Push button', role: 'Menyalakan pompa secara manual selama ditahan.' },
  { name: 'Float switch (opsional)', role: 'Mengunci pompa tetap mati saat air tangki habis.' },
]

// Status pengembangan. Ganti "[sudah / belum]" dengan keadaan sebenarnya:
// done: true = sudah jalan, done: false = belum, done: null = belum diisi.
const PROGRESS = [
  { item: 'Rangkaian sensor dan logika pompa (firmware v1.2)', done: true, note: 'Sudah jalan' },
  { item: 'Kalibrasi sensor tanah (nilai kering dan basah)', done: null },
  { item: 'Firmware v2: WiFi dan MQTT ke HiveMQ Cloud', done: false, note: 'Belum diuji di alat' },
  { item: 'Node-RED menyimpan data ke Supabase', done: null },
  { item: 'Database Supabase', done: true, note: 'Sudah dibuat' },
  { item: 'Website monitoring (halaman ini)', done: true, note: 'Sudah dibuat' },
  { item: 'Float switch untuk tangki air', done: false, note: 'Belum terpasang' },
]

function ProgressStatus({ done, note }) {
  if (done === null) return <span className="shrink-0 text-sm whitespace-nowrap text-ink-muted">[sudah / belum]</span>
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-sm font-semibold ${
        done ? 'bg-ok text-white' : 'border border-field-border text-ink'
      }`}
    >
      {note ?? (done ? 'Sudah jalan' : 'Belum')}
    </span>
  )
}

export default function Home() {
  usePageTitle(null)
  const flowRef = useReveal()

  return (
    <>
      <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
        <div className="lg:col-span-5 lg:pt-2">
          <h1 className="text-3xl leading-tight font-bold text-ink sm:text-4xl">Greenhouse Buah Naga Kuning</h1>
          <p className="mt-4 text-lg text-ink-muted">
            Alat tugas akhir ini mengukur suhu, kelembapan udara, dan kelembapan tanah di greenhouse buah naga kuning,
            menyalakan pompa penyiram sendiri saat tanah mulai kering, dan menampilkan datanya di sini untuk dosen
            penguji maupun pengunjung umum.
          </p>
          <p className="mt-6">
            <Link
              to="/monitoring"
              className="inline-flex min-h-11 items-center rounded-md bg-blue px-5 font-semibold text-white transition-colors duration-150 hover:bg-blue-deep active:bg-ink"
            >
              Lihat grafik 24 jam terakhir
            </Link>
          </p>
        </div>
        <div className="lg:col-span-7">
          <LivePanel />
        </div>
      </div>

      <section aria-labelledby="cara-kerja" className="mt-20">
        <h2 id="cara-kerja" className="text-2xl font-bold text-ink">Cara kerja alat</h2>
        <div ref={flowRef} className="reveal mt-8 grid gap-10 lg:grid-cols-12">
          <ol className="lg:col-span-6">
            {FLOW.map((step, i) => (
              <li key={step.title} className="relative flex gap-4 pb-8 last:pb-0">
                {i < FLOW.length - 1 && (
                  <span aria-hidden="true" className="absolute top-8 bottom-0 left-[0.6875rem] w-0.5 bg-line" />
                )}
                <span className="relative mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-blue text-xs font-bold text-white tabular">
                  {i + 1}
                </span>
                <div>
                  <h3 className="font-semibold text-ink">{step.title}</h3>
                  <p className="mt-1 text-ink-muted">{step.text}</p>
                </div>
              </li>
            ))}
          </ol>

          <div className="rounded-xl bg-surface p-5 sm:p-6 lg:col-span-6">
            <h3 className="text-lg font-semibold text-ink">Kapan pompa menyala</h3>
            <p className="mt-1 text-sm text-ink-muted">Kelembapan tanah dalam persen</p>
            <div className="mt-5">
              <SoilBand size="lg" />
            </div>
            <dl className="mt-6 space-y-4">
              <div>
                <dt className="font-semibold text-ink">Di bawah {SOIL_ON_BELOW}%</dt>
                <dd className="text-ink-muted">
                  Tanah dianggap kering, pompa menyala, kecuali alat sedang masa jeda {PUMP_COOLDOWN_MINUTES} menit.
                </dd>
              </div>
              <div>
                <dt className="font-semibold text-ink">{SOIL_ON_BELOW}% sampai {SOIL_OFF_ABOVE}% (area berwarna)</dt>
                <dd className="text-ink-muted">Pompa mempertahankan keadaan terakhirnya, menyala atau mati.</dd>
              </div>
              <div>
                <dt className="font-semibold text-ink">{SOIL_OFF_ABOVE}% ke atas</dt>
                <dd className="text-ink-muted">Pompa mati.</dd>
              </div>
            </dl>
            <p className="mt-6 border-t border-line pt-4 text-sm text-ink-muted">
              Jarak antara {SOIL_ON_BELOW}% dan {SOIL_OFF_ABOVE}% mencegah pompa menyala dan mati berulang kali saat
              nilai tanah naik turun sedikit di sekitar satu batas. Kedua angka ini adalah nilai awal prototype, belum
              rekomendasi agronomi untuk buah naga.
            </p>
          </div>
        </div>
      </section>

      <div className="mt-20 grid gap-12 lg:grid-cols-12">
        <section aria-labelledby="komponen" className="lg:col-span-7">
          <h2 id="komponen" className="text-2xl font-bold text-ink">Komponen yang dipakai</h2>
          <dl className="mt-6 border-t border-line">
            {COMPONENTS.map((c) => (
              <div key={c.name} className="grid gap-1 border-b border-line py-4 sm:grid-cols-[13rem_1fr] sm:gap-6">
                <dt className="font-semibold text-ink">{c.name}</dt>
                <dd className="text-ink-muted">{c.role}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section aria-labelledby="status" className="lg:col-span-5">
          <h2 id="status" className="text-2xl font-bold text-ink">Status pengembangan</h2>
          <ul className="mt-6 space-y-3">
            {PROGRESS.map((p) => (
              <li key={p.item} className="flex items-start justify-between gap-4 rounded-md border border-line px-4 py-3">
                <span className="text-ink">{p.item}</span>
                <ProgressStatus done={p.done} note={p.note} />
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  )
}
