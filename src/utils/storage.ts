import { computePoints, DIFFICULTIES } from './gameConfig'
import type { Difficulty, DurationSec, GameResult } from './gameConfig'

const KEYS = {
  stats: 'dl.stats.v1',
  board: 'dl.leaderboard.v1',
  name: 'dl.playerName',
  sound: 'dl.sound',
}

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* storage full or disabled - ignore */
  }
}

// ---------- Stats ----------
export interface Stats {
  gamesPlayed: number
  wins: number
  losses: number
  bestSurvivalMs: number
  totalPlayMs: number
}

const EMPTY_STATS: Stats = { gamesPlayed: 0, wins: 0, losses: 0, bestSurvivalMs: 0, totalPlayMs: 0 }

export const loadStats = (): Stats => ({ ...EMPTY_STATS, ...read<Partial<Stats>>(KEYS.stats, {}) })

export function recordGame(result: GameResult): { stats: Stats; isPersonalBest: boolean } {
  const prev = loadStats()
  const isPersonalBest = result.survivedMs > prev.bestSurvivalMs
  const stats: Stats = {
    gamesPlayed: prev.gamesPlayed + 1,
    wins: prev.wins + (result.outcome === 'win' ? 1 : 0),
    losses: prev.losses + (result.outcome === 'lose' ? 1 : 0),
    bestSurvivalMs: Math.max(prev.bestSurvivalMs, result.survivedMs),
    totalPlayMs: prev.totalPlayMs + result.survivedMs,
  }
  write(KEYS.stats, stats)
  return { stats, isPersonalBest }
}

export function resetStats() {
  write(KEYS.stats, EMPTY_STATS)
}

// ---------- Leaderboard ----------
export interface LeaderboardEntry {
  id: string
  name: string
  survivedMs: number
  duration: DurationSec
  difficulty: Difficulty
  won: boolean
  points: number
  date: number
  /** Imported from a friend's challenge link (vs. played on this device). */
  friend: boolean
}

const MAX_ENTRIES = 100

export const loadLeaderboard = (): LeaderboardEntry[] =>
  read<LeaderboardEntry[]>(KEYS.board, []).sort((a, b) => b.points - a.points || b.survivedMs - a.survivedMs)

function saveLeaderboard(entries: LeaderboardEntry[]) {
  write(KEYS.board, entries.sort((a, b) => b.points - a.points).slice(0, MAX_ENTRIES))
}

export function addLeaderboardEntry(name: string, result: GameResult): LeaderboardEntry {
  const entry: LeaderboardEntry = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    name: name.trim() || 'You',
    survivedMs: Math.round(result.survivedMs),
    duration: result.settings.duration,
    difficulty: result.settings.difficulty,
    won: result.outcome === 'win',
    points: result.score,
    date: result.timestamp,
    friend: false,
  }
  saveLeaderboard([...loadLeaderboard(), entry])
  return entry
}

export function clearLeaderboard() {
  write(KEYS.board, [])
}

// ---------- Friend challenges (shareable links, no server needed) ----------
export interface Challenge {
  name: string
  survivedMs: number
  duration: DurationSec
  difficulty: Difficulty
  won: boolean
}

const toB64Url = (s: string) => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
const fromB64Url = (s: string) => decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/'))))

export function buildChallengeUrl(c: Challenge): string {
  const payload = toB64Url(JSON.stringify({ n: c.name.slice(0, 24), t: Math.round(c.survivedMs), d: c.difficulty, u: c.duration, w: c.won ? 1 : 0 }))
  const url = new URL(window.location.href)
  url.search = ''
  url.hash = ''
  url.searchParams.set('challenge', payload)
  return url.toString()
}

export function parseChallenge(param: string | null): Challenge | null {
  if (!param) return null
  try {
    const o = JSON.parse(fromB64Url(param)) as { n?: unknown; t?: unknown; d?: unknown; u?: unknown; w?: unknown }
    const difficulty = o.d as Difficulty
    const duration = Number(o.u) as DurationSec
    const survivedMs = Number(o.t)
    if (!(difficulty in DIFFICULTIES) || ![30, 60, 120].includes(duration)) return null
    if (!Number.isFinite(survivedMs) || survivedMs < 0 || survivedMs > duration * 1000) return null
    const name = String(o.n ?? 'A friend').replace(/[<>]/g, '').slice(0, 24) || 'A friend'
    return { name, survivedMs, duration, difficulty, won: o.w === 1 }
  } catch {
    return null
  }
}

/** Adds a friend's challenge score to the local leaderboard (deduplicated). */
export function importChallenge(c: Challenge) {
  const board = loadLeaderboard()
  const exists = board.some(
    (e) => e.friend && e.name === c.name && e.survivedMs === c.survivedMs && e.difficulty === c.difficulty && e.duration === c.duration,
  )
  if (exists) return
  board.push({
    id: `f-${Date.now()}`,
    name: c.name,
    survivedMs: c.survivedMs,
    duration: c.duration,
    difficulty: c.difficulty,
    won: c.won,
    points: computePoints(c.survivedMs, c.difficulty, c.won),
    date: Date.now(),
    friend: true,
  })
  saveLeaderboard(board)
}

// ---------- Preferences ----------
export const loadPlayerName = () => read<string>(KEYS.name, '')
export const savePlayerName = (n: string) => write(KEYS.name, n.slice(0, 24))
export const loadSoundOn = () => read<boolean>(KEYS.sound, true)
export const saveSoundOn = (on: boolean) => write(KEYS.sound, on)
