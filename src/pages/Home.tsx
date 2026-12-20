import { motion } from 'framer-motion'
import {
  CalendarDays,
  Gauge,
  Globe,
  Infinity as InfinityIcon,
  Brain,
  Camera,
  Flame,
  Image as ImageIcon,
  Laugh,
  MessageSquareText,
  Play,
  ScanFace,
  ShieldCheck,
  Swords,
  Timer,
  Trophy,
  User,
  X,
} from 'lucide-react'
import type { ReactNode } from 'react'
import Navbar from '../components/Navbar'
import SoundToggle from '../components/SoundToggle'
import DetectionPreview from '../components/DetectionPreview'
import LeaderboardPanel from '../components/LeaderboardPanel'
import ShareChallenge from '../components/ShareChallenge'
import { DAILY_SETTINGS, DIFFICULTIES, DURATIONS, formatTime, GAME_TYPES, todayKey } from '../utils/gameConfig'
import { useGlobalEnabled } from '../utils/globalLeaderboard'
import type { ContentMode, Difficulty, GameSettings, GameType } from '../utils/gameConfig'
import type { Challenge, LeaderboardEntry, Stats } from '../utils/storage'
import { getCameraSupportError } from '../hooks/useWebcam'

interface Props {
  settings: GameSettings
  onSettingsChange: (s: GameSettings) => void
  playerName: string
  onPlayerNameChange: (n: string) => void
  stats: Stats
  leaderboard: LeaderboardEntry[]
  onClearLeaderboard: () => void
  friendChallenge: Challenge | null
  onDismissChallenge: () => void
  soundOn: boolean
  onToggleSound: () => void
  onStart: () => void
  onPractice: () => void
  versusNames: [string, string]
  onVersusNamesChange: (n: [string, string]) => void
  globalOptIn: boolean
  onGlobalOptInChange: (on: boolean) => void
}

const TYPE_ICONS: Record<GameType, ReactNode> = {
  classic: <Timer size={16} />,
  endless: <InfinityIcon size={16} />,
  daily: <CalendarDays size={16} />,
  versus: <Swords size={16} />,
}

const DIFF_ICONS: Record<Difficulty, ReactNode> = {
  easy: <Laugh size={18} />,
  normal: <ScanFace size={18} />,
  extreme: <Flame size={18} />,
}

const STEPS = [
  { icon: Camera, title: 'Allow your webcam', text: 'Everything runs locally in your browser. Nothing is recorded or uploaded.' },
  { icon: Brain, title: 'Calibrate your poker face', text: 'Hold a neutral face for ~3 seconds so the AI learns YOUR baseline.' },
  { icon: MessageSquareText, title: 'Survive the jokes', text: 'Jokes or memes pop up every few seconds. Read them. Feel nothing.' },
  { icon: Trophy, title: "Don't smile", text: 'Smile past the threshold and you lose. Outlast the timer to win.' },
]

