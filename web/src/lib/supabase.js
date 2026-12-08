import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY

const isFilled = (v) => typeof v === 'string' && v.length > 0 && !v.startsWith('[')

// Kalau .env.local belum diisi, website tetap jalan dan menampilkan pesan error yang jelas,
// bukan layar putih.
export const supabaseConfigError =
  isFilled(url) && isFilled(key)
    ? null
    : 'Supabase belum dikonfigurasi. Isi VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY di file web/.env.local'

export const supabase = supabaseConfigError ? null : createClient(url, key)

let channelCount = 0
// Nama channel unik per langganan, supaya dua komponen tidak berbagi channel yang sama.
export function channelName(base) {
  channelCount += 1
  return `${base}-${channelCount}`
}
