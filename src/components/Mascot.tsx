import { motion } from 'framer-motion'
import type { SmileLevel } from '../utils/smileDetection'

interface Props {
  level: SmileLevel
  phase: string
}

const MOODS: Record<SmileLevel | 'idle', { face: string; mouth: string; brows: string; say: string; color: string }> = {
  idle: { face: '#a78bfa', mouth: 'M22 42 H42', brows: 'M18 22 L28 24 M36 24 L46 22', say: 'Ready?', color: 'text-purple-200' },
  neutral: { face: '#a78bfa', mouth: 'M22 42 H42', brows: 'M18 23 L28 23 M36 23 L46 23', say: 'Stone cold.', color: 'text-emerald-300' },
  possible: { face: '#facc15', mouth: 'M22 43 Q32 39 42 43', brows: 'M18 20 L28 25 M36 25 L46 20', say: 'Uh oh...', color: 'text-yellow-200' },
  smile: { face: '#f87171', mouth: 'M22 40 Q32 54 42 40 Z', brows: 'M18 18 L28 22 M36 22 L46 18', say: 'NOOO!', color: 'text-red-300' },
}

/** "Mr. Deadpan": a little referee who reacts to your smile level. */
export default function Mascot({ level, phase }: Props) {
  const mood = MOODS[phase === 'playing' ? level : 'idle']
  return (
    <div className="hidden shrink-0 flex-col items-center sm:flex" aria-hidden>
      <motion.svg
        viewBox="0 0 64 64"
        className="h-16 w-16"
        animate={level === 'smile' && phase === 'playing' ? { rotate: [-8, 8, -8], scale: 1.1 } : level === 'possible' && phase === 'playing' ? { y: [0, -2, 0] } : { rotate: 0, scale: 1 }}
        transition={{ repeat: Infinity, duration: level === 'smile' ? 0.3 : 0.8 }}
      >
        <motion.circle cx="32" cy="32" r="28" animate={{ fill: mood.face }} transition={{ duration: 0.3 }} />
        <circle cx="32" cy="32" r="28" fill="url(#mascotShine)" />
        <defs>
          <radialGradient id="mascotShine" cx="0.35" cy="0.3" r="0.8">
            <stop offset="0" stopColor="white" stopOpacity="0.35" />
            <stop offset="1" stopColor="black" stopOpacity="0.15" />
          </radialGradient>
        </defs>
        <circle cx="23" cy="30" r="3.2" fill="#0f0f1a" />
        <circle cx="41" cy="30" r="3.2" fill="#0f0f1a" />
        <path d={mood.brows} stroke="#0f0f1a" strokeWidth="2.6" strokeLinecap="round" fill="none" />
        <path d={mood.mouth} stroke="#0f0f1a" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill={level === 'smile' && phase === 'playing' ? '#0f0f1a' : 'none'} />
        {level === 'possible' && phase === 'playing' && <path d="M50 18 q3 5 0 8 q-3 -3 0 -8" fill="#7dd3fc" />}
      </motion.svg>
      <span className={`mt-1 text-[11px] font-bold whitespace-nowrap ${mood.color}`}>{mood.say}</span>
    </div>
  )
}
