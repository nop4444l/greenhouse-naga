import { useEffect, useState } from 'react'
import { channelName, supabase, supabaseConfigError } from '../lib/supabase'

// Data sensor terakhir + status perangkat (LWT MQTT), keduanya diperbarui lewat Supabase Realtime.
export function useLatestReading() {
  const [data, setData] = useState(null)
  const [device, setDevice] = useState(null)
  const [status, setStatus] = useState(supabaseConfigError ? 'error' : 'loading') // loading | empty | error | ready
  const [error, setError] = useState(supabaseConfigError)

  useEffect(() => {
    if (!supabase) return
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

    // Status perangkat bersifat tambahan: kalau gagal dibaca, panel tetap jalan dari umur data.
    supabase
      .from('device_status')
      .select('online, updated_at')
      .eq('id', 1)
      .maybeSingle()
      .then(({ data }) => { if (active && data) setDevice(data) })

    const channel = supabase
      .channel(channelName('latest'))
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'readings' },
        (payload) => { setData(payload.new); setError(null); setStatus('ready') })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'device_status' },
        (payload) => setDevice(payload.new))
      .subscribe()

    return () => { active = false; supabase.removeChannel(channel) }
  }, [])

  return { data, device, status, error }
}
