# WEBSITE_PLAN.md: Website Greenhouse Buah Naga Kuning

Rencana teknis website alat tugas akhir. Baca bersama `CLAUDE.md` (konteks alat & firmware) dan `DESIGN.md` (arah desain).

## 1. Tujuan dan batasan
- Website publik yang menjelaskan alat dan menampilkan **data live** dari greenhouse (suhu, kelembapan udara, kelembapan tanah, status pompa).
- Menyimpan **riwayat data** untuk analisis di laporan (bisa diunduh CSV).
- **Website ini hanya membaca data (read-only).** Kontrol pompa tetap lewat dashboard Node-RED yang privat.
  - Alasan: website publik bisa dibuka siapa saja. Kalau kontrol pompa ada di sini, siapa pun bisa menyalakan pompa.
- Tanpa XAMPP/Laragon: tidak ada PHP atau MySQL lokal. Website dijalankan dengan Node.js + Vite, database di cloud (Supabase).

## 2. Arsitektur
```
ESP32 ──MQTT/TLS──► HiveMQ Cloud ◄── Node-RED (server/laptop, menyala 24 jam)
                                         │  insert data (service_role key, RAHASIA)
                                         ▼
                                     Supabase (PostgreSQL + Realtime)
                                         │  baca saja (anon key + RLS)
                                         ▼
                              Website React (Vercel) ──► browser/HP pengunjung
```
- **Kenapa website tidak langsung ke MQTT?** Username/password MQTT akan ikut terkirim ke browser dan bisa dibaca orang. Dengan Supabase, browser hanya memegang *anon key* yang memang aman dipublikasikan, asalkan Row Level Security (RLS) hanya mengizinkan baca.
- **Node-RED wajib menyala** agar data masuk ke database. Kalau Node-RED mati, website tetap jalan tapi menampilkan status "data terakhir X menit lalu".

## 3. Stack
| Bagian | Pilihan | Alasan |
|---|---|---|
| Build tool | Vite (template React) | Dev server cepat, tidak butuh XAMPP |
| UI | React | Diminta pemilik |
| Styling | Tailwind CSS v4 + plugin `@tailwindcss/vite` | Diminta pemilik; v4 tidak butuh `tailwind.config.js`, token warna di CSS lewat `@theme` |
| Routing | `react-router-dom` | 4 halaman |
| Grafik | Recharts | Mendukung area berwarna untuk pita setpoint (motif identitas) |
| Animasi | CSS transition dulu; `motion` hanya jika perlu | Supaya ringan. Paket `motion` (dulu Framer Motion), import dari `motion/react` |
| Database + live | Supabase (`@supabase/supabase-js`) | PostgreSQL gratis + fitur Realtime |
| Hosting | Vercel (Hobby, gratis) | Deploy otomatis dari GitHub. Alternatif: Netlify, Cloudflare Pages |

## 4. Yang harus disiapkan
### Software di laptop
- [ ] **Node.js versi LTS** dari nodejs.org (npm ikut terpasang). Cek: `node -v` dan `npm -v`.
- [ ] **Git**. Cek: `git --version`.
- [ ] **VS Code** + ekstensi: Claude Code, Tailwind CSS IntelliSense, ESLint.
- [ ] Browser (Chrome/Edge) untuk tes, termasuk mode tampilan HP di DevTools.

### Akun (semua gratis)
- [ ] **GitHub**: menyimpan kode, sumber deploy ke Vercel.
- [ ] **Supabase**: database + live update.
- [ ] **Vercel**: hosting website (login pakai akun GitHub).
- [ ] **HiveMQ Cloud**: broker MQTT (sudah direncanakan untuk firmware v2).

### Sudah harus jalan sebelum website punya data
- [ ] Firmware v2 (WiFi + MQTT) di ESP32.
- [ ] Node-RED menyala 24 jam dan meneruskan data ke Supabase.

### Batasan paket gratis (cek ulang saat mendaftar, bisa berubah)
- Supabase Free: database 500 MB per project, maksimal 2 project aktif, dan **project dijeda otomatis kalau aktivitas databasenya rendah selama seminggu**. Insert rutin dari Node-RED biasanya cukup untuk mencegahnya, tapi tidak dijamin. Cek dashboard Supabase rutin menjelang sidang.
- Vercel Hobby: gratis, khusus pemakaian pribadi/non-komersial (proyek tugas akhir masuk kategori ini).

