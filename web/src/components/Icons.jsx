// Ikon kartu sensor (DESIGN.md: ikon hanya di kartu sensor, untuk pemindaian cepat).
const base = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
  focusable: 'false',
}

export function IconThermometer(props) {
  return (
    <svg {...base} {...props}>
      <path d="M10 13.5V5a2 2 0 1 1 4 0v8.5a4 4 0 1 1-4 0Z" />
      <path d="M12 9v7" />
      <circle cx="12" cy="17" r="1.5" fill="currentColor" stroke="none" />
    </svg>
  )
}

export function IconDroplet(props) {
  return (
    <svg {...base} {...props}>
      <path d="M12 3.5c3 3.6 6 7 6 10.5a6 6 0 0 1-12 0c0-3.5 3-6.9 6-10.5Z" />
      <path d="M9.5 14.5a2.5 2.5 0 0 0 2.5 2.5" />
    </svg>
  )
}

export function IconSoil(props) {
  return (
    <svg {...base} {...props}>
      <path d="M12 14V8" />
      <path d="M12 10c0-2.5-1.8-4-4.5-4C7.5 8.5 9.3 10 12 10Z" />
      <path d="M12 9c0-2.5 1.8-4 4.5-4 0 2.5-1.8 4-4.5 4Z" />
      <path d="M3 14h18" />
      <path d="M6 17.5h2M11 17.5h2M16 17.5h2M8.5 20.5h2M13.5 20.5h2" />
    </svg>
  )
}

export function IconPump(props) {
  return (
    <svg {...base} {...props}>
      <rect x="3" y="9" width="9" height="9" rx="1.5" />
      <path d="M12 12h5a2 2 0 0 1 2 2v1" />
      <path d="M7.5 9V6h3" />
      <path d="M19 18.5c.9 1 1.5 1.7 1.5 2.3a1.5 1.5 0 0 1-3 0c0-.6.6-1.3 1.5-2.3Z" />
    </svg>
  )
}
