import { useCallback, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { motion } from 'framer-motion'
import { LoaderCircle, Play, RotateCcw, ScanFace, TriangleAlert, X } from 'lucide-react'
import Navbar from '../components/Navbar'
import SoundToggle from '../components/SoundToggle'
import WebcamView from '../components/WebcamView'
import { useWebcam } from '../hooks/useWebcam'
import { useFaceDetection } from '../hooks/useFaceDetection'
import type { FrameInfo } from '../hooks/useFaceDetection'
import { CALIBRATION_MAX_YAW, CALIBRATION_MS, DIFFICULTIES } from '../utils/gameConfig'
import type { Difficulty } from '../utils/gameConfig'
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
import type { Baseline, FaceFeatures } from '../utils/smileDetection'

interface Props {
  soundOn: boolean
  onToggleSound: () => void
  onExit: () => void
  onPlay: () => void
}

interface Live {
  faceCount: number
  score: number
  peak: number
  quality: number
  facing: boolean
  features: FaceFeatures | null
}

const DIFFS = Object.keys(DIFFICULTIES) as Difficulty[]

/**
 * Practice / sensitivity screen: calibrate, then watch your live smile score
 * against the Easy / Normal / Extreme thresholds. No timer, no losing.
 */
export default function Practice({ soundOn, onToggleSound, onExit, onPlay }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const overlayColorRef = useRef<string>(LEVEL_COLORS.neutral)
  const webcam = useWebcam(videoRef)

  const [baseline, setBaseline] = useState<Baseline | null>(null)
  const calibrated = baseline !== null
  const [calibProgress, setCalibProgress] = useState(0)
  const [notice, setNotice] = useState<string | null>(null)
  const [live, setLive] = useState<Live>({ faceCount: 0, score: 0, peak: 0, quality: 0, facing: true, features: null })
  const st = useRef({
    collector: new BaselineCollector(),
    baseline: null as Baseline | null,
    smoother: new SmileSmoother(),
    calibElapsed: 0,
    lastTs: 0,
    lastUi: 0,
    peak: 0,
  })

  const onFrame = useCallback((frame: FrameInfo) => {
    const s = st.current
    const dt = s.lastTs ? Math.min(200, frame.timestamp - s.lastTs) : 33
    s.lastTs = frame.timestamp
    const f = frame.features
    const facing = f ? Math.abs(f.yaw) < CALIBRATION_MAX_YAW : true

    if (!s.baseline) {
      if (frame.faceCount === 1 && f && facing) {
        s.collector.add(f)
        s.calibElapsed += dt
        if (s.calibElapsed >= CALIBRATION_MS) {
          const b = s.collector.result()
          if (b && b.smileBlend > CALIBRATION_SMILE_LIMIT) {
            s.collector.reset()
            s.calibElapsed = 0
            setNotice('Looks like you were smiling - relax your face completely.')
          } else if (b) {
            s.baseline = b
            setNotice(null)
            setBaseline(b)
          }
        }
      }
    }

    let score: number
    if (s.baseline && f && frame.faceCount >= 1 && Math.abs(f.yaw) <= MAX_RELIABLE_YAW) {
      score = s.smoother.update(computeSmileScore(f, s.baseline), dt)
    } else {
      score = s.smoother.decay(dt)
    }
    s.peak = Math.max(s.peak, score)
    overlayColorRef.current = LEVEL_COLORS[s.baseline ? classifySmile(score, DIFFICULTIES.normal) : 'neutral']

    if (frame.timestamp - s.lastUi > 80) {
      s.lastUi = frame.timestamp
      setLive({ faceCount: frame.faceCount, score, peak: s.peak, quality: f ? trackingQuality(f) : 0, facing, features: f })
      if (!s.baseline) setCalibProgress(Math.min(1, s.calibElapsed / CALIBRATION_MS))
    }
  }, [])

  const cameraLive = webcam.status === 'active'
  const detector = useFaceDetection({ videoRef, canvasRef, active: cameraLive, onFrame, overlayColorRef })

  useEffect(() => {
    void webcam.start()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const recalibrate = () => {
    const s = st.current
    s.collector.reset()
    s.baseline = null
    s.smoother.reset()
    s.calibElapsed = 0
    s.peak = 0
    setBaseline(null)
    setCalibProgress(0)
    setNotice(null)
  }

  const resetPeak = () => {
    st.current.peak = 0
    setLive((l) => ({ ...l, peak: 0 }))
  }

  const exit = () => {
    webcam.stop()
    onExit()
  }

  const level = calibrated ? classifySmile(live.score, DIFFICULTIES.normal) : 'neutral'
  const pct = Math.round(live.score * 100)
  const tracking = cameraLive && detector.status === 'ready'

  let overlay: ReactNode = null
  if (webcam.status === 'error' && webcam.error) {
    overlay = (
      <Center>
        <TriangleAlert className="mx-auto mb-3 h-10 w-10 text-amber-300" />
        <h3 className="font-display text-xl font-bold text-white">{webcam.error.title}</h3>
        <p className="mx-auto mt-2 max-w-sm text-sm text-slate-300">{webcam.error.message}</p>
        <button className="btn-primary mt-5" onClick={() => void webcam.start()}>
          <RotateCcw size={16} /> Try again
        </button>
      </Center>
    )
  } else if (detector.status === 'error') {
    overlay = (
      <Center>
        <TriangleAlert className="mx-auto mb-3 h-10 w-10 text-amber-300" />
        <h3 className="font-display text-xl font-bold text-white">AI model failed to load</h3>
        <button className="btn-primary mt-5" onClick={() => void detector.retry()}>
          <RotateCcw size={16} /> Retry
        </button>
      </Center>
    )
  } else if (!tracking) {
    overlay = (
      <Center>
        <LoaderCircle className="mx-auto mb-3 h-10 w-10 animate-spin text-purple-300" />
        <h3 className="font-display text-lg font-bold text-white">{webcam.status === 'requesting' ? 'Waiting for camera permission...' : 'Loading face AI...'}</h3>
      </Center>
    )
  } else if (!calibrated) {
    overlay = (
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent p-6 pt-16 text-center">
        <ScanFace className="mx-auto mb-2 h-8 w-8 text-cyan-300" />
        <p className="font-display text-lg font-bold text-white">Calibrating your neutral face</p>
        <p className="mt-1 text-sm text-slate-300">
          {live.faceCount === 0 ? 'No face detected - move into frame.' : !live.facing ? 'Turn to face the camera straight on.' : 'Keep a relaxed, straight face.'}
        </p>
        {notice && <p className="mx-auto mt-2 max-w-xs rounded-xl bg-amber-500/15 px-3 py-1.5 text-xs text-amber-200">{notice}</p>}
        <div className="mx-auto mt-3 h-2 w-56 overflow-hidden rounded-full bg-white/10">
          <div className="h-full bg-gradient-to-r from-purple-500 to-cyan-400" style={{ width: `${calibProgress * 100}%` }} />
        </div>
      </div>
    )
  }

  const f = live.features
  const b = baseline
  const readouts: Array<[string, string]> =
    f && b
      ? [
          ['Smile muscles (AI)', `${Math.round(f.smileBlend * 100)}% (base ${Math.round(b.smileBlend * 100)}%)`],
          ['Mouth width', `${f.mouthWidth / b.mouthWidth >= 1 ? '+' : ''}${Math.round((f.mouthWidth / b.mouthWidth - 1) * 100)}% vs neutral`],
          ['Corner lift', `${((f.cornerLift - b.cornerLift) * 100).toFixed(1)}`],
          ['Cheek raise', `${Math.round(f.cheekSquint * 100)}%`],
          ['Jaw open', `${Math.round(f.jawOpen * 100)}%`],
          ['Head turn', `${Math.round(Math.abs(f.yaw) * 100)}%`],
        ]
      : []

  return (
    <div className="min-h-screen">
      <Navbar
        onLogoClick={exit}
        center={<span className="chip border-cyan-400/30 bg-cyan-500/10 text-cyan-200">Practice mode - no losing</span>}
        right={
          <>
            <SoundToggle on={soundOn} onToggle={onToggleSound} />
            <button className="icon-btn" onClick={exit} aria-label="Exit practice" title="Exit">
              <X size={18} />
            </button>
          </>
        }
      />
      <main className="mx-auto grid max-w-7xl gap-5 px-4 py-5 sm:px-6 lg:grid-cols-[1.15fr_1fr] lg:py-8">
        <section>
          <WebcamView videoRef={videoRef} canvasRef={canvasRef} faceCount={live.faceCount} quality={live.quality} level={level} tracking={tracking} cameraOn={cameraLive}>
            {overlay}
          </WebcamView>
        </section>

        <section className="space-y-4">
          <div className="glass p-5">
            <p className="label">Sensitivity test</p>
            <h1 className="mt-1 font-display text-2xl font-bold text-white">How easily do you crack?</h1>
            <p className="mt-1 text-sm text-slate-400">
              Try a tiny smirk, then a real smile, then talk or yawn. Watch which difficulty would have caught you. Nothing here counts.
            </p>

            <div className="mt-5 flex items-end justify-between">
              <span className="font-display text-6xl font-bold tabular-nums" style={{ color: calibrated ? LEVEL_COLORS[level] : '#64748b' }}>
                {calibrated ? pct : '--'}
                <span className="text-2xl text-slate-500">%</span>
              </span>
              <div className="text-right text-xs text-slate-400">
                Peak <span className="font-semibold text-white tabular-nums">{Math.round(live.peak * 100)}%</span>
                <button className="ml-2 underline hover:text-white" onClick={resetPeak}>
                  reset
                </button>
              </div>
            </div>

            {/* Meter with all three difficulty thresholds */}
            <div className="relative mt-3 h-5 overflow-visible rounded-full bg-white/5">
              <motion.div
                className="absolute inset-y-0 left-0 rounded-full"
                style={{ background: `linear-gradient(90deg, #22c55e, ${LEVEL_COLORS[level]})` }}
                animate={{ width: `${calibrated ? Math.max(1, pct) : 0}%` }}
                transition={{ type: 'tween', duration: 0.1 }}
              />
              <div className="absolute inset-y-0 w-0.5 bg-white/70" style={{ left: `${live.peak * 100}%` }} title="Peak" />
              {DIFFS.map((d) => (
                <div key={d} className="absolute -top-1 -bottom-1 w-0.5 bg-red-400" style={{ left: `${DIFFICULTIES[d].smileThreshold * 100}%` }} />
              ))}
            </div>
            <div className="relative mt-1 h-4 text-[10px] font-semibold text-red-300">
              {DIFFS.map((d) => (
                <span key={d} className="absolute -translate-x-1/2" style={{ left: `${DIFFICULTIES[d].smileThreshold * 100}%` }}>
                  {DIFFICULTIES[d].label}
                </span>
              ))}
            </div>

            <div className="mt-5 grid grid-cols-3 gap-2">
              {DIFFS.map((d) => {
                const caught = calibrated && live.score >= DIFFICULTIES[d].smileThreshold
                return (
                  <div
                    key={d}
                    className={`rounded-2xl border p-3 text-center transition ${caught ? 'border-red-400/50 bg-red-500/15' : 'border-white/10 bg-white/[0.03]'}`}
                  >
                    <p className="text-xs text-slate-400">{DIFFICULTIES[d].label}</p>
                    <p className={`mt-1 font-display font-bold ${caught ? 'text-red-300' : 'text-emerald-300'}`}>{caught ? 'Caught!' : 'Safe'}</p>
                    <p className="text-[10px] text-slate-500">after {(DIFFICULTIES[d].confirmMs / 1000).toFixed(2)}s</p>
                  </div>
                )
              })}
            </div>
          </div>

          {readouts.length > 0 && (
            <div className="glass p-5">
              <p className="label">What the AI sees</p>
              <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                {readouts.map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-2 border-b border-white/5 pb-1.5">
                    <dt className="text-slate-400">{k}</dt>
                    <dd className="font-semibold text-white tabular-nums">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}

          <div className="flex flex-col gap-3 sm:flex-row">
            <button className="btn-ghost flex-1" onClick={recalibrate} disabled={!tracking}>
              <RotateCcw size={16} /> Recalibrate
            </button>
            <button
              className="btn-primary flex-1"
              onClick={() => {
                webcam.stop()
                onPlay()
              }}
            >
              <Play size={16} fill="currentColor" /> I'm ready - play
            </button>
          </div>
        </section>
      </main>
    </div>
  )
}

function Center({ children }: { children: ReactNode }) {
  return <div className="absolute inset-0 grid place-items-center bg-ink/85 p-6 text-center backdrop-blur-sm">{children}</div>
}