## 5. Database (Supabase)
Jalankan di **SQL Editor** Supabase:

```sql
-- Data sensor berkala
create table public.readings (
  id          bigint generated always as identity primary key,
  created_at  timestamptz not null default now(),
  temp_c      real,
  rh          real,
  soil_pct    smallint,
  soil_raw    smallint,
  pump_on     boolean not null,
  mode        text not null,          -- 'AUTO' | 'MANUAL' | 'REMOTE'
  tank_ok     boolean
);
create index readings_created_at_idx on public.readings (created_at desc);

-- Kejadian pompa ON/OFF
create table public.pump_events (
  id          bigint generated always as identity primary key,
  created_at  timestamptz not null default now(),
  state       text not null check (state in ('on','off')),
  source      text not null,          -- 'auto' | 'manual' | 'remote'
  reason      text
);

-- Status perangkat (satu baris saja)
create table public.device_status (
  id          int primary key default 1 check (id = 1),
  online      boolean not null default false,
  updated_at  timestamptz not null default now()
);
insert into public.device_status (id) values (1);

-- Keamanan: publik hanya boleh BACA
alter table public.readings      enable row level security;
alter table public.pump_events   enable row level security;
alter table public.device_status enable row level security;
create policy "baca publik" on public.readings      for select to anon using (true);
create policy "baca publik" on public.pump_events   for select to anon using (true);
create policy "baca publik" on public.device_status for select to anon using (true);
-- Tidak ada policy insert/update untuk anon. Node-RED memakai service_role key (melewati RLS).

-- Aktifkan live update
alter publication supabase_realtime add table public.readings, public.pump_events, public.device_status;
```

**Frekuensi simpan:** simpan ke `readings` tiap **60 detik** (bukan tiap pesan MQTT). Sekitar 1.440 baris/hari, jauh di bawah batas 500 MB selama periode tugas akhir. Tampilan live tetap memakai pesan terbaru.

**Kunci (API key):**
| Kunci | Dipakai di | Boleh publik? |
|---|---|---|
| `anon` / publishable key | Website (`.env`) | Ya, aman karena RLS hanya izinkan baca |
| `service_role` / secret key | Node-RED saja | **TIDAK.** Jangan pernah taruh di kode website atau GitHub |

## 6. Halaman (navigasi hanya berisi halaman yang benar-benar ada)
### `/` Beranda
1. **Panel "Kondisi sekarang"** (titik fokus, satu-satunya elemen bergradient): suhu, RH, tanah, status pompa, "diperbarui X detik lalu", status online/offline.
2. **Satu kalimat** tentang alat dan untuk siapa. Tanpa slogan.
3. **Cara kerja alat**: alur nyata sensor → ESP32 → keputusan → pompa, dengan angka dari firmware (pompa menyala di bawah 30%, mati di 45%, maksimal 20 detik, jeda 5 menit). Bentuknya mengikuti proses asli, bukan template "3 langkah".
4. **Komponen yang dipakai**: daftar hardware nyata (ESP32 DevKit V1, DHT22, sensor tanah, relay, pompa 12V, LCD). Daftar, bukan grid kartu identik.
5. **Status pengembangan** (jujur): apa yang sudah jalan, apa yang belum (misalnya float switch belum terpasang).

### `/monitoring`
- Kartu: suhu, RH, tanah (dengan pita setpoint 30–45%), pompa + mode.
- Grafik 24 jam terakhir (suhu & RH; tanah dengan pita setpoint).
- Tabel 20 kejadian pompa terakhir (waktu, ON/OFF, sumber, alasan).

### `/riwayat`
- Pilih rentang tanggal, grafik, tombol **"Unduh CSV"** untuk data Bab 4.

### `/tentang`
- Judul tugas akhir: `[JUDUL TA]`, penulis: `[Nama / NIM]`, pembimbing: `[Nama pembimbing]`, Universitas Telkom.
- Tidak ada foto/logo yang dibuat-buat; gunakan foto alat asli `[FOTO ALAT]` kalau tersedia.

**Tidak dibuat:** testimoni, FAQ generik, statistik tanpa sumber, logo "dipercaya oleh", tombol kontrol pompa.

