import { useEffect, useState } from 'react'

// Waktu sekarang yang diperbarui berkala, untuk teks "diperbarui X detik lalu".
export function useNow(intervalMs = 1000) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs)
    return () => clearInterval(id)
  }, [intervalMs])
  return now
}
