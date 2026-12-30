import { useMemo, useState } from 'react'
import { Crown, Medal, Trash2, Users } from 'lucide-react'
import { DIFFICULTIES, formatTime, GAME_TYPES, todayKey } from '../utils/gameConfig'
import type { LeaderboardEntry } from '../utils/storage'

interface Props {
  entries: LeaderboardEntry[]
  highlightId?: string
  limit?: number
  onClear?: () => void
  emptyText?: string
}

type FilterKey = 'all' | '30' | '60' | '120' | 'endless' | 'daily'

const FILTERS: Array<{ key: FilterKey; label: string; test: (e: LeaderboardEntry) => boolean }> = [
  { key: 'all', label: 'All', test: () => true },
  { key: '30', label: '30s', test: (e) => isTimed(e) && e.duration === 30 },
  { key: '60', label: '60s', test: (e) => isTimed(e) && e.duration === 60 },
  { key: '120', label: '120s', test: (e) => isTimed(e) && e.duration === 120 },
  { key: 'endless', label: 'Endless', test: (e) => e.gameType === 'endless' },
  { key: 'daily', label: 'Daily (today)', test: (e) => e.gameType === 'daily' && e.day === todayKey() },
]

function isTimed(e: LeaderboardEntry) {
  return e.gameType !== 'endless' && e.gameType !== 'daily'
}

export default function Leaderboard({ entries, highlightId, limit = 10, onClear, emptyText }: Props) {
  const [filter, setFilter] = useState<FilterKey>('all')
  const rows = useMemo(() => entries.filter(FILTERS.find((f) => f.key === filter)!.test).slice(0, limit), [entries, filter, limit])

  return (
    <div className="glass overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/5 px-5 py-4">
        <div className="flex flex-wrap gap-1 rounded-xl bg-white/5 p-1">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                filter === f.key ? 'bg-gradient-to-r from-purple-600 to-blue-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
        {onClear && entries.length > 0 && (
          <button
            onClick={() => {
              if (confirm('Clear the whole leaderboard on this device?')) onClear()
            }}
            className="flex items-center gap-1.5 text-xs text-slate-500 transition hover:text-red-300"
          >
            <Trash2 size={13} /> Clear
          </button>
        )}
      </div>
      {rows.length === 0 ? (
        <div className="px-5 py-10 text-center text-sm text-slate-400">
          <Users className="mx-auto mb-2 text-slate-500" />
          {emptyText ?? "No scores yet. Play a round or open a friend's challenge link to fill this up."}
        </div>
      ) : (
        <ol className="divide-y divide-white/5">
          {rows.map((e, i) => (
            <li
              key={e.id}
              className={`grid grid-cols-[2rem_1fr_auto] items-center gap-3 px-5 py-3 sm:grid-cols-[2.5rem_1fr_6rem_6rem_5rem] ${
                e.id === highlightId ? 'bg-purple-500/15' : ''
              }`}
            >
              <span className="font-display text-sm font-bold text-slate-400">
                {i === 0 ? <Crown size={18} className="text-yellow-300" /> : i < 3 ? <Medal size={18} className={i === 1 ? 'text-slate-300' : 'text-amber-600'} /> : `#${i + 1}`}
              </span>
              <div className="min-w-0">
                <p className="truncate font-medium text-white">
                  {e.name}
                  {e.friend && <span className="ml-2 rounded-md bg-sky-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-sky-300 uppercase">friend</span>}
                  {e.id === highlightId && <span className="ml-2 rounded-md bg-purple-500/25 px-1.5 py-0.5 text-[10px] font-semibold text-purple-200 uppercase">new</span>}
                </p>
                <p className="text-xs text-slate-500">
                  {GAME_TYPES[e.gameType ?? 'classic'].label} · {DIFFICULTIES[e.difficulty].label} · {e.gameType === 'endless' ? '∞' : `${e.duration}s`} ·{' '}
                  {e.gameType === 'endless' ? 'Cracked 😂' : e.won ? 'Survived 🏆' : 'Laughed 😂'}
                </p>
              </div>
              <span className="hidden text-right text-sm text-slate-300 tabular-nums sm:block">{formatTime(e.survivedMs)}</span>
              <span className="hidden text-right text-xs text-slate-500 sm:block">{new Date(e.date).toLocaleDateString()}</span>
              <span className="text-right font-display font-bold text-purple-200 tabular-nums">{e.points.toLocaleString()}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}
