import { motion } from 'framer-motion'
import { Clock, Gauge, House, Laugh, MessageSquareText, RotateCcw, Sparkles, TriangleAlert, Trophy, Zap } from 'lucide-react'
import type { ReactNode } from 'react'
import Navbar from '../components/Navbar'
import SoundToggle from '../components/SoundToggle'
import ResultEffects from '../components/ResultScreen'
import Leaderboard from '../components/Leaderboard'
import ShareChallenge from '../components/ShareChallenge'
import { DIFFICULTIES, formatTime } from '../utils/gameConfig'
import type { GameResult } from '../utils/gameConfig'
import type { LeaderboardEntry, Stats } from '../utils/storage'

interface Props {
  result: GameResult
  stats: Stats
  isPersonalBest: boolean
  leaderboard: LeaderboardEntry[]
  entryId: string
  playerName: string
  soundOn: boolean
  onToggleSound: () => void
  onPlayAgain: () => void
  onHome: () => void
}

export default function Results({ result, stats, isPersonalBest, leaderboard, entryId, playerName, soundOn, onToggleSound, onPlayAgain, onHome }: Props) {
  const won = result.outcome === 'win'
  const { settings } = result
  const rank = leaderboard.findIndex((e) => e.id === entryId) + 1
  const contentWord = settings.mode === 'memes' ? 'Memes' : 'Jokes'

  return (
    <div className="relative min-h-screen">
      <ResultEffects outcome={result.outcome} />
      <Navbar onLogoClick={onHome} right={<SoundToggle on={soundOn} onToggle={onToggleSound} />} />
      <main className="relative z-10 mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14">
        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 30 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 200, damping: 20 }}
          className="glass glow-border p-6 text-center sm:p-10"
        >
          <motion.div
            initial={{ scale: 0, rotate: -30 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ delay: 0.15, type: 'spring', stiffness: 260, damping: 12 }}
            className={`mx-auto mb-5 grid h-20 w-20 place-items-center rounded-3xl ${won ? 'bg-gradient-to-br from-yellow-400 to-amber-600' : 'bg-gradient-to-br from-red-500 to-pink-600'} shadow-2xl`}
          >
            {won ? <Trophy className="h-10 w-10 text-white" /> : <Laugh className="h-10 w-10 text-white" />}
          </motion.div>
          <h1 className="font-display text-4xl font-bold text-white sm:text-6xl">{won ? 'YOU SURVIVED! 🏆' : 'YOU LAUGHED! 😂'}</h1>
          <p className="mt-3 text-lg text-slate-300">{won ? 'Congratulations! You controlled your facial expressions.' : 'Your face betrayed you!'}</p>
          {isPersonalBest && (
            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
              className="mx-auto mt-4 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-purple-600/40 to-blue-600/40 px-4 py-1.5 text-sm font-semibold text-white"
            >
              <Sparkles size={15} /> New personal best!
            </motion.p>
          )}

          <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Stat icon={<Clock size={15} />} label={won ? 'Total survival time' : 'Time survived'} value={formatTime(result.survivedMs)} />
            <Stat icon={<MessageSquareText size={15} />} label={`${contentWord} displayed`} value={result.contentShown} />
            <Stat
              icon={won ? <TriangleAlert size={15} /> : <Laugh size={15} />}
              label={won ? 'Smile warnings' : 'Smile detections'}
              value={won ? result.smileWarnings : result.smileDetections}
            />
            <Stat icon={<Gauge size={15} />} label="Difficulty" value={`${DIFFICULTIES[settings.difficulty].label} · ${settings.duration}s`} />
          </div>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <Stat icon={<Zap size={15} />} label="Score" value={result.score.toLocaleString()} />
            <Stat icon={<Trophy size={15} />} label="Leaderboard rank" value={rank > 0 ? `#${rank} of ${leaderboard.length}` : '-'} />
          </div>

          {!won && (
            <div className="mx-auto mt-8 max-w-xl rounded-2xl border border-red-400/20 bg-red-500/10 p-5 text-left">
              <p className="label text-red-300">The {settings.mode === 'memes' ? 'meme' : 'joke'} that got you</p>
              {result.culprit ? (
                result.culprit.kind === 'joke' ? (
                  <p className="mt-2 font-display text-lg text-white">
                    {result.culprit.setup} <span className="text-gradient font-bold">{result.culprit.punchline}</span>
                  </p>
                ) : (
                  <p className="mt-2 font-display text-lg text-white">
                    {result.culprit.emoji} {result.culprit.top} / {result.culprit.bottom}
                  </p>
                )
              ) : (
                <p className="mt-2 text-white">Nothing! You cracked before the first {settings.mode === 'memes' ? 'meme' : 'joke'} even appeared. 😅</p>
              )}
            </div>
          )}

          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <button className="btn-primary text-lg" onClick={onPlayAgain} autoFocus>
              <RotateCcw size={18} /> {won ? 'Play Again' : 'Try Again'}
            </button>
            <ShareChallenge
              challenge={{ name: playerName || 'A friend', survivedMs: result.survivedMs, duration: settings.duration, difficulty: settings.difficulty, won }}
            />
            <button className="btn-ghost" onClick={onHome}>
              <House size={16} /> Back to Home
            </button>
          </div>
        </motion.div>

        <div className="mt-8 grid gap-4 sm:grid-cols-4">
          <MiniStat label="Games played" value={stats.gamesPlayed} />
          <MiniStat label="Wins" value={stats.wins} />
          <MiniStat label="Losses" value={stats.losses} />
          <MiniStat label="Personal best" value={formatTime(stats.bestSurvivalMs)} />
        </div>

        <h2 className="mt-10 mb-4 font-display text-2xl font-bold text-white">Leaderboard</h2>
        <Leaderboard entries={leaderboard} highlightId={entryId} limit={10} />
      </main>
    </div>
  )
}

function Stat({ icon, label, value }: { icon: ReactNode; label: string; value: ReactNode }) {
  return (
    <div className="rounded-2xl border border-white/5 bg-white/[0.04] p-4 text-left">
      <p className="flex items-center gap-1.5 text-xs text-slate-400">
        {icon} {label}
      </p>
      <p className="mt-1 font-display text-xl font-bold text-white tabular-nums sm:text-2xl">{value}</p>
    </div>
  )
}

function MiniStat({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="glass p-4">
      <p className="label">{label}</p>
      <p className="mt-1 font-display text-2xl font-bold text-white tabular-nums">{value}</p>
    </div>
  )
}
