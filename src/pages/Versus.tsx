import { motion } from 'framer-motion'
import { Crown, House, Play, RotateCcw, Swords } from 'lucide-react'
import Navbar from '../components/Navbar'
import SoundToggle from '../components/SoundToggle'
import ResultEffects from '../components/ResultScreen'
import PokerFaceReport from '../components/PokerFaceReport'
import { DIFFICULTIES, formatTime } from '../utils/gameConfig'
import type { GameResult } from '../utils/gameConfig'

interface Common {
  soundOn: boolean
  onToggleSound: () => void
  onHome: () => void
}

/** Between turns: show player 1's time and hand the device to player 2. */
export function VersusHandoff({ first, nextName, onNext, soundOn, onToggleSound, onHome }: Common & { first: GameResult; nextName: string; onNext: () => void }) {
  return (
    <div className="min-h-screen">
      <Navbar onLogoClick={onHome} right={<SoundToggle on={soundOn} onToggle={onToggleSound} />} />
      <main className="mx-auto grid min-h-[80vh] max-w-xl place-items-center px-4 py-10">
        <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="glass glow-border w-full p-8 text-center">
          <Swords className="mx-auto h-12 w-12 text-sky-300" />
          <p className="label mt-4">Versus · Round 1 done</p>
          <h1 className="mt-2 font-display text-3xl font-bold text-white">
            {first.player} {first.outcome === 'win' ? 'survived' : 'lasted'} <span className="text-gradient">{formatTime(first.survivedMs)}</span>
          </h1>
          <p className="mt-3 text-slate-300">
            Now pass the device to <span className="font-semibold text-white">{nextName}</span>. Same difficulty, fresh jokes, no peeking at the punchlines.
          </p>
          <button className="btn-primary mt-8 w-full py-4 text-lg" onClick={onNext} autoFocus>
            <Play size={18} fill="currentColor" /> {nextName}, start your turn
          </button>
          <button className="btn-ghost mt-3 w-full" onClick={onHome}>
            <House size={16} /> Cancel versus
          </button>
        </motion.div>
      </main>
    </div>
  )
}

/** Who kept the straighter face? Longer survival wins; ties go to the higher score. */
export function versusWinner(a: GameResult, b: GameResult): 0 | 1 | -1 {
  if (Math.abs(a.survivedMs - b.survivedMs) > 50) return a.survivedMs > b.survivedMs ? 0 : 1
  if (a.score !== b.score) return a.score > b.score ? 0 : 1
  if (a.smileWarnings !== b.smileWarnings) return a.smileWarnings < b.smileWarnings ? 0 : 1
  return -1
}

export function VersusResults({ results, onRematch, soundOn, onToggleSound, onHome }: Common & { results: [GameResult, GameResult]; onRematch: () => void }) {
  const w = versusWinner(results[0], results[1])
  return (
    <div className="relative min-h-screen">
      <ResultEffects outcome="win" />
      <Navbar onLogoClick={onHome} right={<SoundToggle on={soundOn} onToggle={onToggleSound} />} />
      <main className="relative z-10 mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center">
          <p className="label">Versus result</p>
          <h1 className="mt-2 font-display text-4xl font-bold text-white sm:text-6xl">
            {w === -1 ? "IT'S A TIE! 🤝" : `${results[w].player} WINS! 👑`}
          </h1>
          <p className="mt-3 text-slate-300">{w === -1 ? 'Two perfectly matched poker faces.' : 'The straightest face in the room.'}</p>
        </motion.div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          {results.map((r, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, x: i ? 30 : -30 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.15 + i * 0.1 }}
              className={`glass p-6 ${w === i ? 'glow-border' : ''}`}
            >
              <div className="flex items-center justify-between">
                <p className="font-display text-xl font-bold text-white">{r.player}</p>
                {w === i && <Crown className="text-yellow-300" />}
              </div>
              <p className="mt-3 font-display text-5xl font-bold text-white tabular-nums">{formatTime(r.survivedMs)}</p>
              <p className="mt-1 text-sm text-slate-400">{r.outcome === 'win' ? 'Survived the full round 🏆' : 'Cracked 😂'}</p>
              <dl className="mt-4 grid grid-cols-3 gap-2 text-center text-xs">
                <div className="rounded-xl bg-white/5 p-2">
                  <dt className="text-slate-400">Score</dt>
                  <dd className="font-display text-lg font-bold text-white">{r.score}</dd>
                </div>
                <div className="rounded-xl bg-white/5 p-2">
                  <dt className="text-slate-400">Warnings</dt>
                  <dd className="font-display text-lg font-bold text-white">{r.smileWarnings}</dd>
                </div>
                <div className="rounded-xl bg-white/5 p-2">
                  <dt className="text-slate-400">Peak</dt>
                  <dd className="font-display text-lg font-bold text-white">{Math.round(r.peakScore * 100)}%</dd>
                </div>
              </dl>
            </motion.div>
          ))}
        </div>

        <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
          <button className="btn-primary text-lg" onClick={onRematch} autoFocus>
            <RotateCcw size={18} /> Rematch
          </button>
          <button className="btn-ghost" onClick={onHome}>
            <House size={16} /> Back to Home
          </button>
        </div>

        <div className="mt-10 grid gap-4 lg:grid-cols-2">
          {results.map((r, i) => (
            <div key={i}>
              <p className="mb-2 font-display font-semibold text-white">{r.player}</p>
              <PokerFaceReport result={r} cfg={DIFFICULTIES[r.settings.difficulty]} />
            </div>
          ))}
        </div>
      </main>
    </div>
  )
}
