// Salinan token warna untuk grafik SVG (Recharts butuh nilai hex langsung).
// Harus sama dengan @theme di index.css.
export const COLORS = {
  ink: '#0B1F3A',
  inkMuted: '#4A5B73',
  blue: '#1F5BD6',
  blueDeep: '#0E3A8C',
  surface: '#EAF1FD',
  line: '#C7D7F5',
  accent: '#F2B705',
}

// Warna pita setpoint tanah 30–45%.
// Aksen kuning (#F2B705) masih menunggu persetujuan pemilik. Kalau disetujui,
// ganti baris di bawah menjadi: export const USE_ACCENT_BAND = true
export const USE_ACCENT_BAND = false

export const BAND_FILL = USE_ACCENT_BAND ? COLORS.accent : COLORS.line
export const BAND_FILL_OPACITY = USE_ACCENT_BAND ? 0.35 : 0.7
