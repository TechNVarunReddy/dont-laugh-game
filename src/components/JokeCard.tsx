import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import { MessageSquareText, Sparkles } from 'lucide-react'
import type { ContentItem } from '../data/content'

const PUNCHLINE_DELAY_MS = 2200

/** Animated card for a joke (setup -> punchline reveal) or a meme. */
export default function JokeCard({ item, paused = false, onReveal }: { item: ContentItem | null; paused?: boolean; onReveal?: () => void }) {
  return (
    <div className="relative min-h-[220px]">
      <AnimatePresence mode="wait">
        {!item ? (
          <motion.div
            key="empty"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="glass grid min-h-[220px] place-items-center p-6 text-center"
          >
            <div>
              <MessageSquareText className="mx-auto mb-3 text-purple-300/70" />
              <p className="font-display text-lg text-slate-300">Something funny is coming...</p>
              <p className="mt-1 text-sm text-slate-500">Brace your face.</p>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key={item.id}
            initial={{ opacity: 0, y: 30, rotateX: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, rotateX: 0, scale: 1 }}
            exit={{ opacity: 0, y: -30, scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 260, damping: 24 }}
            className={paused ? 'pointer-events-none blur-md' : ''}
          >
            {item.kind === 'joke' ? <JokeBody item={item} paused={paused} onReveal={onReveal} /> : <MemeBody item={item} />}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function JokeBody({ item, paused, onReveal }: { item: Extract<ContentItem, { kind: 'joke' }>; paused: boolean; onReveal?: () => void }) {
  const [revealed, setRevealed] = useState(false)
  const onRevealRef = useRef(onReveal)
  useEffect(() => {
    onRevealRef.current = onReveal
  }, [onReveal])
  useEffect(() => {
    if (paused || revealed) return
    const t = window.setTimeout(() => {
      setRevealed(true)
      onRevealRef.current?.()
    }, PUNCHLINE_DELAY_MS)
    return () => window.clearTimeout(t)
  }, [paused, revealed])
  return (
    <div className="glass glow-border min-h-[220px] p-6 sm:p-7">
      <span className="chip border-purple-400/30 bg-purple-500/15 text-purple-200">
        <Sparkles size={12} /> {item.category}
      </span>
      <p className="mt-4 font-display text-xl leading-snug font-semibold text-white sm:text-2xl">{item.setup}</p>
      <div className="mt-4 min-h-[3.5rem]">
        <AnimatePresence>
          {revealed ? (
            <motion.p
              initial={{ opacity: 0, scale: 0.8, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ type: 'spring', stiffness: 400, damping: 18 }}
              className="text-gradient font-display text-xl font-bold sm:text-2xl"
            >
              {item.punchline}
            </motion.p>
          ) : (
            <motion.div exit={{ opacity: 0 }} className="flex gap-1.5 pt-3">
              {[0, 1, 2].map((i) => (
                <motion.span
                  key={i}
                  className="h-2.5 w-2.5 rounded-full bg-purple-300/70"
                  animate={{ y: [0, -6, 0] }}
                  transition={{ repeat: Infinity, duration: 0.8, delay: i * 0.15 }}
                />
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}

function MemeBody({ item }: { item: Extract<ContentItem, { kind: 'meme' }> }) {
  return (
    <div className={`glow-border relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br ${item.gradient} p-5`}>
      <p className="text-center font-display text-lg font-bold tracking-wide text-white uppercase drop-shadow-[0_2px_0_rgba(0,0,0,0.8)] sm:text-xl">
        {item.top}
      </p>
      <motion.div
        className="my-3 text-center text-7xl sm:text-8xl"
        animate={{ rotate: [-4, 4, -4], y: [0, -4, 0] }}
        transition={{ repeat: Infinity, duration: 2.4, ease: 'easeInOut' }}
        aria-hidden
      >
        {item.emoji}
      </motion.div>
      <p className="text-center font-display text-lg font-bold tracking-wide text-white uppercase drop-shadow-[0_2px_0_rgba(0,0,0,0.8)] sm:text-xl">
        {item.bottom}
      </p>
    </div>
  )
}
