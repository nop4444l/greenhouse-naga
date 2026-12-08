import { Link } from 'react-router-dom'
import { usePageTitle } from '../hooks/usePageTitle'

export default function NotFound() {
  usePageTitle('Halaman tidak ditemukan')
  return (
    <>
      <h1 className="text-3xl font-bold text-ink">Halaman tidak ditemukan</h1>
      <p className="mt-2 text-ink-muted">Alamat ini tidak ada di website. Halaman yang tersedia ada di menu atas.</p>
      <p className="mt-6">
        <Link to="/" className="inline-flex min-h-11 items-center font-semibold text-blue-deep underline underline-offset-4 hover:text-blue">
          Kembali ke Beranda
        </Link>
      </p>
    </>
  )
}
