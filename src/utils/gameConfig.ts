import type { ContentItem } from '../data/content'

export type Difficulty = 'easy' | 'normal' | 'extreme'
export type DurationSec = 30 | 60 | 120
export type ContentMode = 'jokes' | 'memes'

export interface GameSettings {
  difficulty: Difficulty
  duration: DurationSec
  mode: ContentMode
}

export interface DifficultyConfig {
  label: string
  tagline: string
  /** Smoothed smile score (0..1) at or above which the face counts as smiling. */
  smileThreshold: number
  /** Score at or above which we show the yellow "possible smile" warning. */
  warnThreshold: number
  /** How long (ms) the smile must be held continuously before you lose. */
  confirmMs: number
  /** How often a new joke / meme appears (ms). */
  contentIntervalMs: number
  /** Score multiplier for the leaderboard. */
  multiplier: number
}

export const DIFFICULTIES: Record<Difficulty, DifficultyConfig> = {
  easy: {
    label: 'Easy',
    tagline: 'Forgiving threshold, slow jokes',
    smileThreshold: 0.6,
    warnThreshold: 0.38,
    confirmMs: 1000,
    contentIntervalMs: 15_000,
    multiplier: 1,
  },
  normal: {
    label: 'Normal',
    tagline: 'Standard sensitivity',
    smileThreshold: 0.48,
    warnThreshold: 0.3,
    confirmMs: 650,
    contentIntervalMs: 12_000,
    multiplier: 1.5,
  },
  extreme: {
    label: 'Extreme',
    tagline: 'Hair-trigger, rapid fire',
    smileThreshold: 0.36,
    warnThreshold: 0.22,
    confirmMs: 350,
    contentIntervalMs: 8_000,
    multiplier: 2,
  },
}

export const DURATIONS: DurationSec[] = [30, 60, 120]

export const DEFAULT_SETTINGS: GameSettings = {
  difficulty: 'normal',
  duration: 120,
  mode: 'jokes',
}

/** Neutral-face calibration length (ms of face-visible time). */
export const CALIBRATION_MS = 2500
/** Pre-game countdown. */
export const COUNTDOWN_SECONDS = 3
/** Head must face the camera this squarely (|yaw|) for calibration samples. */
export const CALIBRATION_MAX_YAW = 0.35
/** Target face-detection rate. */
export const DETECTION_FPS = 30
/** First joke appears this long after the round starts. */
export const FIRST_CONTENT_DELAY_MS = 1500
/** Face must be missing this long before the game auto-pauses. */
export const FACE_LOST_GRACE_MS = 700
/** Multiple faces must be present this long before the game auto-pauses. */
export const MULTI_FACE_GRACE_MS = 900

export interface GameResult {
  outcome: 'win' | 'lose'
  survivedMs: number
  settings: GameSettings
  contentShown: number
  smileWarnings: number
  smileDetections: number
  peakScore: number
  culprit: ContentItem | null
  score: number
  timestamp: number
}

/** Leaderboard points: survival time weighted by difficulty, plus a bonus for surviving. */
export function computePoints(survivedMs: number, difficulty: Difficulty, won: boolean): number {
  const m = DIFFICULTIES[difficulty].multiplier
  return Math.round((survivedMs / 1000) * 10 * m + (won ? 300 * m : 0))
}

export function formatTime(ms: number): string {
  const s = Math.max(0, ms) / 1000
  if (s < 60) return `${s.toFixed(1)}s`
  const m = Math.floor(s / 60)
  const rest = s - m * 60
  return `${m}:${rest.toFixed(1).padStart(4, '0')}`
}
