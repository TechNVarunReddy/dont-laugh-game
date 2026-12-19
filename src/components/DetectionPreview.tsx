import { motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { ScanFace } from 'lucide-react'
import { LEVEL_COLORS } from '../utils/smileDetection'
import type { SmileLevel } from '../utils/smileDetection'

/**
 * Illustrated PREVIEW of the in-game detection UI for the landing page.
 * It is an animation, clearly labelled as a preview - the real detection
 * only runs on your webcam inside the game.
 */
const CYCLE: Array<{ level: SmileLevel; score: number; mouth: string; label: string }> = [
  { level: 'neutral', score: 0.08, mouth: 'M78 132 Q100 133 122 132', label: 'Straight face' },
  { level: 'possible', score: 0.33, mouth: 'M76 131 Q100 140 124 131', label: 'Possible smile' },
  { level: 'smile', score: 0.72, mouth: 'M72 126 Q100 152 128 126', label: 'Smile detected!' },
]

export default function DetectionPreview() {
  const [i, setI] = useState(0)
  useEffect(() => {
    const t = window.setInterval(() => setI((v) => (v + 1) % CYCLE.length), 1800)
    return () => window.clearInterval(t)
  }, [])
  const s = CYCLE[i]
  const color = LEVEL_COLORS[s.level]

  return (
    <div className="glass glow-border relative p-4 sm:p-5">
      <div className="mb-3 flex items-center justify-between">
        <span className="chip text-slate-300">
          <ScanFace size={14} className="text-cyan-300" /> Detection preview
        </span>
        <span className="text-[10px] font-semibold tracking-widest text-slate-500 uppercase">Illustration</span>
      </div>
      <div
        className="relative aspect-[4/3] overflow-hidden rounded-2xl border-2 bg-gradient-to-b from-slate-900 to-black transition-colors duration-500"
        style={{ borderColor: color, boxShadow: `0 0 40px -10px ${color}` }}
      >
        <div className="bg-grid absolute inset-0 opacity-60" />
        <svg viewBox="0 0 200 200" className="absolute inset-0 m-auto h-[88%]">
          {/* face oval */}
          <ellipse cx="100" cy="100" rx="58" ry="74" fill="none" stroke="rgba(168,85,247,0.55)" strokeWidth="1.5" strokeDasharray="3 4" />
          {/* landmark dots */}
          {Array.from({ length: 28 }, (_, k) => {
            const a = (k / 28) * Math.PI * 2
            return <circle key={k} cx={100 + Math.cos(a) * 58} cy={100 + Math.sin(a) * 74} r="1.4" fill="rgba(168,85,247,0.8)" />
          })}
          {/* eyes */}
          {[72, 128].map((x) => (
            <g key={x}>
              <ellipse cx={x} cy="82" rx="12" ry="6" fill="none" stroke="rgba(96,165,250,0.9)" strokeWidth="1.5" />
              <circle cx={x} cy="82" r="2.5" fill="rgba(96,165,250,0.9)" />
            </g>
          ))}
          <path d="M100 90 L95 112 L105 112" fill="none" stroke="rgba(148,163,184,0.5)" strokeWidth="1.2" />
          {/* mouth */}
          <motion.path
            d={s.mouth}
            animate={{ d: s.mouth }}
            transition={{ duration: 0.5 }}
            fill="none"
            stroke={color}
            strokeWidth="3"
            strokeLinecap="round"
          />
          {[0, 1].map((k) => (
            <motion.circle key={k} r="3" fill={color} animate={{ cx: k ? (s.level === 'smile' ? 128 : 124) : s.level === 'smile' ? 72 : 76, cy: s.level === 'smile' ? 126 : 131 }} />
          ))}
        </svg>
        <motion.div className="absolute top-0 right-0 left-0 h-12 bg-gradient-to-b from-cyan-400/25 to-transparent" animate={{ y: ['-10%', '700%'] }} transition={{ repeat: Infinity, duration: 3, ease: 'linear' }} />
      </div>
      <div className="mt-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="h-3 w-3 rounded-full transition-colors" style={{ background: color, boxShadow: `0 0 12px ${color}` }} />
          <span className="font-display font-semibold text-white">{s.label}</span>
        </div>
        <span className="font-display font-bold tabular-nums" style={{ color }}>
          {Math.round(s.score * 100)}%
        </span>
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/5">
        <motion.div className="h-full rounded-full" style={{ background: color }} animate={{ width: `${s.score * 100}%` }} transition={{ duration: 0.5 }} />
      </div>
    </div>
  )
}