## 7. State wajib (setiap tampilan data)
| State | Kondisi | Yang ditampilkan |
|---|---|---|
| Loading | Data sedang diambil | Kerangka kartu + teks "Mengambil data sensor…" |
| Kosong | Tabel belum berisi data | "Belum ada data. Pastikan ESP32 menyala dan Node-RED berjalan." |
| Error | Gagal terhubung ke Supabase | "Gagal memuat data: [pesan]. Coba muat ulang halaman." + tombol "Muat ulang" |
| Data lama | Data terakhir > 2 menit | Badge "Offline" + "Data terakhir: [waktu]" (angka tetap tampil, diberi keterangan) |

## 8. Struktur folder website
```
greenhouse-naga/
├── CLAUDE.md
├── DESIGN.md
├── WEBSITE_PLAN.md
├── firmware/ ...
├── hardware/ ...
├── nodered/ ...
└── web/
    ├── .env.local              # TIDAK di-commit
    ├── .env.example            # contoh isi .env, boleh di-commit
    ├── index.html
    ├── vite.config.js
    ├── vercel.json             # rewrite agar route React tidak 404
    └── src/
        ├── main.jsx
        ├── App.jsx             # router + layout
        ├── index.css           # @import "tailwindcss" + @theme token warna
        ├── lib/supabase.js     # inisialisasi client
        ├── hooks/
        │   ├── useLatestReading.js   # data terakhir + realtime
        │   └── useReadings.js        # data rentang waktu
        ├── components/
        │   ├── LivePanel.jsx
        │   ├── SensorCard.jsx
        │   ├── SoilBand.jsx          # pita setpoint (motif identitas)
        │   ├── HistoryChart.jsx
        │   ├── PumpEventsTable.jsx
        │   └── StateMessage.jsx      # loading / kosong / error
        └── pages/
            ├── Home.jsx
            ├── Monitoring.jsx
            ├── History.jsx
            └── About.jsx
```

## 9. Langkah membuat proyek
```bash
# 1. Buat proyek React + Vite (di dalam folder greenhouse-naga)
npm create vite@latest web -- --template react
cd web
npm install

# 2. Tailwind CSS v4
npm install tailwindcss @tailwindcss/vite

# 3. Library lain
npm install @supabase/supabase-js react-router-dom recharts
# opsional, hanya jika animasi CSS tidak cukup:
# npm install motion

# 4. Jalankan di laptop
npm run dev
```

`vite.config.js`:
```js
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
})
```

`src/index.css` (token dari `DESIGN.md`):
```css
@import "tailwindcss";

@theme {
  --font-sans: "Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif;
  --color-ink: #0B1F3A;
  --color-ink-muted: #4A5B73;
  --color-blue: #1F5BD6;
  --color-blue-deep: #0E3A8C;
  --color-surface: #EAF1FD;
  --color-line: #C7D7F5;
  --color-field-border: #6B7C93;
  --color-accent: #F2B705;
  --color-ok: #1E7B45;
  --color-danger: #B42318;
}

@layer base {
  a[href], button:not(:disabled), summary, select, [role="button"] { cursor: pointer; }
  button:disabled { cursor: not-allowed; }
  :focus-visible { outline: 2px solid var(--color-blue); outline-offset: 2px; }
  .tabular { font-variant-numeric: tabular-nums; }
}

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation: none !important; transition: none !important; }
}
```

`.env.example`:
```
VITE_SUPABASE_URL=[URL project Supabase]
VITE_SUPABASE_ANON_KEY=[anon / publishable key]
```

`src/lib/supabase.js`:
```js
import { createClient } from '@supabase/supabase-js'

export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY
)
```

`src/hooks/useLatestReading.js` (pola dasar data live + state):
```js
import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

export function useLatestReading() {
  const [data, setData] = useState(null)
  const [status, setStatus] = useState('loading') // loading | empty | error | ready
  const [error, setError] = useState(null)

  useEffect(() => {
    let active = true

    supabase
      .from('readings')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(1)
      .then(({ data, error }) => {
        if (!active) return
        if (error) { setError(error.message); setStatus('error'); return }
        if (!data.length) { setStatus('empty'); return }
        setData(data[0]); setStatus('ready')
      })

    const channel = supabase
      .channel('readings-live')
      .on('postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'readings' },
        (payload) => { setData(payload.new); setStatus('ready') })
      .subscribe()

    return () => { active = false; supabase.removeChannel(channel) }
  }, [])

  return { data, status, error }
}
```

