import { useMemo } from 'react'
import { Activity } from 'lucide-react'
import type { DifficultyConfig, GameResult } from '../utils/gameConfig'
import { analyse, itemTitle } from '../utils/report'

const W = 600
const H = 160

/** Smile-score-over-time chart with joke markers and a closest-call callout. */
export default function PokerFaceReport({ result, cfg }: { result: GameResult; cfg: DifficultyConfig }) {
  const a = useMemo(() => analyse(result, cfg), [result, cfg])
  const span = Math.max(1000, result.survivedMs)
  const x = (t: number) => (t / span) * W
  const y = (s: number) => H - s * H

  const pts = result.timeline
  const line = pts.map((p, i) => `${i ? 'L' : 'M'}${x(p.t).toFixed(1)},${y(p.s).toFixed(1)}`).join(' ')
  const area = pts.length ? `${line} L${x(pts[pts.length - 1].t).toFixed(1)},${H} L${x(pts[0].t).toFixed(1)},${H} Z` : ''

  const gradeColor = { S: 'from-yellow-300 to-amber-500', A: 'from-emerald-300 to-teal-500', B: 'from-sky-300 to-blue-500', C: 'from-orange-300 to-orange-600', D: 'from-red-400 to-pink-600' }[a.grade]

  return (
    <div className="glass p-5 text-left sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="label flex items-center gap-1.5">
            <Activity size={13} /> Poker Face Report
          </p>
          <p className="mt-1 text-sm text-slate-400">Your smile level across the whole round. Dashed lines mark when each {result.settings.mode === 'memes' ? 'meme' : 'joke'} appeared.</p>
        </div>
        <div className="flex items-center gap-3">
          <span className={`grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br ${gradeColor} font-display text-3xl font-bold text-ink`}>{a.grade}</span>
          <div>
            <p className="font-display font-semibold text-white">{a.gradeLabel}</p>
            <p className="text-xs text-slate-400">
              {Math.round(a.calmShare * 100)}% of the time fully calm · peak {Math.round(a.peak * 100)}%
            </p>
          </div>
        </div>
      </div>

      {pts.length < 2 ? (
        <p className="mt-5 text-sm text-slate-500">Not enough data recorded for a chart this round.</p>
      ) : (
        <div className="relative mt-5">
          <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="h-40 w-full overflow-visible rounded-xl bg-white/[0.02]">
            <defs>
              <linearGradient id="pfArea" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#f87171" stopOpacity="0.55" />
                <stop offset={`${(1 - cfg.smileThreshold) * 100}%`} stopColor="#facc15" stopOpacity="0.4" />
                <stop offset={`${(1 - cfg.warnThreshold) * 100}%`} stopColor="#22c55e" stopOpacity="0.3" />
                <stop offset="100%" stopColor="#22c55e" stopOpacity="0.05" />
              </linearGradient>
            </defs>
            <rect x="0" y="0" width={W} height={y(cfg.smileThreshold)} fill="rgba(239,68,68,0.06)" />
            <line x1="0" x2={W} y1={y(cfg.smileThreshold)} y2={y(cfg.smileThreshold)} stroke="#f87171" strokeWidth="1" strokeDasharray="4 4" vectorEffect="non-scaling-stroke" />
            <line x1="0" x2={W} y1={y(cfg.warnThreshold)} y2={y(cfg.warnThreshold)} stroke="#facc15" strokeOpacity="0.6" strokeWidth="1" strokeDasharray="2 5" vectorEffect="non-scaling-stroke" />
            {result.markers.map((m) => (
              <line key={m.item.id} x1={x(m.t)} x2={x(m.t)} y1="0" y2={H} stroke="rgba(168,85,247,0.55)" strokeWidth="1" strokeDasharray="3 3" vectorEffect="non-scaling-stroke" />
            ))}
            <path d={area} fill="url(#pfArea)" />
            <path d={line} fill="none" stroke="#c4b5fd" strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
          </svg>
          <span className="absolute top-0 right-1 -translate-y-1/2 rounded bg-ink px-1 text-[10px] font-semibold text-red-300" style={{ top: `${(1 - cfg.smileThreshold) * 100}%` }}>
            lose line
          </span>
          <div className="mt-1 flex justify-between text-[10px] text-slate-500">
            <span>0s</span>
            <span>{(span / 1000).toFixed(1)}s</span>
          </div>
        </div>
      )}

      {a.closestCall && (
        <div className="mt-4 rounded-2xl border border-white/5 bg-white/[0.03] p-4">
          <p className="text-xs font-semibold text-slate-400">
            {result.outcome === 'lose' ? 'Hardest hitter' : 'Closest call'} - pushed you to{' '}
            <span className={a.closestCall.peak >= cfg.smileThreshold ? 'text-red-300' : a.closestCall.peak >= cfg.warnThreshold ? 'text-yellow-200' : 'text-emerald-300'}>
              {Math.round(a.closestCall.peak * 100)}%
            </span>
          </p>
          <p className="mt-1 font-display text-white">{itemTitle(a.closestCall.item)}</p>
        </div>
      )}
    </div>
  )
}
