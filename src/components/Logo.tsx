export default function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <div className="relative grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-purple-500 to-blue-600 shadow-lg shadow-purple-600/40">
        <svg viewBox="0 0 32 32" className="h-6 w-6" fill="none" stroke="white" strokeWidth={2.6} strokeLinecap="round">
          <circle cx="11" cy="13" r="1.2" fill="white" />
          <circle cx="21" cy="13" r="1.2" fill="white" />
          <path d="M10 21h12" />
        </svg>
      </div>
      {!compact && (
        <span className="font-display text-lg font-bold tracking-tight text-white">
          DON'T <span className="text-gradient">LAUGH</span>
        </span>
      )}
    </div>
  )
}
