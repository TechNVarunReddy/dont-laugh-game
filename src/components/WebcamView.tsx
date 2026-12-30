import type { ReactNode, RefObject } from 'react'
import { ScanFace, Users, UserX } from 'lucide-react'
import type { SmileLevel } from '../utils/smileDetection'
import { LEVEL_COLORS } from '../utils/smileDetection'

interface Props {
  videoRef: RefObject<HTMLVideoElement | null>
  canvasRef: RefObject<HTMLCanvasElement | null>
  faceCount: number
  quality: number
  level: SmileLevel
  tracking: boolean
  cameraOn: boolean
  /** Overlay content (loading, calibration, countdown, pause...). */
  children?: ReactNode
}

/** Live mirrored webcam feed with landmark overlay and tracking chips. */
export default function WebcamView({ videoRef, canvasRef, faceCount, quality, level, tracking, cameraOn, children }: Props) {
  const ring = tracking && faceCount === 1 ? LEVEL_COLORS[level] : 'rgba(255,255,255,0.08)'
  return (
    <div
      className="relative aspect-[4/3] w-full overflow-hidden rounded-3xl border-2 bg-black/60 transition-[border-color,box-shadow] duration-200"
      style={{ borderColor: ring, boxShadow: tracking && faceCount === 1 ? `0 0 40px -8px ${ring}` : undefined }}
    >
      <video ref={videoRef} className="mirror absolute inset-0 h-full w-full object-cover" playsInline muted autoPlay />
      <canvas ref={canvasRef} className="mirror pointer-events-none absolute inset-0 h-full w-full object-cover" />

      {!cameraOn && <div className="absolute inset-0 bg-ink" />}

      {/* Status chips */}
      {cameraOn && tracking && (
        <div className="absolute top-3 left-3 flex flex-wrap gap-2">
          {faceCount === 1 && (
            <span className="chip border-emerald-400/30 bg-emerald-500/15 text-emerald-200 backdrop-blur">
              <ScanFace size={14} /> Face tracked
            </span>
          )}
          {faceCount === 0 && (
            <span className="chip border-amber-400/30 bg-amber-500/15 text-amber-200 backdrop-blur">
              <UserX size={14} /> No face detected
            </span>
          )}
          {faceCount > 1 && (
            <span className="chip border-orange-400/30 bg-orange-500/15 text-orange-200 backdrop-blur">
              <Users size={14} /> {faceCount} faces - one player only
            </span>
          )}
        </div>
      )}
      {cameraOn && tracking && faceCount >= 1 && (
        <div className="absolute top-3 right-3 rounded-xl border border-white/10 bg-black/50 px-3 py-2 backdrop-blur">
          <p className="text-[10px] font-semibold tracking-widest text-slate-400 uppercase">Tracking quality</p>
          <div className="mt-1 flex items-center gap-2">
            <div className="h-1.5 w-20 overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-gradient-to-r from-purple-500 to-cyan-400 transition-[width] duration-200"
                style={{ width: `${Math.round(quality * 100)}%` }}
              />
            </div>
            <span className="text-xs font-semibold text-white tabular-nums">{Math.round(quality * 100)}%</span>
          </div>
        </div>
      )}

      {/* Corner brackets for that scanner vibe */}
      {['top-3 left-3 border-t-2 border-l-2', 'top-3 right-3 border-t-2 border-r-2', 'bottom-3 left-3 border-b-2 border-l-2', 'bottom-3 right-3 border-b-2 border-r-2'].map(
        (c) => (
          <span key={c} className={`pointer-events-none absolute h-6 w-6 rounded-sm border-purple-400/50 ${c}`} />
        ),
      )}

      {children}
    </div>
  )
}
