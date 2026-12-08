import { lazy, Suspense, useEffect } from 'react'
import { Link, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import StateMessage from './components/StateMessage.jsx'
import About from './pages/About.jsx'
import Home from './pages/Home.jsx'
import NotFound from './pages/NotFound.jsx'

// Halaman bergrafik dimuat terpisah, supaya Beranda tidak ikut mengunduh library grafik.
const Monitoring = lazy(() => import('./pages/Monitoring.jsx'))
const History = lazy(() => import('./pages/History.jsx'))

// Navigasi hanya berisi halaman yang benar-benar ada (WEBSITE_PLAN.md bagian 6).
const NAV = [
  { to: '/', label: 'Beranda', end: true },
  { to: '/monitoring', label: 'Monitoring' },
  { to: '/riwayat', label: 'Riwayat' },
  { to: '/tentang', label: 'Tentang' },
]

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  return null
}

const navClass = ({ isActive }) =>
  `inline-flex min-h-11 items-center justify-center rounded-md px-3 text-sm font-semibold transition-colors duration-150 ${
    isActive
      ? 'bg-surface text-blue-deep'
      : 'text-ink-muted hover:bg-surface hover:text-ink active:bg-line'
  }`

export default function App() {
  return (
    <div className="flex min-h-svh flex-col">
      <ScrollToTop />
      <a
        href="#konten"
        className="sr-only focus:not-sr-only focus:absolute focus:inline-flex focus:min-h-11 focus:items-center focus:top-2 focus:left-2 focus:z-10 focus:rounded-md focus:bg-white focus:px-4 focus:py-2 focus:text-ink"
      >
        Lewati ke konten
      </a>

      <header className="border-b border-line">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <Link to="/" className="inline-flex min-h-11 items-center text-base font-bold text-ink hover:text-blue-deep">
            Greenhouse Buah Naga Kuning
          </Link>
          <nav aria-label="Navigasi utama">
            <ul className="grid grid-cols-4 gap-1 sm:flex">
              {NAV.map((item) => (
                <li key={item.to}>
                  <NavLink to={item.to} end={item.end} className={(s) => `${navClass(s)} w-full`}>
                    {item.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </header>

      <main id="konten" className="mx-auto w-full max-w-6xl flex-1 px-4 pt-8 pb-16 sm:px-6 sm:pt-10">
        <Suspense fallback={<StateMessage kind="loading" />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/monitoring" element={<Monitoring />} />
            <Route path="/riwayat" element={<History />} />
            <Route path="/tentang" element={<About />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto max-w-6xl px-4 py-6 text-sm text-ink-muted sm:px-6">
          <p>Tugas akhir [Nama / NIM], Universitas Telkom.</p>
          <p className="mt-1">Website ini hanya menampilkan data. Pompa tidak bisa dikendalikan dari sini.</p>
        </div>
      </footer>
    </div>
  )
}
