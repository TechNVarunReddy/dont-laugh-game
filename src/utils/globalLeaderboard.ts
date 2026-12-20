/**
 * Optional GLOBAL leaderboard backed by a free Supabase project (Postgres + REST).
 *
 * It is switched on only when both env vars are set at build time:
 *   VITE_SUPABASE_URL=https://xxxx.supabase.co
 *   VITE_SUPABASE_ANON_KEY=eyJ...
 * See README "Global leaderboard" for the one-time SQL setup.
 *
 * Only the player name, score and round settings are sent. Never any video or images.
 */
import { DIFFICULTIES, ENDLESS_MAX_MS } from './gameConfig'
import type { Difficulty, DurationSec, GameResult, GameType } from './gameConfig'
import type { LeaderboardEntry } from './storage'

const URL_ = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.replace(/\/+$/, '')
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined
const TABLE = 'scores'

export const isGlobalEnabled = Boolean(URL_ && KEY)

interface Row {
  id: number
  name: string
  survived_ms: number
  duration: number
  difficulty: string
  game_type: string
  won: boolean
  points: number
  day: string | null
  created_at: string
}

function headers(extra: Record<string, string> = {}): HeadersInit {
  const h: Record<string, string> = { apikey: KEY!, 'Content-Type': 'application/json', ...extra }
  // Legacy "anon" keys are JWTs and also go in Authorization. New "sb_publishable_..." keys only use apikey.
  if (KEY!.startsWith('eyJ')) h.Authorization = `Bearer ${KEY}`
  return h
}

const isDifficulty = (d: string): d is Difficulty => d in DIFFICULTIES
const isGameType = (g: string): g is GameType => ['classic', 'endless', 'daily', 'versus'].includes(g)

function toEntry(r: Row): LeaderboardEntry | null {
  if (!isDifficulty(r.difficulty) || !isGameType(r.game_type)) return null
  return {
    id: `g-${r.id}`,
    name: String(r.name).slice(0, 24),
    survivedMs: Number(r.survived_ms),
    duration: Number(r.duration) as DurationSec,
    difficulty: r.difficulty,
    gameType: r.game_type,
    won: Boolean(r.won),
    points: Number(r.points),
    date: Date.parse(r.created_at) || Date.now(),
    day: r.day ?? undefined,
    friend: false,
  }
}

export interface GlobalQuery {
  gameType?: GameType
  duration?: DurationSec
  day?: string
  limit?: number
}

export async function fetchGlobal(q: GlobalQuery = {}): Promise<LeaderboardEntry[]> {
  if (!isGlobalEnabled) return []
  const params = new URLSearchParams({ select: '*', order: 'points.desc,survived_ms.desc', limit: String(q.limit ?? 50) })
  if (q.gameType) params.set('game_type', `eq.${q.gameType}`)
  if (q.duration) params.set('duration', `eq.${q.duration}`)
  if (q.day) params.set('day', `eq.${q.day}`)
  const res = await fetch(`${URL_}/rest/v1/${TABLE}?${params}`, { headers: headers() })
  if (!res.ok) throw new Error(`Global leaderboard: HTTP ${res.status}`)
  const rows = (await res.json()) as Row[]
  return rows.map(toEntry).filter((e): e is LeaderboardEntry => e !== null)
}

export async function submitGlobal(result: GameResult): Promise<void> {
  if (!isGlobalEnabled) return
  const { settings } = result
  const survived = Math.round(Math.min(result.survivedMs, settings.gameType === 'endless' ? ENDLESS_MAX_MS : settings.duration * 1000))
  const res = await fetch(`${URL_}/rest/v1/${TABLE}`, {
    method: 'POST',
    headers: headers({ Prefer: 'return=minimal' }),
    body: JSON.stringify({
      name: (result.player.trim() || 'Anonymous').slice(0, 24),
      survived_ms: survived,
      duration: settings.duration,
      difficulty: settings.difficulty,
      game_type: settings.gameType,
      won: result.outcome === 'win',
      points: result.score,
      day: result.day ?? null,
    }),
  })
  if (!res.ok) throw new Error(`Global leaderboard: HTTP ${res.status}`)
}
