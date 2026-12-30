import { motion } from 'framer-motion'
import { Clock, Gauge, Globe, House, Laugh, MessageSquareText, RotateCcw, Sparkles, TriangleAlert, Trophy, Zap } from 'lucide-react'
import type { ReactNode } from 'react'
import Navbar from '../components/Navbar'
import SoundToggle from '../components/SoundToggle'
import ResultEffects from '../components/ResultScreen'
import LeaderboardPanel from '../components/LeaderboardPanel'
import ShareChallenge from '../components/ShareChallenge'
import PokerFaceReport from '../components/PokerFaceReport'
import ResultCardButtons from '../components/ResultCardButtons'
import { DIFFICULTIES, formatTime, GAME_TYPES } from '../utils/gameConfig'
import type { GameResult } from '../utils/gameConfig'
import type { LeaderboardEntry, Stats } from '../utils/storage'

export type GlobalStatus = 'off' | 'disabled' | 'sending' | 'sent' | 'error'

interface Props {
  result: GameResult
  stats: Stats
  isPersonalBest: boolean
  leaderboard: LeaderboardEntry[]
  entryId: string
  globalStatus: GlobalStatus
  soundOn: boolean
  onToggleSound: () => void
  onPlayAgain: () => void
  onHome: () => void
}

export default function Results({ result, stats, isPersonalBest, leaderboard, entryId, globalStatus, soundOn, onToggleSound, onPlayAgain, onHome }: Props) {
  const { settings } = result
  const endless = settings.gameType === 'endless'
  const won = result.outcome === 'win'
  const rank = leaderboard.findIndex((e) => e.id === entryId) + 1
  const contentWord = settings.mode === 'memes' ? 'Memes' : 'Jokes'
  const cfg = DIFFICULTIES[settings.difficulty]

  const title = endless ? (won ? 'UNBREAKABLE! 🗿' : 'CRACKED! 😂') : won ? 'YOU SURVIVED! 🏆' : 'YOU LAUGHED! 😂'
  const subtitle = endless
    ? `Endless run: ${formatTime(result.survivedMs)} of pure poker face.`
    : won
      ? 'Congratulations! You controlled your facial expressions.'
      : 'Your face betrayed you!'

  return (
    <div className="relative min-h-screen">
      <ResultEffects outcome={won ? 'win' : 'lose'} />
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
          <p className="chip mx-auto mb-3 text-slate-300">
            {result.player || 'You'} · {GAME_TYPES[settings.gameType].label}
            {result.day ? ` · ${result.day}` : ''}
          </p>
          <h1 className="font-display text-4xl font-bold text-white sm:text-6xl">{title}</h1>
          <p className="mt-3 text-lg text-slate-300">{subtitle}</p>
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
            <Stat icon={<Gauge size={15} />} label="Difficulty" value={`${cfg.label} · ${endless ? '∞' : `${settings.duration}s`}`} />
          </div>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <Stat icon={<Zap size={15} />} label="Score" value={result.score.toLocaleString()} />
            <Stat icon={<Trophy size={15} />} label="Leaderboard rank (this device)" value={rank > 0 ? `#${rank} of ${leaderboard.length}` : '-'} />
          </div>
          {globalStatus !== 'off' && (
            <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-slate-400">
              <Globe size={13} />
              {globalStatus === 'sending' && 'Submitting to the global leaderboard...'}
              {globalStatus === 'sent' && 'Score submitted to the global leaderboard.'}
              {globalStatus === 'error' && 'Could not reach the global leaderboard. Your score is saved on this device.'}
              {globalStatus === 'disabled' && 'Global submission is off (you can turn it on from the home page).'}
            </p>
          )}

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

          <div className="mt-8 flex flex-col flex-wrap items-center justify-center gap-3 sm:flex-row sm:items-start">
            <button className="btn-primary w-full text-lg sm:w-auto" onClick={onPlayAgain} autoFocus>
              <RotateCcw size={18} /> {won ? 'Play Again' : 'Try Again'}
            </button>
            {settings.gameType !== 'versus' && (
              <ShareChallenge
                className="btn-ghost w-full sm:w-auto"
                challenge={{
                  name: result.player || 'A friend',
                  survivedMs: result.survivedMs,
                  duration: settings.duration,
                  difficulty: settings.difficulty,
                  won,
                  gameType: settings.gameType,
                }}
              />
            )}
            <ResultCardButtons result={result} />
            <button className="btn-ghost w-full sm:w-auto" onClick={onHome}>
              <House size={16} /> Back to Home
            </button>
          </div>
        </motion.div>

        <div className="mt-8">
          <PokerFaceReport result={result} cfg={cfg} />
        </div>

        <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
          <MiniStat label="Games played" value={stats.gamesPlayed} />
          <MiniStat label="Wins" value={stats.wins} />
          <MiniStat label="Losses" value={stats.losses} />
          <MiniStat label="Personal best" value={formatTime(stats.bestSurvivalMs)} />
        </div>

        <h2 className="mt-10 mb-4 font-display text-2xl font-bold text-white">Leaderboard</h2>
        <LeaderboardPanel local={leaderboard} highlightId={entryId} limit={10} />
      </main>
    </div>
  )
}

export function Stat({ icon, label, value }: { icon: ReactNode; label: string; value: ReactNode }) {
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
