import { motion } from 'framer-motion'
import type { DifficultyConfig } from '../utils/gameConfig'
import { LEVEL_COLORS } from '../utils/smileDetection'
import type { SmileLevel } from '../utils/smileDetection'

const LABELS: Record<SmileLevel, { title: string; hint: string }> = {
  neutral: { title: 'Straight face', hint: 'Perfect. Stay stone-cold.' },
  possible: { title: 'Possible smile', hint: 'Careful... relax your mouth.' },
  smile: { title: 'Smile detected!', hint: 'Kill it NOW!' },
}

interface Props {
  score: number
  level: SmileLevel
  cfg: DifficultyConfig
  /** 0..1 progress toward losing (smile held / confirm time) */
  danger: number
  disabled?: boolean
}

/** Green / yellow / red meter showing the live smoothed smile score. */
export default function SmileIndicator({ score, level, cfg, danger, disabled }: Props) {
  const color = disabled ? '#64748b' : LEVEL_COLORS[level]
  const pct = Math.round(score * 100)
  return (
    <div className="glass p-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <motion.span
            className="relative flex h-3.5 w-3.5"
            animate={level === 'smile' && !disabled ? { scale: [1, 1.4, 1] } : { scale: 1 }}
            transition={{ repeat: level === 'smile' ? Infinity : 0, duration: 0.5 }}
          >
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full opacity-60" style={{ background: color }} />
            <span className="relative inline-flex h-3.5 w-3.5 rounded-full" style={{ background: color, boxShadow: `0 0 16px ${color}` }} />
          </motion.span>
          <div>
            <p className="font-display text-sm font-semibold text-white">{disabled ? 'Waiting for face' : LABELS[level].title}</p>
            <p className="text-xs text-slate-400">{disabled ? 'Smile meter paused' : LABELS[level].hint}</p>
          </div>
        </div>
        <span className="font-display text-2xl font-bold tabular-nums" style={{ color }}>
          {disabled ? '--' : pct}
          <span className="text-sm text-slate-500">%</span>
        </span>
      </div>

      <div className="relative mt-4 h-3 overflow-hidden rounded-full bg-white/5">
        {/* Zone backgrounds */}
        <div className="absolute inset-y-0 left-0 bg-emerald-500/15" style={{ width: `${cfg.warnThreshold * 100}%` }} />
        <div
          className="absolute inset-y-0 bg-yellow-400/15"
          style={{ left: `${cfg.warnThreshold * 100}%`, width: `${(cfg.smileThreshold - cfg.warnThreshold) * 100}%` }}
        />
        <div className="absolute inset-y-0 right-0 bg-red-500/15" style={{ left: `${cfg.smileThreshold * 100}%` }} />
        <motion.div
          className="absolute inset-y-0 left-0 rounded-full"
          style={{ background: `linear-gradient(90deg, #22c55e, ${color})`, boxShadow: `0 0 12px ${color}` }}
          animate={{ width: `${disabled ? 0 : Math.max(2, pct)}%` }}
          transition={{ type: 'tween', duration: 0.1 }}
        />
        <div className="absolute inset-y-0 w-0.5 bg-red-400" style={{ left: `${cfg.smileThreshold * 100}%` }} title="Smile threshold" />
      </div>
      <div className="mt-1.5 flex justify-between text-[10px] tracking-wider text-slate-500 uppercase">
        <span>Neutral</span>
        <span>Smile</span>
      </div>

      {danger > 0 && !disabled && (
        <div className="mt-3">
          <div className="mb-1 flex justify-between text-[11px] font-semibold text-red-300">
            <span>Smile lock-in</span>
            <span>{Math.round(danger * 100)}%</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-red-500/10">
            <div className="h-full bg-red-500 transition-[width] duration-100" style={{ width: `${danger * 100}%` }} />
          </div>
        </div>
      )}
    </div>
  )
}
