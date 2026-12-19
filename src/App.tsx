import { lazy, Suspense, useCallback, useEffect, useState } from 'react'
import Background from './components/Background'
import Home from './pages/Home'
import Results from './pages/Results'
import { DEFAULT_SETTINGS } from './utils/gameConfig'
import type { GameResult, GameSettings } from './utils/gameConfig'
import {
  addLeaderboardEntry,
  clearLeaderboard,
  importChallenge,
  loadLeaderboard,
  loadPlayerName,
  loadSoundOn,
  loadStats,
  parseChallenge,
  recordGame,
  savePlayerName,
  saveSoundOn,
} from './utils/storage'
import type { Challenge, LeaderboardEntry, Stats } from './utils/storage'
import { sound } from './utils/sound'

// The game page pulls in MediaPipe (~400 KB), so load it only when needed.
const Game = lazy(() => import('./pages/Game'))

type Page = 'home' | 'game' | 'results'

interface Finished {
  result: GameResult
  isPersonalBest: boolean
  entryId: string
}

const SETTINGS_KEY = 'dl.settings'

function loadSettings(): GameSettings {
  try {
    return { ...DEFAULT_SETTINGS, ...JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? '{}') }
  } catch {
    return DEFAULT_SETTINGS
  }
}

/** Reads a ?challenge= link once on load and imports it into the leaderboard. */
function readChallengeFromUrl(): Challenge | null {
  const params = new URLSearchParams(window.location.search)
  const c = parseChallenge(params.get('challenge'))
  if (params.has('challenge')) {
    params.delete('challenge')
    const qs = params.toString()
    window.history.replaceState(null, '', `${window.location.pathname}${qs ? `?${qs}` : ''}${window.location.hash}`)
  }
  if (c) importChallenge(c)
  return c
}

// Evaluated once per page load (not inside render, which StrictMode may repeat).
const INITIAL_CHALLENGE = readChallengeFromUrl()

export default function App() {
  const [page, setPage] = useState<Page>('home')
  const [settings, setSettings] = useState<GameSettings>(loadSettings)
  const [playerName, setPlayerName] = useState(loadPlayerName)
  const [soundOn, setSoundOn] = useState(loadSoundOn)
  const [stats, setStats] = useState<Stats>(loadStats)
  const [friendChallenge, setFriendChallenge] = useState<Challenge | null>(INITIAL_CHALLENGE)
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>(loadLeaderboard)
  const [finished, setFinished] = useState<Finished | null>(null)
  const [gameKey, setGameKey] = useState(0)

  useEffect(() => {
    sound.enabled = soundOn
    saveSoundOn(soundOn)
  }, [soundOn])

  useEffect(() => {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
  }, [settings])

  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [page])

  const toggleSound = useCallback(() => {
    setSoundOn((on) => {
      if (!on) {
        sound.enabled = true
        sound.click()
      }
      return !on
    })
  }, [])

  const startGame = useCallback(() => {
    sound.unlock() // user gesture -> allowed to create AudioContext
    setGameKey((k) => k + 1)
    setPage('game')
  }, [])

  const handleFinish = useCallback(
    (result: GameResult) => {
      const { stats: newStats, isPersonalBest } = recordGame(result)
      const entry = addLeaderboardEntry(playerName, result)
      setStats(newStats)
      setLeaderboard(loadLeaderboard())
      setFinished({ result, isPersonalBest, entryId: entry.id })
      setPage('results')
    },
    [playerName],
  )

  const goHome = useCallback(() => {
    setLeaderboard(loadLeaderboard())
    setStats(loadStats())
    setPage('home')
  }, [])

  return (
    <>
      <Background />
      {page === 'home' && (
        <Home
          settings={settings}
          onSettingsChange={setSettings}
          playerName={playerName}
          onPlayerNameChange={(n) => {
            setPlayerName(n)
            savePlayerName(n)
          }}
          stats={stats}
          leaderboard={leaderboard}
          onClearLeaderboard={() => {
            clearLeaderboard()
            setLeaderboard([])
          }}
          friendChallenge={friendChallenge}
          onDismissChallenge={() => setFriendChallenge(null)}
          soundOn={soundOn}
          onToggleSound={toggleSound}
          onStart={startGame}
        />
      )}
      {page === 'game' && (
        <Suspense fallback={<div className="grid min-h-screen place-items-center text-slate-400">Loading game...</div>}>
          <Game key={gameKey} settings={settings} soundOn={soundOn} onToggleSound={toggleSound} onExit={goHome} onFinish={handleFinish} />
        </Suspense>
      )}
      {page === 'results' && finished && (
        <Results
          result={finished.result}
          stats={stats}
          isPersonalBest={finished.isPersonalBest}
          leaderboard={leaderboard}
          entryId={finished.entryId}
          playerName={playerName}
          soundOn={soundOn}
          onToggleSound={toggleSound}
          onPlayAgain={startGame}
          onHome={goHome}
        />
      )}
    </>
  )
}
