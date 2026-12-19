import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Camera, CameraOff, LoaderCircle, Maximize, Minimize, Pause, Play, RotateCcw, ScanFace, TriangleAlert, X } from 'lucide-react'
import Navbar from '../components/Navbar'
import SoundToggle from '../components/SoundToggle'
import WebcamView from '../components/WebcamView'
import SmileIndicator from '../components/SmileIndicator'
import GameTimer from '../components/GameTimer'
import JokeCard from '../components/JokeCard'
import GameStats from '../components/GameStats'
import { useWebcam } from '../hooks/useWebcam'
import { useFaceDetection } from '../hooks/useFaceDetection'
import type { FrameInfo } from '../hooks/useFaceDetection'
import { useGameTimer } from '../hooks/useGameTimer'
import { ContentDeck } from '../data/content'
import type { ContentItem } from '../data/content'
import {
  CALIBRATION_MAX_YAW,
  CALIBRATION_MS,
  computePoints,
  COUNTDOWN_SECONDS,
  DIFFICULTIES,
  FACE_LOST_GRACE_MS,
  FIRST_CONTENT_DELAY_MS,
  MULTI_FACE_GRACE_MS,
} from '../utils/gameConfig'
import type { GameResult, GameSettings } from '../utils/gameConfig'
import {
  BaselineCollector,
  CALIBRATION_SMILE_LIMIT,
  classifySmile,
  computeSmileScore,
  LEVEL_COLORS,
  MAX_RELIABLE_YAW,
  SmileSmoother,
  trackingQuality,
} from '../utils/smileDetection'
import type { Baseline, SmileLevel } from '../utils/smileDetection'
import { sound } from '../utils/sound'

type Phase = 'setup' | 'calibrating' | 'countdown' | 'playing' | 'paused' | 'ended'
type PauseReason = 'user' | 'noface' | 'multiface' | 'camera'

interface LiveState {
  faceCount: number
  score: number
  level: SmileLevel
  quality: number
  danger: number
  facing: boolean
}

interface Props {
  settings: GameSettings
  soundOn: boolean
  onToggleSound: () => void
  onExit: () => void
  onFinish: (result: GameResult) => void
}

const UI_UPDATE_MS = 80

