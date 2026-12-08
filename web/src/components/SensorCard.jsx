// Satu nilai sensor di dalam panel "Kondisi sekarang".
// animKey berubah saat nilai baru masuk, sehingga angka diberi animasi masuk singkat.
export default function SensorCard({ icon: Icon, label, value, unit, animKey, children }) {
  return (
    <div className="border-t border-white/30 pt-4">
      <div className="flex items-center gap-2 text-sm font-semibold">
        <Icon className="h-5 w-5 shrink-0" />
        <span>{label}</span>
      </div>
      {value !== undefined && (
        <p className="mt-2 flex items-baseline gap-1">
          {value === null ? (
            <span className="text-lg font-semibold">Tidak terbaca</span>
          ) : (
            <>
              <span key={animKey} className="value-in tabular text-4xl leading-none font-bold">{value}</span>
              <span className="text-lg font-semibold">{unit}</span>
            </>
          )}
        </p>
      )}
      {children}
    </div>
  )
}
