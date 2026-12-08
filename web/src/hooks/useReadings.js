import { useCallback, useEffect, useState } from 'react'
import { channelName, supabase, supabaseConfigError } from '../lib/supabase'

const COLUMNS = 'created_at, temp_c, rh, soil_pct, soil_raw, pump_on, mode, tank_ok'
const PAGE_SIZE = 1000 // batas baris per permintaan di Supabase

async function fetchRange(fromIso, toIso) {
  let rows = []
  for (let start = 0; ; start += PAGE_SIZE) {
    let query = supabase
      .from('readings')
      .select(COLUMNS)
      .gte('created_at', fromIso)
      .order('created_at', { ascending: true })
      .range(start, start + PAGE_SIZE - 1)
    if (toIso) query = query.lt('created_at', toIso)
    const { data, error } = await query
    if (error) throw error
    rows = rows.concat(data)
    if (data.length < PAGE_SIZE) return rows
  }
}

/**
 * Data sensor dalam rentang waktu.
 * - { windowMs, live: true }: N milidetik terakhir, ditambah data baru lewat Realtime.
 * - { from, to }: rentang tetap (Date), untuk halaman Riwayat.
 */
export function useReadings({ windowMs, live = false, from, to } = {}) {
  const [attempt, setAttempt] = useState(0)
  // Hasil disimpan bersama kunci permintaannya. Kalau kunci berbeda dengan permintaan sekarang,
  // berarti data baru sedang diambil (state loading).
  const [result, setResult] = useState({ key: null, rows: [], status: 'loading', error: null })

  const fromIso = from ? from.toISOString() : null
  const toIso = to ? to.toISOString() : null
  const key = `${windowMs}|${fromIso}|${toIso}|${attempt}`

  useEffect(() => {
    if (!supabase) return
    if (!windowMs && !fromIso) return
    let active = true

    const start = fromIso ?? new Date(Date.now() - windowMs).toISOString()
    fetchRange(start, toIso)
      .then((data) => {
        if (active) setResult({ key, rows: data, status: data.length ? 'ready' : 'empty', error: null })
      })
      .catch((err) => {
        if (active) setResult({ key, rows: [], status: 'error', error: err.message ?? String(err) })
      })

    let channel = null
    if (live && windowMs) {
      channel = supabase
        .channel(channelName('readings-range'))
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'readings' }, (payload) => {
          const cutoff = Date.now() - windowMs
          setResult((prev) => ({
            ...prev,
            rows: [...prev.rows, payload.new].filter((r) => new Date(r.created_at).getTime() >= cutoff),
            status: 'ready',
          }))
        })
        .subscribe()
    }

    return () => {
      active = false
      if (channel) supabase.removeChannel(channel)
    }
  }, [key, windowMs, live, fromIso, toIso])

  const reload = useCallback(() => setAttempt((n) => n + 1), [])

  if (supabaseConfigError) return { rows: [], status: 'error', error: supabaseConfigError, reload }
  if (result.key !== key) return { rows: [], status: 'loading', error: null, reload }
  return { rows: result.rows, status: result.status, error: result.error, reload }
}
