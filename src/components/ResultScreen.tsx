import { motion } from 'framer-motion'
import { useMemo } from 'react'

/** Celebration (confetti) or laughing-emoji rain behind the result card. */
export default function ResultEffects({ outcome }: { outcome: 'win' | 'lose' }) {
  const pieces = useMemo(
    () =>
      Array.from({ length: outcome === 'win' ? 60 : 28 }, (_, i) => ({
        id: i,
        left: Math.random() * 100,
        delay: Math.random() * 2.5,
        duration: 3 + Math.random() * 3,
        size: outcome === 'win' ? 6 + Math.random() * 8 : 22 + Math.random() * 26,
        rotate: Math.random() * 720 - 360,
        color: ['#a855f7', '#3b82f6', '#22d3ee', '#f472b6', '#facc15'][i % 5],
        emoji: ['😂', '🤣', '😆', '😹'][i % 4],
      })),
    [outcome],
  )
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      {pieces.map((p) => (
        <motion.div
          key={p.id}
          className="absolute -top-16"
          style={{ left: `${p.left}%` }}
          initial={{ y: -80, rotate: 0, opacity: 0 }}
          animate={{ y: '110vh', rotate: p.rotate, opacity: [0, 1, 1, 0.6] }}
          transition={{ duration: p.duration, delay: p.delay, repeat: Infinity, ease: 'linear' }}
        >
          {outcome === 'win' ? (
            <span className="block rounded-sm" style={{ width: p.size, height: p.size * 0.45, background: p.color }} />
          ) : (
            <span style={{ fontSize: p.size }}>{p.emoji}</span>
          )}
        </motion.div>
      ))}
    </div>
  )
}
