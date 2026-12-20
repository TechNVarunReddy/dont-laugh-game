import { motion } from 'framer-motion'

interface Props {
  remainingMs: number
  totalMs: number
  running: boolean
  /** Endless mode: show elapsed time counting up; ring loops every totalMs. */
  countUp?: boolean
}

/** Circular countdown ring. */
export default function GameTimer({ remainingMs, totalMs, running, countUp = false }: Props) {
  const r = 54
  const c = 2 * Math.PI * r
  const frac = countUp ? (remainingMs % totalMs) / totalMs : totalMs > 0 ? remainingMs / totalMs : 0
  const secs = countUp ? Math.floor(remainingMs / 1000) : Math.ceil(remainingMs / 1000)
  const mm = Math.floor(secs / 60)
  const ss = String(secs % 60).padStart(2, '0')
  const urgent = !countUp && secs <= 10 && running
  return (
    <div className="relative grid h-36 w-36 shrink-0 place-items-center">
      <svg viewBox="0 0 128 128" className="absolute inset-0 -rotate-90">
        <defs>
          <linearGradient id="timerGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#a855f7" />
            <stop offset="100%" stopColor="#22d3ee" />
          </linearGradient>
        </defs>
        <circle cx="64" cy="64" r={r} stroke="rgba(255,255,255,0.07)" strokeWidth="9" fill="none" />
        <circle
          cx="64"
          cy="64"
          r={r}
          stroke={urgent ? '#f87171' : 'url(#timerGrad)'}
          strokeWidth="9"
          strokeLinecap="round"
          fill="none"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - frac)}
          style={{ transition: 'stroke-dashoffset 0.1s linear', filter: 'drop-shadow(0 0 6px rgba(168,85,247,0.6))' }}
        />
      </svg>
      <motion.div
        className="text-center"
        animate={urgent ? { scale: [1, 1.08, 1] } : { scale: 1 }}
        transition={{ repeat: urgent ? Infinity : 0, duration: 1 }}
      >
        <p className={`font-display text-4xl font-bold tabular-nums ${urgent ? 'text-red-300' : 'text-white'}`}>
          {mm}:{ss}
        </p>
        <p className="text-[10px] font-semibold tracking-[0.2em] text-slate-400 uppercase">{countUp ? 'survived' : 'remaining'}</p>
      </motion.div>
    </div>
  )
}
