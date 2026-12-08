// Angka dari konstanta firmware (greenhouse_naga_v1.ino, v1.2). Kalau firmware berubah, ubah juga di sini.
export const SOIL_ON_BELOW = 30 // SOIL_ON_BELOW: pompa menyala di bawah nilai ini (%)
export const SOIL_OFF_ABOVE = 45 // SOIL_OFF_ABOVE: pompa mati di nilai ini (%)
export const PUMP_MAX_SECONDS = 20 // PUMP_MAX_ON_MS
export const PUMP_COOLDOWN_MINUTES = 5 // PUMP_REST_MS
export const MANUAL_MAX_SECONDS = 30 // MANUAL_MAX_MS
export const REMOTE_MAX_SECONDS = 20 // REMOTE_MAX_MS (firmware v2)
export const DHT_INTERVAL_SECONDS = 2.5 // DHT_INTERVAL
export const SOIL_INTERVAL_SECONDS = 2 // SOIL_INTERVAL

// Node-RED menyimpan ke Supabase tiap 60 detik (WEBSITE_PLAN.md bagian 5).
export const SAVE_INTERVAL_SECONDS = 60

// Data terakhir lebih tua dari ini dianggap offline (WEBSITE_PLAN.md bagian 7).
export const STALE_AFTER_MS = 2 * 60 * 1000

// Celah lebih dari ini di grafik digambar terputus, bukan disambung lurus.
export const GAP_BREAK_MS = 5 * 60 * 1000

// Batas rentang di halaman Riwayat supaya unduhan tetap ringan (sekitar 1.440 baris per hari).
export const MAX_RANGE_DAYS = 31