export default function Home(props: Props) {
  const { settings, onSettingsChange, stats, leaderboard, friendChallenge } = props
  const set = (patch: Partial<GameSettings>) => onSettingsChange({ ...settings, ...patch })
  const isGlobalEnabled = useGlobalEnabled() === true
  const supportError = getCameraSupportError()
  const winRate = stats.gamesPlayed ? Math.round((stats.wins / stats.gamesPlayed) * 100) : 0
  const bestEntry = leaderboard.find((e) => !e.friend)
  const type = settings.gameType
  const daily = type === 'daily'
  const endless = type === 'endless'
  const versus = type === 'versus'
  const dailyDone = leaderboard.find((e) => !e.friend && e.gameType === 'daily' && e.day === todayKey())

  return (
    <div className="min-h-screen">
      <Navbar
        right={
          <>
            <a href="#leaderboard" className="btn-ghost hidden !px-4 !py-2 text-sm sm:inline-flex">
              <Trophy size={15} /> Leaderboard
            </a>
            <SoundToggle on={props.soundOn} onToggle={props.onToggleSound} />
          </>
        }
      />

      <main className="mx-auto max-w-7xl px-4 sm:px-6">
        {friendChallenge && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="glow-border mt-6 flex flex-col items-start gap-3 rounded-2xl bg-gradient-to-r from-sky-600/20 to-purple-600/20 p-4 sm:flex-row sm:items-center"
          >
            <Swords className="shrink-0 text-sky-300" />
            <p className="flex-1 text-sm text-slate-200">
              <span className="font-semibold text-white">{friendChallenge.name}</span> {friendChallenge.won ? 'survived' : 'lasted'}{' '}
              <span className="font-semibold text-white">{formatTime(friendChallenge.survivedMs)}</span> on{' '}
              {DIFFICULTIES[friendChallenge.difficulty].label} ({friendChallenge.duration}s). Their score is on your leaderboard. Beat it!
            </p>
            <div className="flex gap-2">
              <button
                className="btn-primary !px-4 !py-2 text-sm"
                onClick={() => {
                  set({ difficulty: friendChallenge.difficulty, duration: friendChallenge.duration })
                  props.onDismissChallenge()
                  document.getElementById('start')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
                }}
              >
                Accept challenge
              </button>
              <button className="icon-btn" onClick={props.onDismissChallenge} aria-label="Dismiss">
                <X size={16} />
              </button>
            </div>
          </motion.div>
        )}

        {/* HERO */}
        <section className="grid items-center gap-10 py-10 lg:grid-cols-[1.1fr_0.9fr] lg:py-16">
          <div>
            <motion.span initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="chip border-purple-400/30 bg-purple-500/10 text-purple-200">
              <Brain size={13} /> AI-powered facial expression challenge
            </motion.span>
            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.05 }}
              className="mt-5 font-display text-6xl leading-[0.95] font-bold tracking-tight text-white sm:text-7xl lg:text-8xl"
            >
              DON'T
              <br />
              <span className="text-gradient">LAUGH.</span>
            </motion.h1>
            <motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="mt-5 max-w-xl text-lg text-slate-300 sm:text-xl">
              Your face is your biggest enemy. Can you survive 2 minutes without smiling?
            </motion.p>

            {/* SETTINGS */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="glass mt-8 space-y-5 p-5 sm:p-6">
              <div>
                <p className="label mb-2">Game mode</p>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {(Object.keys(GAME_TYPES) as GameType[]).map((t) => (
                    <button
                      key={t}
                      onClick={() => set({ gameType: t })}
                      aria-pressed={type === t}
                      title={GAME_TYPES[t].description}
                      className={`flex items-center justify-center gap-1.5 rounded-2xl border px-3 py-2.5 text-sm font-semibold transition ${
                        type === t
                          ? 'border-fuchsia-400/60 bg-gradient-to-br from-fuchsia-600/30 to-purple-600/20 text-white shadow-[0_0_24px_-6px_rgba(217,70,239,0.7)]'
                          : 'border-white/10 bg-white/[0.03] text-slate-300 hover:border-white/20'
                      }`}
                    >
                      {TYPE_ICONS[t]} {GAME_TYPES[t].label}
                    </button>
                  ))}
                </div>
                <p className="mt-2 text-xs text-slate-400">
                  {GAME_TYPES[type].description}
                  {daily && dailyDone && (
                    <span className="ml-1 text-emerald-300">Today's best: {formatTime(dailyDone.survivedMs)}. Go again to improve it!</span>
                  )}
                </p>
              </div>
              <div className={daily ? 'pointer-events-none opacity-40' : ''} aria-disabled={daily}>
                <p className="label mb-2">Difficulty{daily && ` (daily: ${DIFFICULTIES[DAILY_SETTINGS.difficulty].label})`}</p>
                <div className="grid grid-cols-3 gap-2">
                  {(Object.keys(DIFFICULTIES) as Difficulty[]).map((d) => (
                    <button
                      key={d}
                      onClick={() => set({ difficulty: d })}
                      aria-pressed={settings.difficulty === d}
                      className={`rounded-2xl border p-3 text-left transition ${
                        settings.difficulty === d
                          ? 'border-purple-400/60 bg-gradient-to-br from-purple-600/30 to-blue-600/20 shadow-[0_0_24px_-6px_rgba(168,85,247,0.7)]'
                          : 'border-white/10 bg-white/[0.03] hover:border-white/20'
                      }`}
                    >
                      <span className={`flex items-center gap-1.5 font-display font-semibold ${settings.difficulty === d ? 'text-white' : 'text-slate-300'}`}>
                        {DIFF_ICONS[d]} {DIFFICULTIES[d].label}
                      </span>
                      <span className="mt-1 hidden text-xs text-slate-400 sm:block">{DIFFICULTIES[d].tagline}</span>
                    </button>
                  ))}
                </div>
              </div>
              <div className={`grid gap-5 sm:grid-cols-2 ${daily ? 'pointer-events-none opacity-40' : ''}`} aria-disabled={daily}>
                <div className={endless ? 'pointer-events-none opacity-40' : ''} aria-disabled={endless}>
                  <p className="label mb-2">Duration{endless && ' (endless: no limit)'}</p>
                  <div className="flex gap-1 rounded-2xl bg-white/5 p-1">
                    {DURATIONS.map((d) => (
                      <button
                        key={d}
                        onClick={() => set({ duration: d })}
                        aria-pressed={settings.duration === d}
                        className={`flex-1 rounded-xl px-3 py-2 text-sm font-semibold transition ${
                          settings.duration === d ? 'bg-gradient-to-r from-purple-600 to-blue-600 text-white' : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        <Timer size={13} className="mr-1 inline" />
                        {d}s
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="label mb-2">Content</p>
                  <div className="flex gap-1 rounded-2xl bg-white/5 p-1">
                    {(['jokes', 'memes'] as ContentMode[]).map((m) => (
                      <button
                        key={m}
                        onClick={() => set({ mode: m })}
                        aria-pressed={settings.mode === m}
                        className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold transition ${
                          settings.mode === m ? 'bg-gradient-to-r from-purple-600 to-blue-600 text-white' : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        {m === 'jokes' ? <MessageSquareText size={14} /> : <ImageIcon size={14} />}
                        {m === 'jokes' ? 'Jokes' : 'Meme mode'}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              {versus ? (
                <div className="grid gap-3 sm:grid-cols-2">
                  {[0, 1].map((i) => (
                    <div key={i}>
                      <label htmlFor={`vs-${i}`} className="label mb-2 block">
                        Player {i + 1}
                      </label>
                      <div className="relative">
                        <User size={16} className="absolute top-1/2 left-3.5 -translate-y-1/2 text-slate-500" />
                        <input
                          id={`vs-${i}`}
                          value={props.versusNames[i]}
                          maxLength={24}
                          onChange={(e) => {
                            const n: [string, string] = [...props.versusNames]
                            n[i] = e.target.value
                            props.onVersusNamesChange(n)
                          }}
                          placeholder={`Player ${i + 1}`}
                          className="w-full rounded-2xl border border-white/10 bg-white/5 py-2.5 pr-4 pl-10 text-white placeholder:text-slate-500 focus:border-purple-400/60 focus:outline-none"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
              <div>
                <label htmlFor="player" className="label mb-2 block">
                  Player name <span className="tracking-normal normal-case text-slate-500">(for the leaderboard)</span>
                </label>
                <div className="relative">
                  <User size={16} className="absolute top-1/2 left-3.5 -translate-y-1/2 text-slate-500" />
                  <input
                    id="player"
                    value={props.playerName}
                    maxLength={24}
                    onChange={(e) => props.onPlayerNameChange(e.target.value)}
                    placeholder="Your name"
                    className="w-full rounded-2xl border border-white/10 bg-white/5 py-2.5 pr-4 pl-10 text-white placeholder:text-slate-500 focus:border-purple-400/60 focus:outline-none"
                  />
                </div>
              </div>
              )}
              {isGlobalEnabled && !versus && (
                <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-300">
                  <input
                    type="checkbox"
                    checked={props.globalOptIn}
                    onChange={(e) => props.onGlobalOptInChange(e.target.checked)}
                    className="h-4 w-4 accent-purple-500"
                  />
                  <Globe size={14} className="text-sky-300" /> Post my scores to the global leaderboard (name + score only)
                </label>
              )}

              <button id="start" onClick={props.onStart} disabled={Boolean(supportError)} className="btn-primary w-full py-4 text-lg">
                <Play size={20} fill="currentColor" /> {versus ? 'Start Versus' : daily ? "Play Today's Challenge" : 'Start Challenge'}
              </button>
              <button onClick={props.onPractice} disabled={Boolean(supportError)} className="btn-ghost -mt-2 w-full">
                <Gauge size={16} /> Practice: test your smile sensitivity first
              </button>
              {supportError ? (
                <p className="rounded-xl bg-amber-500/10 px-3 py-2 text-sm text-amber-200">
                  <strong>{supportError.title}.</strong> {supportError.message}
                </p>
              ) : (
                <p className="flex items-center justify-center gap-2 text-center text-xs text-slate-400">
                  <ShieldCheck size={14} className="text-emerald-400" /> Your webcam stays on your device. No video is recorded or uploaded.
                </p>
              )}
            </motion.div>
          </div>

          <motion.div initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 }}>
            <DetectionPreview />
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4">
              <MiniStat label="Best time" value={stats.bestSurvivalMs ? formatTime(stats.bestSurvivalMs) : '-'} />
              <MiniStat label="Games" value={stats.gamesPlayed} />
              <MiniStat label="Wins / Losses" value={`${stats.wins} / ${stats.losses}`} />
              <MiniStat label="Win rate" value={`${winRate}%`} />
            </div>
          </motion.div>
        </section>

        {/* HOW TO PLAY */}
        <section className="py-10">
          <h2 className="font-display text-3xl font-bold text-white sm:text-4xl">How to play</h2>
          <p className="mt-2 text-slate-400">Four steps between you and eternal straight-face glory.</p>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map(({ icon: Icon, title, text }, i) => (
              <motion.div
                key={title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.08 }}
                className="glass p-5"
              >
                <div className="flex items-center justify-between">
                  <span className="grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-purple-600/40 to-blue-600/30 text-purple-200">
                    <Icon size={20} />
                  </span>
                  <span className="font-display text-3xl font-bold text-white/10">0{i + 1}</span>
                </div>
                <h3 className="mt-4 font-display text-lg font-semibold text-white">{title}</h3>
                <p className="mt-1 text-sm text-slate-400">{text}</p>
              </motion.div>
            ))}
          </div>
          <p className="mt-4 text-xs text-slate-500">
            Note: this is a smile detector, not a laugh detector. It watches mouth shape and smile muscles via facial landmarks, so a silent chuckle
            with a perfectly straight mouth can slip through - and talking or a big yawn can occasionally nudge the meter.
          </p>
        </section>

        {/* LEADERBOARD */}
        <section id="leaderboard" className="scroll-mt-20 py-10">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-3xl font-bold text-white sm:text-4xl">Leaderboard</h2>
              <p className="mt-2 max-w-2xl text-slate-400">
                Scores are saved on this device{isGlobalEnabled ? ' and posted to the global board' : ''}. Share a challenge link with friends -
                when they open it, your time is added to their board, and they can send theirs back.
              </p>
            </div>
            {bestEntry && (
              <ShareChallenge
                className="btn-primary"
                challenge={{
                  name: bestEntry.name,
                  survivedMs: bestEntry.survivedMs,
                  duration: bestEntry.duration,
                  difficulty: bestEntry.difficulty,
                  won: bestEntry.won,
                  gameType: bestEntry.gameType,
                }}
              />
            )}
          </div>
          <div className="mt-6">
            <LeaderboardPanel local={leaderboard} limit={15} onClearLocal={props.onClearLeaderboard} />
          </div>
        </section>
      </main>

      <footer className="mt-10 border-t border-white/5 py-8 text-center text-xs text-slate-500">
        Face tracking by Google MediaPipe, running entirely in your browser. Built with React, Tailwind & Framer Motion.
      </footer>
    </div>
  )
}

function MiniStat({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="glass p-3.5">
      <p className="text-[10px] font-semibold tracking-widest text-slate-400 uppercase">{label}</p>
      <p className="mt-1 font-display text-xl font-bold text-white tabular-nums">{value}</p>
    </div>
  )
}
