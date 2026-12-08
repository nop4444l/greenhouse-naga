import { useEffect, useState } from 'react'
import { channelName, supabase, supabaseConfigError } from '../lib/supabase'

// N kejadian pompa terakhir, terbaru di atas, ditambah kejadian baru lewat Realtime.
export function usePumpEvents(limit = 20) {
  const [events, setEvents] = useState([])
  const [status, setStatus] = useState(supabaseConfigError ? 'error' : 'loading')
  const [error, setError] = useState(supabaseConfigError)

  useEffect(() => {
    if (!supabase) return
    let active = true

    supabase
      .from('pump_events')
      .select('id, created_at, state, source, reason')
      .order('created_at', { ascending: false })
      .limit(limit)
      .then(({ data, error }) => {
        if (!active) return
        if (error) { setError(error.message); setStatus('error'); return }
        setEvents(data)
        setStatus(data.length ? 'ready' : 'empty')
      })

    const channel = supabase
      .channel(channelName('pump-events'))
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'pump_events' }, (payload) => {
        setEvents((prev) => [payload.new, ...prev].slice(0, limit))
        setStatus('ready')
      })
      .subscribe()

    return () => { active = false; supabase.removeChannel(channel) }
  }, [limit])

  return { events, status, error }
}