export default function Game({ settings, soundOn, onToggleSound, onExit, onFinish }: Props) {
  const cfg = DIFFICULTIES[settings.difficulty]
  const totalMs = settings.duration * 1000

  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const rootRef = useRef<HTMLDivElement>(null)
  const overlayColorRef = useRef<string>(LEVEL_COLORS.neutral)

  const webcam = useWebcam(videoRef)

  // ---------- Phase (state for render, ref for the per-frame loop) ----------
  const [phase, setPhaseState] = useState<Phase>('setup')
  const phaseRef = useRef<Phase>('setup')
  const setPhase = useCallback((p: Phase) => {
    phaseRef.current = p
    setPhaseState(p)
  }, [])
  const [pauseReason, setPauseReasonState] = useState<PauseReason | null>(null)
  const pauseReasonRef = useRef<PauseReason | null>(null)
  const setPauseReason = useCallback((r: PauseReason | null) => {
    pauseReasonRef.current = r
    setPauseReasonState(r)
  }, [])

  const [live, setLive] = useState<LiveState>({ faceCount: 0, score: 0, level: 'neutral', quality: 0, danger: 0, facing: true })
  const [calibProgress, setCalibProgress] = useState(0)
  const [calibNotice, setCalibNotice] = useState<string | null>(null)
  const [countdown, setCountdown] = useState(COUNTDOWN_SECONDS)
  const [currentItem, setCurrentItem] = useState<ContentItem | null>(null)
  const [counters, setCounters] = useState({ content: 0, warnings: 0, smiles: 0 })
  const [endFlash, setEndFlash] = useState<'win' | 'lose' | null>(null)
  const [isFullscreen, setIsFullscreen] = useState(false)

  // ---------- Per-frame mutable state (never triggers renders directly) ----------
  const g = useRef({
    collector: new BaselineCollector(),
    baseline: null as Baseline | null,
    smoother: new SmileSmoother(),
    calibElapsed: 0,
    lastTs: 0,
    lastUi: 0,
    noFaceMs: 0,
    multiFaceMs: 0,
    singleFaceMs: 0,
    smileHeldMs: 0,
    prevLevel: 'neutral' as SmileLevel,
    lastWarnAt: -Infinity,
    peakScore: 0,
    warnings: 0,
    smiles: 0,
    contentShown: 0,
    nextContentAt: FIRST_CONTENT_DELAY_MS,
    ended: false,
  })
  const deckRef = useRef(new ContentDeck(settings.mode))
  const currentItemRef = useRef<ContentItem | null>(null)

  const flushCounters = useCallback(() => {
    const s = g.current
    setCounters({ content: s.contentShown, warnings: s.warnings, smiles: s.smiles })
  }, [])

  // ---------- Timer ----------
  const showNextContent = useCallback(() => {
    const item = deckRef.current.next()
    currentItemRef.current = item
    setCurrentItem(item)
    g.current.contentShown++
    flushCounters()
    sound.joke()
  }, [flushCounters])

  const endGameRef = useRef<(outcome: 'win' | 'lose') => void>(() => {})

  const timerCallbacks = useMemo(
    () => ({
      onTick: (elapsed: number) => {
        const s = g.current
        if (elapsed >= s.nextContentAt) {
          s.nextContentAt = elapsed + cfg.contentIntervalMs
          showNextContent()
        }
      },
      onComplete: () => endGameRef.current('win'),
    }),
    [cfg.contentIntervalMs, showNextContent],
  )
  const timer = useGameTimer(totalMs, timerCallbacks)
  const { start: timerStart, pause: timerPause, resume: timerResume, getElapsed } = timer
  const finishTimeoutRef = useRef<number | null>(null)
  useEffect(() => () => {
    if (finishTimeoutRef.current !== null) window.clearTimeout(finishTimeoutRef.current)
  }, [])

  // ---------- End of game ----------
  const endGame = useCallback(
    (outcome: 'win' | 'lose') => {
      const s = g.current
      if (s.ended) return
      s.ended = true
      timerPause()
      setPhase('ended')
      setEndFlash(outcome)
      const survivedMs = outcome === 'win' ? totalMs : getElapsed()
      if (outcome === 'win') sound.win()
      else sound.lose()
      const result: GameResult = {
        outcome,
        survivedMs,
        settings,
        contentShown: s.contentShown,
        smileWarnings: s.warnings,
        smileDetections: s.smiles,
        peakScore: s.peakScore,
        culprit: outcome === 'lose' ? currentItemRef.current : null,
        score: computePoints(survivedMs, settings.difficulty, outcome === 'win'),
        timestamp: Date.now(),
      }
      finishTimeoutRef.current = window.setTimeout(() => onFinish(result), 1600)
    },
    [getElapsed, onFinish, setPhase, settings, timerPause, totalMs],
  )
  useEffect(() => {
    endGameRef.current = endGame
  }, [endGame])

  // ---------- Pause / resume ----------
  const pauseGame = useCallback(
    (reason: PauseReason) => {
      if (phaseRef.current !== 'playing') {
        if (phaseRef.current === 'paused' && reason === 'camera') setPauseReason('camera')
        return
      }
      timerPause()
      g.current.smileHeldMs = 0
      setPauseReason(reason)
      setPhase('paused')
    },
    [setPauseReason, setPhase, timerPause],
  )

  const resumeGame = useCallback(() => {
    if (phaseRef.current !== 'paused') return
    g.current.smileHeldMs = 0
    g.current.lastTs = 0
    setPauseReason(null)
    setPhase('playing')
    timerResume()
    sound.click()
  }, [setPauseReason, setPhase, timerResume])

  // ---------- Countdown ----------
  const startCountdown = useCallback(() => {
    setPhase('countdown')
    setCountdown(COUNTDOWN_SECONDS)
    sound.countdown()
  }, [setPhase])

  useEffect(() => {
    if (phase !== 'countdown') return
    const id = window.setInterval(() => {
      setCountdown((c) => {
        const next = c - 1
        if (next > 0) sound.countdown()
        return next
      })
    }, 1000)
    return () => window.clearInterval(id)
  }, [phase])

  useEffect(() => {
    if (phase !== 'countdown' || countdown > 0) return
    sound.start()
    const s = g.current
    s.smileHeldMs = 0
    s.prevLevel = 'neutral'
    s.nextContentAt = FIRST_CONTENT_DELAY_MS
    setPhase('playing')
    timerStart()
  }, [countdown, phase, setPhase, timerStart])

  const recalibrate = useCallback(() => {
    const s = g.current
    s.collector.reset()
    s.baseline = null
    s.smoother.reset()
    s.calibElapsed = 0
    setCalibProgress(0)
    setCalibNotice(null)
    setPhase('calibrating')
  }, [setPhase])

  // ---------- Per-frame logic ----------
  const onFrame = useCallback(
    (frame: FrameInfo) => {
      const s = g.current
      const dt = s.lastTs ? Math.min(200, frame.timestamp - s.lastTs) : 33
      s.lastTs = frame.timestamp
      const ph = phaseRef.current
      const { faceCount, features } = frame

      s.noFaceMs = faceCount === 0 ? s.noFaceMs + dt : 0
      s.multiFaceMs = faceCount > 1 ? s.multiFaceMs + dt : 0
      s.singleFaceMs = faceCount === 1 ? s.singleFaceMs + dt : 0

      // --- Calibration: learn this player's neutral face ---
      if (ph === 'calibrating') {
        if (faceCount === 1 && features && Math.abs(features.yaw) < CALIBRATION_MAX_YAW) {
          s.collector.add(features)
          s.calibElapsed += dt
          if (s.calibElapsed >= CALIBRATION_MS) {
            const b = s.collector.result()
            if (b && b.smileBlend > CALIBRATION_SMILE_LIMIT) {
              s.collector.reset()
              s.calibElapsed = 0
              setCalibNotice('Looks like you are already smiling! Relax your face completely and look at the camera.')
            } else if (b) {
              s.baseline = b
              s.smoother.reset()
              setCalibProgress(1)
              startCountdown()
            }
          }
        }
      }

      // --- Smile score ---
      let score = s.smoother.value
      if (s.baseline && features && faceCount >= 1) {
        if (Math.abs(features.yaw) > MAX_RELIABLE_YAW) {
          // Head turned too far: geometry unreliable, let the score drift down.
          score = s.smoother.decay(dt)
        } else {
          score = s.smoother.update(computeSmileScore(features, s.baseline), dt)
        }
      } else {
        score = s.smoother.decay(dt)
      }
      const level = s.baseline ? classifySmile(score, cfg) : 'neutral'

      // --- Gameplay rules ---
      if (ph === 'playing' && !s.ended) {
        if (s.noFaceMs > FACE_LOST_GRACE_MS) {
          pauseGame('noface')
        } else if (s.multiFaceMs > MULTI_FACE_GRACE_MS) {
          pauseGame('multiface')
        } else if (faceCount === 1) {
          s.peakScore = Math.max(s.peakScore, score)
          if (level !== 'neutral' && s.prevLevel === 'neutral' && frame.timestamp - s.lastWarnAt > 1000) {
            s.warnings++
            s.lastWarnAt = frame.timestamp
            flushCounters()
          }
          if (level === 'smile' && s.prevLevel !== 'smile') {
            s.smiles++
            flushCounters()
            sound.smileWarning()
          }
          s.smileHeldMs = level === 'smile' ? s.smileHeldMs + dt : 0
          if (s.smileHeldMs >= cfg.confirmMs) endGameRef.current('lose')
        }
      } else if (ph === 'paused') {
        const r = pauseReasonRef.current
        // Auto-resume once exactly one face is back and steady.
        if ((r === 'noface' || r === 'multiface') && s.singleFaceMs > 600) resumeGame()
      }
      s.prevLevel = level

      overlayColorRef.current = LEVEL_COLORS[level]

      if (frame.timestamp - s.lastUi > UI_UPDATE_MS) {
        s.lastUi = frame.timestamp
        setLive({
          faceCount,
          score,
          level,
          quality: features ? trackingQuality(features) : 0,
          danger: Math.min(1, s.smileHeldMs / cfg.confirmMs),
          facing: features ? Math.abs(features.yaw) < CALIBRATION_MAX_YAW : true,
        })
        if (ph === 'calibrating') setCalibProgress(Math.min(1, s.calibElapsed / CALIBRATION_MS))
      }
    },
    [cfg, flushCounters, pauseGame, resumeGame, startCountdown],
  )

  const cameraLive = webcam.status === 'active'
  const detector = useFaceDetection({ videoRef, canvasRef, active: cameraLive, onFrame, overlayColorRef })

  // ---------- Startup: camera + model -> calibration ----------
  useEffect(() => {
    void webcam.start()
    // Only on mount; the user clicked "Start Challenge" to get here.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (phase === 'setup' && cameraLive && detector.status === 'ready') recalibrate()
  }, [phase, cameraLive, detector.status, recalibrate])

  // Camera lost mid-game -> pause.
  useEffect(() => {
    if (webcam.status === 'error' || webcam.status === 'off') pauseGame('camera')
  }, [webcam.status, pauseGame])

  // ---------- Warn before closing/refreshing during a round ----------
  useEffect(() => {
    if (phase !== 'playing' && phase !== 'paused' && phase !== 'countdown') return
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', handler)
    return () => window.removeEventListener('beforeunload', handler)
  }, [phase])

  // ---------- Pause when tab hidden ----------
  useEffect(() => {
    const onVis = () => {
      if (document.hidden) pauseGame('user')
    }
    document.addEventListener('visibilitychange', onVis)
    return () => document.removeEventListener('visibilitychange', onVis)
  }, [pauseGame])

  // ---------- Fullscreen ----------
  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement))
    document.addEventListener('fullscreenchange', onFs)
    return () => {
      document.removeEventListener('fullscreenchange', onFs)
      if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined)
    }
  }, [])
  const toggleFullscreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen()
    else void rootRef.current?.requestFullscreen?.().catch(() => undefined)
  }

  // ---------- Keyboard: space = pause/resume, esc handled by browser ----------
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== 'Space' || (e.target as HTMLElement)?.tagName === 'INPUT') return
      e.preventDefault()
      if (phaseRef.current === 'playing') pauseGame('user')
      else if (phaseRef.current === 'paused' && pauseReasonRef.current === 'user') resumeGame()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [pauseGame, resumeGame])

  const toggleCamera = () => {
    if (cameraLive) {
      pauseGame('camera')
      webcam.stop()
    } else {
      void webcam.start()
    }
  }
  // When the camera comes back while paused for camera, make it a normal pause.
  useEffect(() => {
    if (cameraLive && pauseReason === 'camera') setPauseReason('user')
  }, [cameraLive, pauseReason, setPauseReason])

  const handleExit = () => {
    g.current.ended = true
    timerPause()
    webcam.stop()
    onExit()
  }

  // ---------- Derived UI ----------
  const remaining = Math.max(0, totalMs - timer.elapsed)
  const progress = Math.min(1, timer.elapsed / totalMs)
  const points = computePoints(timer.elapsed, settings.difficulty, false)
  const tracking = cameraLive && detector.status === 'ready'
  const meterDisabled = !tracking || live.faceCount !== 1 || phase === 'setup' || phase === 'calibrating'
  const canPause = phase === 'playing' || (phase === 'paused' && pauseReason === 'user')

  const statusText = (() => {
    switch (phase) {
      case 'setup':
        return 'Setting up camera & AI model'
      case 'calibrating':
        return 'Calibrating your neutral face'
      case 'countdown':
        return 'Get ready...'
      case 'playing':
        return live.level === 'smile' ? 'DANGER - smile detected!' : live.level === 'possible' ? 'Careful, your mouth is twitching' : 'Holding strong'
      case 'paused':
        return 'Paused'
      case 'ended':
        return endFlash === 'win' ? 'Survived!' : 'Busted!'
    }
  })()

  // ---------- Overlay inside the webcam frame ----------
  let overlay: ReactNode = null
  if (webcam.status === 'error' && webcam.error) {
    overlay = (
      <Overlay>
        <TriangleAlert className="mx-auto mb-3 h-10 w-10 text-amber-300" />
        <h3 className="font-display text-xl font-bold text-white">{webcam.error.title}</h3>
        <p className="mx-auto mt-2 max-w-sm text-sm text-slate-300">{webcam.error.message}</p>
        <div className="mt-5 flex justify-center gap-3">
          {webcam.error.code !== 'unsupported' && webcam.error.code !== 'insecure' && (
            <button className="btn-primary" onClick={() => void webcam.start()}>
              <RotateCcw size={16} /> Try again
            </button>
          )}
          <button className="btn-ghost" onClick={handleExit}>
            Back home
          </button>
        </div>
      </Overlay>
    )
  } else if (detector.status === 'error') {
    overlay = (
      <Overlay>
        <TriangleAlert className="mx-auto mb-3 h-10 w-10 text-amber-300" />
        <h3 className="font-display text-xl font-bold text-white">AI model failed to load</h3>
        <p className="mx-auto mt-2 max-w-sm text-sm text-slate-300">
          The face detection model could not start. Check your internet connection (the first load may fetch it from Google's CDN) or try
          a recent Chrome / Edge / Firefox / Safari.
        </p>
        {detector.error && <p className="mx-auto mt-2 max-w-sm truncate text-xs text-slate-500">{detector.error}</p>}
        <div className="mt-5 flex justify-center gap-3">
          <button className="btn-primary" onClick={() => void detector.retry()}>
            <RotateCcw size={16} /> Retry
          </button>
          <button className="btn-ghost" onClick={handleExit}>
            Back home
          </button>
        </div>
      </Overlay>
    )
  } else if (webcam.status === 'off') {
    overlay = (
      <Overlay>
        <CameraOff className="mx-auto mb-3 h-10 w-10 text-slate-400" />
        <h3 className="font-display text-xl font-bold text-white">Camera is off</h3>
        <p className="mt-2 text-sm text-slate-300">Turn it back on to continue the challenge.</p>
        <button className="btn-primary mt-5" onClick={() => void webcam.start()}>
          <Camera size={16} /> Turn camera on
        </button>
      </Overlay>
    )
  } else if (phase === 'setup') {
    overlay = (
      <Overlay>
        <LoaderCircle className="mx-auto mb-3 h-10 w-10 animate-spin text-purple-300" />
        <h3 className="font-display text-xl font-bold text-white">
          {webcam.status === 'requesting' ? 'Waiting for camera permission...' : 'Loading face detection AI...'}
        </h3>
        <p className="mt-2 text-sm text-slate-400">
          {webcam.status === 'requesting' ? 'Click "Allow" in your browser prompt.' : 'Runs 100% in your browser. First load can take a few seconds.'}
        </p>
        <ul className="mx-auto mt-4 max-w-xs space-y-1.5 text-left text-sm">
          <Check done={cameraLive} label="Webcam connected" />
          <Check done={detector.status === 'ready'} label="MediaPipe Face Landmarker loaded" />
        </ul>
      </Overlay>
    )
  } else if (phase === 'calibrating') {
    overlay = (
      <Overlay transparent>
        <ScanFace className="mx-auto mb-2 h-9 w-9 text-cyan-300" />
        <h3 className="font-display text-xl font-bold text-white">Calibrating neutral face</h3>
        <p className="mx-auto mt-1 max-w-xs text-sm text-slate-300">
          {live.faceCount === 0
            ? 'No face detected - move into the frame and make sure your face is well lit.'
            : live.faceCount > 1
              ? 'Only one face please! Ask your friends to step out of frame.'
              : !live.facing
                ? 'Turn your head to face the camera straight on.'
                : 'Look at the camera and keep a relaxed, straight face.'}
        </p>
        {calibNotice && <p className="mx-auto mt-2 max-w-xs rounded-xl bg-amber-500/15 px-3 py-2 text-xs text-amber-200">{calibNotice}</p>}
        <div className="mx-auto mt-4 h-2 w-56 overflow-hidden rounded-full bg-white/10">
          <div className="h-full bg-gradient-to-r from-purple-500 to-cyan-400 transition-[width] duration-100" style={{ width: `${calibProgress * 100}%` }} />
        </div>
      </Overlay>
    )
  } else if (phase === 'countdown') {
    overlay = (
      <div className="absolute inset-0 grid place-items-center bg-black/40">
        <AnimatePresence mode="popLayout">
          <motion.span
            key={countdown}
            initial={{ scale: 2.2, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.4, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 20 }}
            className="text-gradient font-display text-[9rem] leading-none font-bold drop-shadow-2xl"
          >
            {countdown > 0 ? countdown : 'GO'}
          </motion.span>
        </AnimatePresence>
      </div>
    )
  } else if (phase === 'paused') {
    overlay = (
      <Overlay>
        {pauseReason === 'noface' && (
          <>
            <ScanFace className="mx-auto mb-3 h-10 w-10 text-amber-300" />
            <h3 className="font-display text-xl font-bold text-white">Where did you go?</h3>
            <p className="mt-2 text-sm text-slate-300">No face detected. The timer is paused - come back into frame to continue.</p>
          </>
        )}
        {pauseReason === 'multiface' && (
          <>
            <TriangleAlert className="mx-auto mb-3 h-10 w-10 text-orange-300" />
            <h3 className="font-display text-xl font-bold text-white">Multiple faces detected</h3>
            <p className="mt-2 text-sm text-slate-300">One player at a time! The game resumes when only you are in frame.</p>
          </>
        )}
        {(pauseReason === 'user' || pauseReason === 'camera') && (
          <>
            <Pause className="mx-auto mb-3 h-10 w-10 text-purple-300" />
            <h3 className="font-display text-xl font-bold text-white">Paused</h3>
            <p className="mt-2 text-sm text-slate-300">Take a breath. Press resume (or Space) when ready.</p>
            <button className="btn-primary mt-5" onClick={resumeGame}>
              <Play size={16} /> Resume
            </button>
          </>
        )}
      </Overlay>
    )
  }

  return (
    <div ref={rootRef} className="min-h-screen bg-ink">
      <Navbar
        onLogoClick={handleExit}
        center={
          <>
            <span className="chip border-purple-400/30 bg-purple-500/10 text-purple-200">{cfg.label}</span>
            <span className="chip text-slate-300">{settings.duration}s</span>
            <span className="chip text-slate-300">{settings.mode === 'memes' ? 'Meme mode' : 'Joke mode'}</span>
          </>
        }
        right={
          <>
            <SoundToggle on={soundOn} onToggle={onToggleSound} />
            <button
              className="icon-btn"
              onClick={toggleCamera}
              disabled={phase === 'setup' || phase === 'ended' || phase === 'countdown' || phase === 'calibrating'}
              aria-label={cameraLive ? 'Turn camera off' : 'Turn camera on'}
              title={cameraLive ? 'Camera off (pauses game)' : 'Camera on'}
            >
              {cameraLive ? <Camera size={18} /> : <CameraOff size={18} />}
            </button>
            <button className="icon-btn hidden sm:inline-flex" onClick={toggleFullscreen} aria-label="Toggle fullscreen" title="Fullscreen">
              {isFullscreen ? <Minimize size={18} /> : <Maximize size={18} />}
            </button>
            <button
              className="icon-btn"
              onClick={() => (phase === 'paused' ? resumeGame() : pauseGame('user'))}
              disabled={!canPause}
              aria-label={phase === 'paused' ? 'Resume' : 'Pause'}
              title={phase === 'paused' ? 'Resume (Space)' : 'Pause (Space)'}
            >
              {phase === 'paused' ? <Play size={18} /> : <Pause size={18} />}
            </button>
            <button className="icon-btn hover:border-red-400/40 hover:text-red-300" onClick={handleExit} aria-label="Exit game" title="Exit">
              <X size={18} />
            </button>
          </>
        }
      />

      <main className="mx-auto grid max-w-7xl gap-5 px-4 py-5 sm:px-6 lg:grid-cols-[1.25fr_1fr] lg:py-8">
        {/* LEFT: webcam + detection (on mobile, children are re-ordered so the joke sits right under the camera) */}
        <section className="max-lg:contents lg:space-y-4">
          <div className="order-2 lg:order-none">
          <WebcamView
            videoRef={videoRef}
            canvasRef={canvasRef}
            faceCount={live.faceCount}
            quality={live.quality}
            level={live.level}
            tracking={tracking}
            cameraOn={cameraLive}
          >
            {overlay}
            <AnimatePresence>
              {endFlash && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className={`absolute inset-0 grid place-items-center ${endFlash === 'lose' ? 'bg-red-600/50' : 'bg-emerald-500/40'}`}
                >
                  <motion.p
                    initial={{ scale: 0.3, rotate: -10 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={{ type: 'spring', stiffness: 260, damping: 12 }}
                    className="font-display text-5xl font-bold text-white drop-shadow-2xl sm:text-6xl"
                  >
                    {endFlash === 'lose' ? 'BUSTED! 😂' : 'SURVIVED! 🏆'}
                  </motion.p>
                </motion.div>
              )}
            </AnimatePresence>
          </WebcamView>
          </div>
          <div className="order-4 lg:order-none">
            <SmileIndicator score={live.score} level={live.level} cfg={cfg} danger={live.danger} disabled={meterDisabled} />
          </div>
        </section>

        {/* RIGHT: timer, status, jokes */}
        <section className="max-lg:contents lg:space-y-4">
          <div className="glass order-1 flex items-center gap-4 p-4 sm:gap-5 sm:p-5 lg:order-none">
            <GameTimer remainingMs={remaining} totalMs={totalMs} running={phase === 'playing'} />
            <div className="min-w-0">
              <p className="label">Challenge status</p>
              <p
                className={`mt-1 font-display text-xl font-bold ${
                  phase === 'playing' && live.level === 'smile'
                    ? 'text-red-300'
                    : phase === 'playing' && live.level === 'possible'
                      ? 'text-yellow-200'
                      : 'text-white'
                }`}
              >
                {statusText}
              </p>
              <p className="mt-1 text-sm text-slate-400">
                Survived <span className="font-semibold text-white tabular-nums">{(timer.elapsed / 1000).toFixed(1)}s</span> of {settings.duration}s
              </p>
              <p className="mt-2 text-xs text-slate-500">
                Lose if you smile for {(cfg.confirmMs / 1000).toFixed(2)}s straight. New {settings.mode === 'memes' ? 'meme' : 'joke'} every{' '}
                {cfg.contentIntervalMs / 1000}s.
              </p>
            </div>
          </div>
          <div className="order-3 lg:order-none">
            <JokeCard item={currentItem} paused={phase === 'paused'} />
          </div>
        </section>

        <section className="order-5 lg:order-none lg:col-span-2">
          <GameStats
            progress={progress}
            points={points}
            smileDetections={counters.smiles}
            smileWarnings={counters.warnings}
            contentShown={counters.content}
            contentLabel={settings.mode === 'memes' ? 'Memes shown' : 'Jokes shown'}
          />
        </section>
      </main>
    </div>
  )
}

function Overlay({ children, transparent = false }: { children: ReactNode; transparent?: boolean }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className={`absolute inset-0 grid place-items-center p-6 text-center ${transparent ? 'bg-gradient-to-t from-black/85 via-black/30 to-transparent items-end pb-8' : 'bg-ink/85 backdrop-blur-sm'}`}
    >
      <div>{children}</div>
    </motion.div>
  )
}

function Check({ done, label }: { done: boolean; label: string }) {
  return (
    <li className="flex items-center gap-2">
      {done ? (
        <span className="grid h-5 w-5 place-items-center rounded-full bg-emerald-500/20 text-emerald-300">✓</span>
      ) : (
        <LoaderCircle className="h-5 w-5 animate-spin text-slate-500" />
      )}
      <span className={done ? 'text-slate-200' : 'text-slate-400'}>{label}</span>
    </li>
  )
}
