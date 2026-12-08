const oneDecimal = new Intl.NumberFormat('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
const whole = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 })

export function formatNumber(value, decimals = 1) {
  if (value === null || value === undefined || Number.isNaN(value)) return null
  return decimals === 0 ? whole.format(value) : oneDecimal.format(value)
}

const dateTime = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
})
const dateTimeSeconds = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', second: '2-digit',
})
const timeOnly = new Intl.DateTimeFormat('id-ID', { hour: '2-digit', minute: '2-digit' })
const dayMonth = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short' })

export const formatDateTime = (t) => dateTime.format(new Date(t))
export const formatDateTimeSeconds = (t) => dateTimeSeconds.format(new Date(t))
export const formatTime = (t) => timeOnly.format(new Date(t))
export const formatDayMonth = (t) => dayMonth.format(new Date(t))

export function formatAgo(timestamp, now) {
  const seconds = Math.max(0, Math.round((now - new Date(timestamp).getTime()) / 1000))
  if (seconds < 60) return `${seconds} detik lalu`
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes} menit lalu`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours} jam lalu`
  return formatDateTime(timestamp)
}

// Nilai untuk input type="date" (YYYY-MM-DD) dalam zona waktu lokal.
export function toDateInputValue(date) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export const SOURCE_LABEL = { auto: 'Otomatis', manual: 'Manual (tombol di alat)', remote: 'Remote (Node-RED)' }
export const MODE_LABEL = { AUTO: 'Otomatis', MANUAL: 'Manual (tombol ditahan)', REMOTE: 'Remote (Node-RED)' }
