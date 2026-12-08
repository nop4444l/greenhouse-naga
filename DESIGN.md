# DESIGN.md: Website Greenhouse Buah Naga Kuning

Arah desain untuk website alat tugas akhir. Dipakai bersama `WEBSITE_PLAN.md`. Semua keputusan di bawah punya alasan tertulis; kalau mau mengubah, tulis juga alasannya.

## Design Read
Situs proyek + live monitoring untuk alat tugas akhir, untuk dosen pembimbing/penguji dan pengunjung umum, dengan bahasa visual terang dan bersih bernuansa biru.

`Dial: ENERGY 2 / RHYTHM 2 / MOTION 2`

- ENERGY 2: cukup percaya diri untuk presentasi sidang, tapi data tetap jadi fokus, bukan dekorasi.
- RHYTHM 2: susunan konsisten dengan beberapa jeda (halaman Beranda punya komposisi berbeda per bagian; halaman Monitoring rapi dan seragam karena isinya data).
- MOTION 2: transisi halus dan reveal sekali saat scroll. Tidak ada animasi berulang tanpa henti.

## Palet (2 warna inti + 1 aksen, sudah dicek kontras WCAG AA)
| Token | Hex | Dipakai untuk | Alasan |
|---|---|---|---|
| `--bg` | `#FFFFFF` | Latar halaman | Permintaan pemilik: latar putih |
| `--ink` | `#0B1F3A` | Teks utama | Navy, kontras 16,5:1 di putih; lebih lembut dari hitam murni |
| `--ink-muted` | `#4A5B73` | Teks sekunder | Kontras 6,9:1 di putih, 6,1:1 di `--surface` |
| `--blue` | `#1F5BD6` | Warna inti: tombol utama, link, garis grafik | Permintaan pemilik: biru. Teks putih di atasnya 6,0:1 |
| `--blue-deep` | `#0E3A8C` | Ujung gelap gradient, hover tombol | Teks putih 10,5:1 |
| `--surface` | `#EAF1FD` | Latar kartu/panel sekunder | Biru sangat muda, membedakan panel tanpa bayangan |
| `--line` | `#C7D7F5` | Garis pemisah dekoratif | Hanya dekoratif, bukan batas input |
| `--field-border` | `#6B7C93` | Batas input & kontrol | Kontras 4,3:1 (syarat komponen UI minimal 3:1) |
| `--accent` | `#F2B705` | Aksen kuning (OPSIONAL, perlu persetujuan pemilik) | Merujuk "buah naga kuning". Hanya untuk penanda pita setpoint tanah; teks di atasnya pakai `--ink` (9,1:1) |
| `--ok` | `#1E7B45` | Status normal / online | Status nyata, bukan dekorasi |
| `--danger` | `#B42318` | Status error / offline | Status nyata, bukan dekorasi |

Status tidak boleh dibedakan dengan warna saja: selalu ada teks ("Online", "Offline", "Pompa menyala").

## Gradient (dibatasi, ada alasannya)
- Hanya SATU elemen: panel "Kondisi sekarang" di Beranda dan Monitoring.
- `linear-gradient(135deg, #1F5BD6, #0E3A8C)`, biru ke biru tua (satu keluarga warna, bukan biru ke ungu/cyan).
- Alasan: panel ini adalah titik fokus halaman (data live). Gradient memisahkannya dari panel lain yang datar.
- Teks putih lolos kontras di kedua ujung (6,0:1 dan 10,5:1).
- Dilarang: gradient di latar seluruh halaman, di setiap kartu, atau glow/orb di belakang hero.

## Tipografi
- **Plus Jakarta Sans** (Google Fonts), bobot 400, 600, 700.
  - Alasan: typeface buatan studio Indonesia (Tokotype), cocok dengan identitas proyek tugas akhir di Indonesia, dan tetap mudah dibaca di layar kecil.
- Angka live memakai `font-variant-numeric: tabular-nums` supaya lebar angka tidak berubah saat nilainya berganti (angka tidak "goyang").
- Tidak memakai heading monospace atau label huruf kapital dengan spasi lebar.

## Motif identitas
**Pita setpoint kelembapan tanah (30–45%)**: area berwarna di grafik dan di indikator tanah yang menunjukkan rentang kerja pompa. Motif ini spesifik untuk alat ini (berasal dari logika hysteresis firmware), dipakai berulang di Beranda, Monitoring, dan Riwayat.
- Nilai 30 dan 45 diambil dari konstanta firmware (`SOIL_ON_BELOW`, `SOIL_OFF_ABOVE`). Kalau firmware berubah, motif ini ikut diubah.

## Bentuk & kedalaman
- Radius: 6px untuk tombol/input, 12px untuk kartu. Tidak semua elemen dibuat bentuk pil; pil hanya untuk chip status.
- Bayangan: hanya panel "Kondisi sekarang" (elevasi karena titik fokus). Kartu lain datar dengan `--surface` atau garis `--line`.
- Glassmorphism, glow, latar grid/titik: tidak dipakai.

## Gerak (MOTION 2)
| Animasi | Durasi | Tujuan |
|---|---|---|
| Angka live crossfade/geser kecil saat nilai baru masuk | 250–300 ms | Memberi tahu pengguna bahwa data baru saja diperbarui |
| Chip "Pompa menyala" berubah warna + skala 1 kali | 200 ms | Menandai perubahan status nyata |
| Reveal sekali saat scroll (opacity + geser 12px) di bagian "Cara kerja" Beranda | 400 ms | Mengarahkan urutan baca penjelasan alat |
| Hover/active/focus pada tombol & link | 150 ms | Umpan balik interaksi |

- Tidak ada pulse/bounce/float yang berulang terus.
- Semua animasi non-esensial mati saat `prefers-reduced-motion: reduce`.

## Ikon
- Ikon hanya di kartu sensor (termometer, tetes air, tanah/tanaman, pompa) untuk membantu pemindaian cepat.
- Tidak memakai ikon sparkle, petir, robot, atau ikon "AI".

## Copy
- Bahasa Indonesia, kalimat langsung, tanpa kata pemasaran ("revolusioner", "cerdas", "mulus").
- Tanpa em dash.
- Tidak ada angka, testimoni, atau klaim tanpa data nyata.
