import type { ContentItem } from '../data/content'

export type Difficulty = 'easy' | 'normal' | 'extreme'
export type DurationSec = 30 | 60 | 120
export type ContentMode = 'jokes' | 'memes'
/**
 * classic: survive the timer. endless: no timer, content speeds up until you crack.
 * daily: fixed settings + the same joke order for everyone today. versus: two players take turns.
 */
export type GameType = 'classic' | 'endless' | 'daily' | 'versus'

export interface GameSettings {
  difficulty: Difficulty
  duration: DurationSec
  mode: ContentMode
  gameType: GameType
}

export const GAME_TYPES: Record<GameType, { label: string; description: string }> = {
  classic: { label: 'Classic', description: 'Survive the timer without smiling.' },
  endless: { label: 'Endless', description: 'No timer. Jokes come faster and faster until you crack.' },
  daily: { label: 'Daily', description: "Today's fixed joke set - same for everyone. Normal, 60s." },
  versus: { label: 'Versus', description: 'Two players, one device. Take turns - longest poker face wins.' },
}

/** Daily challenge always uses these settings so scores are comparable. */
export const DAILY_SETTINGS = { difficulty: 'normal', duration: 60, mode: 'jokes' } as const

/** Endless mode: each new item arrives this much sooner, down to the floor. */
export const ENDLESS_SPEEDUP = 0.88
export const ENDLESS_MIN_INTERVAL_MS = 4000
/** Hard cap for an endless run (keeps scores sane). */
export const ENDLESS_MAX_MS = 30 * 60 * 1000

/** Settings actually used for a game (daily overrides the player's choices). */
export function effectiveSettings(s: GameSettings): GameSettings {
  return s.gameType === 'daily' ? { ...s, ...DAILY_SETTINGS } : s
}

/** Local calendar day, e.g. 2026-12-20 (used to seed the daily challenge). */
export function todayKey(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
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
  gameType: 'classic',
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

export interface TimelinePoint {
  /** ms since round start */
  t: number
  /** smoothed smile score 0..1 */
  s: number
}

export interface ContentMarker {
  t: number
  item: ContentItem
}

export interface GameResult {
  outcome: 'win' | 'lose'
  /** Player name for this round (versus mode has two). */
  player: string
  /** Smile score over the round, sampled ~4x per second. */
  timeline: TimelinePoint[]
  /** When each joke/meme appeared. */
  markers: ContentMarker[]
  /** Daily challenge day key, if this was a daily run. */
  day?: string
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
