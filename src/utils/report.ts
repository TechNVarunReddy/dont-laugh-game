import type { ContentItem } from '../data/content'
import type { DifficultyConfig, GameResult } from './gameConfig'

export interface PokerFaceAnalysis {
  /** Share of sampled time spent in the green (neutral) zone, 0..1 */
  calmShare: number
  grade: 'S' | 'A' | 'B' | 'C' | 'D'
  gradeLabel: string
  peak: number
  /** The joke/meme that pushed the score highest, and how high. */
  closestCall: { item: ContentItem; peak: number } | null
  /** Peak score reached while each item was on screen. */
  perItem: Array<{ item: ContentItem; peak: number; t: number }>
}

export function analyse(result: GameResult, cfg: DifficultyConfig): PokerFaceAnalysis {
  const { timeline, markers } = result
  const calm = timeline.filter((p) => p.s < cfg.warnThreshold).length
  const calmShare = timeline.length ? calm / timeline.length : 1
  const peak = timeline.reduce((m, p) => Math.max(m, p.s), 0)

  const perItem = markers.map((m, i) => {
    const end = markers[i + 1]?.t ?? Infinity
    const inWindow = timeline.filter((p) => p.t >= m.t && p.t < end)
    return { item: m.item, t: m.t, peak: inWindow.reduce((mx, p) => Math.max(mx, p.s), 0) }
  })
  const best = perItem.reduce<(typeof perItem)[number] | null>((b, x) => (!b || x.peak > b.peak ? x : b), null)

  const lost = result.outcome === 'lose'
  let grade: PokerFaceAnalysis['grade']
  if (!lost && calmShare > 0.97 && peak < cfg.warnThreshold) grade = 'S'
  else if (!lost && calmShare > 0.85) grade = 'A'
  else if (calmShare > 0.7) grade = 'B'
  else if (calmShare > 0.45) grade = 'C'
  else grade = 'D'
  const labels = { S: 'Absolute stone face', A: 'Poker pro', B: 'Mostly composed', C: 'Leaky smirk', D: 'Open book' } as const

  return {
    calmShare,
    grade,
    gradeLabel: labels[grade],
    peak,
    closestCall: best && best.peak > 0.05 ? { item: best.item, peak: best.peak } : null,
    perItem,
  }
}

export function itemTitle(item: ContentItem): string {
  return item.kind === 'joke' ? item.setup : `${item.emoji} ${item.top}`
}
