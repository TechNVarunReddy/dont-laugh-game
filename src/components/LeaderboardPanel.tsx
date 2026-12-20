import { useCallback, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { Globe, LoaderCircle, RotateCw, Smartphone } from 'lucide-react'
import Leaderboard from './Leaderboard'
import type { LeaderboardEntry } from '../utils/storage'
import { fetchGlobal, useGlobalEnabled } from '../utils/globalLeaderboard'

interface Props {
  local: LeaderboardEntry[]
  highlightId?: string
  limit?: number
  onClearLocal?: () => void
}

/** "This device" vs "Global" leaderboard tabs. Global only appears when configured. */
export default function LeaderboardPanel({ local, highlightId, limit = 10, onClearLocal }: Props) {
  const isGlobalEnabled = useGlobalEnabled()
  const [tab, setTab] = useState<'device' | 'global'>('device')
  const [global, setGlobal] = useState<LeaderboardEntry[] | null>(null)
  const [state, setState] = useState<'idle' | 'loading' | 'error'>('idle')

  const load = useCallback(async () => {
    setState('loading')
    try {
      setGlobal(await fetchGlobal({ limit: 200 }))
      setState('idle')
    } catch {
      setState('error')
    }
  }, [])

  useEffect(() => {
    if (tab === 'global' && isGlobalEnabled && global === null && state === 'idle') void load()
  }, [tab, isGlobalEnabled, global, state, load])

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <div className="flex gap-1 rounded-xl bg-white/5 p-1">
          <TabBtn active={tab === 'device'} onClick={() => setTab('device')}>
            <Smartphone size={13} /> This device
          </TabBtn>
          <TabBtn active={tab === 'global'} onClick={() => setTab('global')}>
            <Globe size={13} /> Global
          </TabBtn>
        </div>
        {tab === 'global' && isGlobalEnabled && (
          <button className="flex items-center gap-1 text-xs text-slate-400 hover:text-white" onClick={() => void load()}>
            <RotateCw size={12} className={state === 'loading' ? 'animate-spin' : ''} /> Refresh
          </button>
        )}
      </div>

      {tab === 'device' ? (
        <Leaderboard entries={local} highlightId={highlightId} limit={limit} onClear={onClearLocal} />
      ) : isGlobalEnabled === null ? (
        <div className="glass grid place-items-center p-10 text-slate-400">
          <LoaderCircle className="animate-spin" />
        </div>
      ) : !isGlobalEnabled ? (
        <div className="glass p-6 text-sm text-slate-400">
          <p className="font-display text-base font-semibold text-white">Global leaderboard isn't connected yet</p>
          <p className="mt-2">
            The worldwide leaderboard needs a small free database. Whoever runs this site fills in config.json with a Supabase URL and
            publishable key (see the README, "Global leaderboard") and it lights up here. Until then, use "Challenge a friend" links to
            compare scores.
          </p>
        </div>
      ) : state === 'loading' && !global ? (
        <div className="glass grid place-items-center p-10 text-slate-400">
          <LoaderCircle className="animate-spin" />
        </div>
      ) : state === 'error' ? (
        <div className="glass p-6 text-sm text-amber-200">
          Couldn't load the global leaderboard. Check your connection and{' '}
          <button className="underline" onClick={() => void load()}>
            try again
          </button>
          .
        </div>
      ) : (
        <Leaderboard entries={global ?? []} limit={limit} emptyText="No global scores yet - be the first!" />
      )}
    </div>
  )
}

function TabBtn({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
        active ? 'bg-gradient-to-r from-purple-600 to-blue-600 text-white' : 'text-slate-400 hover:text-white'
      }`}
    >
      {children}
    </button>
  )
}