`vercel.json` (agar membuka `/monitoring` langsung tidak 404):
```json
{ "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }] }
```

## 10. Node-RED → Supabase
- Pakai node **http request** (tidak perlu node tambahan):
  - Method `POST`, URL `[URL project]/rest/v1/readings`
  - Header: `apikey: [service_role key]`, `Authorization: Bearer [service_role key]`, `Content-Type: application/json`, `Prefer: return=minimal`
- Topik MQTT dari firmware v2 (`firmware/greenhouse_naga_v2/`):

  | Topik | Arah | Isi | Tujuan di Supabase |
  |---|---|---|---|
  | `greenhouse/naga/data` | ESP32 → | JSON tiap 10 s: `temp_c, rh, soil_pct, soil_raw, pump_on, mode, tank_ok` (nama = kolom tabel, nilai gagal = `null`) | insert `readings` (1 per 60 s) |
  | `greenhouse/naga/event` | ESP32 → | JSON saat pompa berubah: `state, source, reason` | insert `pump_events` |
  | `greenhouse/naga/status` | ESP32 → (retained, LWT) | `online` / `offline` | update `device_status` |
  | `greenhouse/naga/cmd` | → ESP32 | `ON` / `OFF` dari dashboard Node-RED (mode REMOTE, maks 20 s) | tidak disimpan |

- Alur data: `mqtt in (greenhouse/naga/data)` → `json` → `delay/rate limit 1 pesan per 60 s` (buang pesan antara) → `http request` (JSON sudah sesuai kolom, tidak perlu node `function`).
- Kejadian pompa: `mqtt in (greenhouse/naga/event)` → `json` → `http request` ke `pump_events`.
- Status LWT `greenhouse/naga/status` → `function` (`{online: msg.payload === "online", updated_at: new Date().toISOString()}`) → `http request` `PATCH [URL project]/rest/v1/device_status?id=eq.1`.
- Simpan service_role key di **environment variable/credential Node-RED**, bukan di dalam flow yang di-export.

## 11. Deploy ke Vercel
1. Push folder proyek ke repository GitHub (pastikan `.env.local` ada di `.gitignore`).
2. Di Vercel: **Add New → Project → Import** repository.
3. **Root Directory:** `web`. Framework terdeteksi sebagai Vite.
4. **Environment Variables:** isi `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY`.
5. Deploy. Setiap `git push` ke branch utama akan deploy ulang otomatis.

## 12. Aturan untuk AI agent
1. Ikuti `DESIGN.md` untuk semua keputusan visual. Jangan menambah warna di luar palet.
2. Gradient hanya di panel "Kondisi sekarang". Tidak ada glow, glassmorphism, latar grid/titik, atau orb.
3. Website **read-only**. Jangan membuat tombol kontrol pompa atau menaruh kredensial MQTT/service_role di kode web.
4. Tidak ada angka, testimoni, atau klaim karangan. Data hanya dari Supabase; teks yang belum ada pakai placeholder `[...]`.
5. Setiap tampilan data wajib punya state loading, kosong, error, dan data lama.
6. Navigasi hanya ke halaman yang ada (Beranda, Monitoring, Riwayat, Tentang).
7. Mobile wajib rapi: tanpa scroll horizontal, target sentuh minimal 44px.
8. Aksesibilitas: `<html lang="id">`, satu `h1` per halaman, label di setiap input, fokus keyboard terlihat, kontras WCAG AA.
9. Animasi sesuai tabel di `DESIGN.md`, tidak ada loop tanpa henti, hormati `prefers-reduced-motion`.
10. Copy bahasa Indonesia, tanpa em dash, tanpa kata pemasaran.
11. Sebelum menyatakan selesai: `npm run build` sukses, buka setiap halaman, klik setiap tombol/link, cek console tanpa error, cek tampilan HP. Laporkan hasilnya per elemen.

## 13. Data yang masih perlu diisi
- `[JUDUL TA]`, `[Nama / NIM]`, `[Nama pembimbing]`
- `[FOTO ALAT]` (foto asli prototype)
- Konfirmasi aksen kuning `#F2B705`: dipakai / tidak
- Host Node-RED: `[laptop / server]`
