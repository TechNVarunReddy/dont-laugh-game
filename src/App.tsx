import { lazy, Suspense, useCallback, useEffect, useState } from 'react'
import Background from './components/Background'
import Home from './pages/Home'
import Results from './pages/Results'
import type { GlobalStatus } from './pages/Results'
import { VersusHandoff, VersusResults } from './pages/Versus'
import { DEFAULT_SETTINGS, effectiveSettings } from './utils/gameConfig'
import type { GameResult, GameSettings } from './utils/gameConfig'
import {
  addLeaderboardEntry,
  clearLeaderboard,
  importChallenge,
  loadGlobalOptIn,
  loadLeaderboard,
  loadPlayerName,
  loadSoundOn,
  loadStats,
  loadVersusNames,
  parseChallenge,
  recordGame,
  saveGlobalOptIn,
  savePlayerName,
  saveSoundOn,
  saveVersusNames,
} from './utils/storage'
import type { Challenge, LeaderboardEntry, Stats } from './utils/storage'
import { loadGlobalConfig, submitGlobal } from './utils/globalLeaderboard'
import { sound } from './utils/sound'

// Pages that pull in MediaPipe (~400 KB) load only when needed.
const Game = lazy(() => import('./pages/Game'))
const Practice = lazy(() => import('./pages/Practice'))

type Page = 'home' | 'game' | 'practice' | 'results' | 'versus-handoff' | 'versus-results'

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

const Loading = () => <div className="grid min-h-screen place-items-center text-slate-400">Loading...</div>

export default function App() {
  const [page, setPage] = useState<Page>('home')
  const [settings, setSettings] = useState<GameSettings>(loadSettings)
  const [playerName, setPlayerName] = useState(loadPlayerName)
  const [versusNames, setVersusNames] = useState<[string, string]>(loadVersusNames)
  const [globalOptIn, setGlobalOptIn] = useState(loadGlobalOptIn)
  const [soundOn, setSoundOn] = useState(loadSoundOn)
  const [stats, setStats] = useState<Stats>(loadStats)
  const [friendChallenge, setFriendChallenge] = useState<Challenge | null>(INITIAL_CHALLENGE)
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>(loadLeaderboard)
  const [finished, setFinished] = useState<Finished | null>(null)
  const [globalStatus, setGlobalStatus] = useState<GlobalStatus>('off')
  const [gameKey, setGameKey] = useState(0)
  /** Versus: whose turn (0/1) and the results so far. */
  const [versusTurn, setVersusTurn] = useState<0 | 1>(0)
  const [versusResults, setVersusResults] = useState<GameResult[]>([])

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

  const launchGame = useCallback(() => {
    sound.unlock() // user gesture -> allowed to create AudioContext
    setGameKey((k) => k + 1)
    setPage('game')
  }, [])

  const startGame = useCallback(() => {
    if (settings.gameType === 'versus') {
      setVersusTurn(0)
      setVersusResults([])
    }
    launchGame()
  }, [launchGame, settings.gameType])

  const handleFinish = useCallback(
    (result: GameResult) => {
      const { stats: newStats, isPersonalBest } = recordGame(result)
      const entry = addLeaderboardEntry(result)
      setStats(newStats)
      setLeaderboard(loadLeaderboard())

      if (result.settings.gameType === 'versus') {
        const next = [...versusResults, result]
        setVersusResults(next)
        setPage(next.length >= 2 ? 'versus-results' : 'versus-handoff')
        return
      }

      setFinished({ result, isPersonalBest, entryId: entry.id })
      setPage('results')

      setGlobalStatus('off')
      void loadGlobalConfig().then((enabled) => {
        if (!enabled) return
        if (!globalOptIn) {
          setGlobalStatus('disabled')
          return
        }
        setGlobalStatus('sending')
        submitGlobal(result)
          .then(() => setGlobalStatus('sent'))
          .catch(() => setGlobalStatus('error'))
      })
    },
    [globalOptIn, versusResults],
  )

  const goHome = useCallback(() => {
    setLeaderboard(loadLeaderboard())
    setStats(loadStats())
    setVersusResults([])
    setPage('home')
  }, [])

  const playSettings = effectiveSettings(settings)
  const currentPlayer = settings.gameType === 'versus' ? versusNames[versusTurn] || `Player ${versusTurn + 1}` : playerName
  const banner = settings.gameType === 'versus' ? `Turn ${versusTurn + 1}/2 · ${currentPlayer}` : undefined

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
          versusNames={versusNames}
          onVersusNamesChange={(n) => {
            setVersusNames(n)
            saveVersusNames(n)
          }}
          globalOptIn={globalOptIn}
          onGlobalOptInChange={(on) => {
            setGlobalOptIn(on)
            saveGlobalOptIn(on)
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
          onPractice={() => setPage('practice')}
        />
      )}
      {page === 'practice' && (
        <Suspense fallback={<Loading />}>
          <Practice soundOn={soundOn} onToggleSound={toggleSound} onExit={goHome} onPlay={startGame} />
        </Suspense>
      )}
      {page === 'game' && (
        <Suspense fallback={<Loading />}>
          <Game
            key={gameKey}
            settings={playSettings}
            player={currentPlayer}
            banner={banner}
            soundOn={soundOn}
            onToggleSound={toggleSound}
            onExit={goHome}
            onFinish={handleFinish}
          />
        </Suspense>
      )}
      {page === 'results' && finished && (
        <Results
          result={finished.result}
          stats={stats}
          isPersonalBest={finished.isPersonalBest}
          leaderboard={leaderboard}
          entryId={finished.entryId}
          globalStatus={globalStatus}
          soundOn={soundOn}
          onToggleSound={toggleSound}
          onPlayAgain={startGame}
          onHome={goHome}
        />
      )}
      {page === 'versus-handoff' && versusResults[0] && (
        <VersusHandoff
          first={versusResults[0]}
          nextName={versusNames[1] || 'Player 2'}
          onNext={() => {
            setVersusTurn(1)
            launchGame()
          }}
          soundOn={soundOn}
          onToggleSound={toggleSound}
          onHome={goHome}
        />
      )}
      {page === 'versus-results' && versusResults.length >= 2 && (
        <VersusResults
          results={[versusResults[0], versusResults[1]]}
          onRematch={startGame}
          soundOn={soundOn}
          onToggleSound={toggleSound}
          onHome={goHome}
        />
      )}
    </>
  )
}
