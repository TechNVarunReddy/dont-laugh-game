/**
 * Optional GLOBAL leaderboard backed by a free Supabase project (Postgres + REST).
 *
 * Configure it EITHER at build time with env vars (VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY)
 * OR, with no rebuild, by editing `config.json` next to index.html in the deployed site:
 *   { "supabaseUrl": "https://xxxx.supabase.co", "supabaseKey": "sb_publishable_..." }
 * See README "Global leaderboard" for the one-time SQL setup.
 *
 * Only the player name, score and round settings are sent. Never any video or images.
 */
import { useEffect, useState } from 'react'
import { DIFFICULTIES, ENDLESS_MAX_MS } from './gameConfig'
import type { Difficulty, DurationSec, GameResult, GameType } from './gameConfig'
import type { LeaderboardEntry } from './storage'

const TABLE = 'scores'

interface GlobalConfig {
  url: string
  key: string
}

let config: GlobalConfig | null = null
let loading: Promise<boolean> | null = null

/** Rejects secret keys: those must never be shipped to browsers. */
function isSecretKey(key: string): boolean {
  if (key.startsWith('sb_secret_')) return true
  if (key.startsWith('eyJ')) {
    try {
      const payload = JSON.parse(atob(key.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')))
      return payload?.role === 'service_role'
    } catch {
      return false
    }
  }
  return false
}

function validate(rawUrl: unknown, rawKey: unknown): GlobalConfig | null {
  const key = typeof rawKey === 'string' ? rawKey.trim() : ''
  let url = typeof rawUrl === 'string' ? rawUrl.trim() : ''
  if (!url || !key) return null
  // Accept "https://x.supabase.co/", ".../rest/v1" etc.
  url = url.replace(/\/+$/, '').replace(/\/rest\/v1$/, '')
  if (!/^https:\/\/[^/]+$/.test(url)) {
    console.warn('[global leaderboard] supabaseUrl must look like https://xxxx.supabase.co')
    return null
  }
  if (isSecretKey(key)) {
    console.error('[global leaderboard] This is a SECRET (service_role) key. Never put it in a website! Use the publishable/anon key. Global leaderboard disabled.')
    return null
  }
  return { url, key }
}

/** Resolves the config once (env vars first, then config.json). Returns whether global is on. */
export function loadGlobalConfig(): Promise<boolean> {
  if (!loading) {
    loading = (async () => {
      config = validate(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_ANON_KEY)
      if (!config) {
        try {
          const res = await fetch(`${import.meta.env.BASE_URL}config.json`, { cache: 'no-store' })
          if (res.ok) {
            const json = (await res.json()) as { supabaseUrl?: unknown; supabaseKey?: unknown }
            config = validate(json.supabaseUrl, json.supabaseKey)
          }
        } catch {
          /* no config.json: stay local-only */
        }
      }
      return config !== null
    })()
  }
  return loading
}

/** React hook: null while loading, then true/false. */
export function useGlobalEnabled(): boolean | null {
  const [on, setOn] = useState<boolean | null>(config ? true : null)
  useEffect(() => {
    let alive = true
    void loadGlobalConfig().then((v) => alive && setOn(v))
    return () => {
      alive = false
    }
  }, [])
  return on
}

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

function headers(cfg: GlobalConfig, extra: Record<string, string> = {}): HeadersInit {
  const h: Record<string, string> = { apikey: cfg.key, 'Content-Type': 'application/json', ...extra }
  // Legacy "anon" keys are JWTs and also go in Authorization. New "sb_publishable_..." keys only use apikey.
  if (cfg.key.startsWith('eyJ')) h.Authorization = `Bearer ${cfg.key}`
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
  if (!(await loadGlobalConfig()) || !config) return []
  const cfg = config
  const params = new URLSearchParams({ select: '*', order: 'points.desc,survived_ms.desc', limit: String(q.limit ?? 50) })
  if (q.gameType) params.set('game_type', `eq.${q.gameType}`)
  if (q.duration) params.set('duration', `eq.${q.duration}`)
  if (q.day) params.set('day', `eq.${q.day}`)
  const res = await fetch(`${cfg.url}/rest/v1/${TABLE}?${params}`, { headers: headers(cfg) })
  if (!res.ok) throw new Error(`Global leaderboard: HTTP ${res.status}`)
  const rows = (await res.json()) as Row[]
  return rows.map(toEntry).filter((e): e is LeaderboardEntry => e !== null)
}

export async function submitGlobal(result: GameResult): Promise<void> {
  if (!(await loadGlobalConfig()) || !config) return
  const cfg = config
  const { settings } = result
  const survived = Math.round(Math.min(result.survivedMs, settings.gameType === 'endless' ? ENDLESS_MAX_MS : settings.duration * 1000))
  const res = await fetch(`${cfg.url}/rest/v1/${TABLE}`, {
    method: 'POST',
    headers: headers(cfg, { Prefer: 'return=minimal' }),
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
