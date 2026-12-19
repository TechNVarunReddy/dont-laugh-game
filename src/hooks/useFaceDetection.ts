import { useCallback, useEffect, useRef, useState } from 'react'
import type { RefObject } from 'react'
import { DrawingUtils, FaceLandmarker, FilesetResolver } from '@mediapipe/tasks-vision'
import type { FaceLandmarkerResult } from '@mediapipe/tasks-vision'
import { DETECTION_FPS } from '../utils/gameConfig'
import { extractFeatures } from '../utils/smileDetection'
import type { FaceFeatures } from '../utils/smileDetection'

export type ModelStatus = 'loading' | 'ready' | 'error'

export interface FrameInfo {
  faceCount: number
  features: FaceFeatures | null
  /** performance.now() of this detection */
  timestamp: number
}

const BASE = import.meta.env.BASE_URL

/** Local assets first (works offline), then official CDNs as a fallback. */
const SOURCES = [
  { wasm: `${BASE}mediapipe/wasm`, model: `${BASE}models/face_landmarker.task` },
  {
    wasm: `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${__MP_VERSION__}/wasm`,
    model: 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task',
  },
]

async function createLandmarker(): Promise<FaceLandmarker> {
  let lastError: unknown = null
  for (const src of SOURCES) {
    let fileset
    try {
      fileset = await FilesetResolver.forVisionTasks(src.wasm)
    } catch (e) {
      lastError = e
      continue
    }
    for (const delegate of ['GPU', 'CPU'] as const) {
      try {
        return await FaceLandmarker.createFromOptions(fileset, {
          baseOptions: { modelAssetPath: src.model, delegate },
          runningMode: 'VIDEO',
          numFaces: 2, // 2 so we can warn when someone else is in frame
          outputFaceBlendshapes: true,
          outputFacialTransformationMatrixes: false,
          minFaceDetectionConfidence: 0.5,
          minFacePresenceConfidence: 0.5,
          minTrackingConfidence: 0.5,
        })
      } catch (e) {
        lastError = e
      }
    }
  }
  throw lastError ?? new Error('Unknown error')
}

function largestFaceIndex(result: FaceLandmarkerResult): number {
  let best = 0
  let bestSpan = -1
  result.faceLandmarks.forEach((lm, i) => {
    const span = Math.abs(lm[454].x - lm[234].x)
    if (span > bestSpan) {
      bestSpan = span
      best = i
    }
  })
  return best
}

interface Options {
  videoRef: RefObject<HTMLVideoElement | null>
  canvasRef: RefObject<HTMLCanvasElement | null>
  /** Run the detection loop only while true (camera live). */
  active: boolean
  onFrame: (frame: FrameInfo) => void
  /** Colour of the lip outline, updated by the caller without re-rendering. */
  overlayColorRef: RefObject<string>
}

/**
 * Loads MediaPipe Face Landmarker and runs it on the webcam video inside a
 * requestAnimationFrame loop. Per-frame results go to `onFrame` (a ref, so
 * no React re-render per frame). The model is closed on unmount.
 */
export function useFaceDetection({ videoRef, canvasRef, active, onFrame, overlayColorRef }: Options) {
  const [status, setStatus] = useState<ModelStatus>('loading')
  const [error, setError] = useState<string | null>(null)
  const landmarkerRef = useRef<FaceLandmarker | null>(null)
  const onFrameRef = useRef(onFrame)
  const loadIdRef = useRef(0)

  useEffect(() => {
    onFrameRef.current = onFrame
  }, [onFrame])

  const load = useCallback(async () => {
    const id = ++loadIdRef.current
    setStatus('loading')
    setError(null)
    try {
      const lm = await createLandmarker()
      if (id !== loadIdRef.current) {
        lm.close()
        return
      }
      landmarkerRef.current?.close()
      landmarkerRef.current = lm
      setStatus('ready')
    } catch (e) {
      if (id !== loadIdRef.current) return
      console.error('Face Landmarker failed to load', e)
      setError(e instanceof Error ? e.message : String(e))
      setStatus('error')
    }
  }, [])

  useEffect(() => {
    void load()
    return () => {
      loadIdRef.current++
      landmarkerRef.current?.close()
      landmarkerRef.current = null
    }
  }, [load])

  useEffect(() => {
    if (status !== 'ready' || !active) return
    let raf = 0
    let lastRun = 0
    let lastVideoTime = -1
    let drawer: DrawingUtils | null = null
    let ctx: CanvasRenderingContext2D | null = null
    const interval = 1000 / DETECTION_FPS

    const loop = () => {
      raf = requestAnimationFrame(loop)
      const video = videoRef.current
      const lm = landmarkerRef.current
      if (!video || !lm || video.readyState < 2 || video.videoWidth === 0) return
      const now = performance.now()
      if (now - lastRun < interval || video.currentTime === lastVideoTime) return
      lastRun = now
      lastVideoTime = video.currentTime

      let result: FaceLandmarkerResult
      try {
        result = lm.detectForVideo(video, now)
      } catch (e) {
        console.warn('detectForVideo failed', e)
        return
      }

      const faceCount = result.faceLandmarks.length
      let features: FaceFeatures | null = null
      const idx = faceCount > 0 ? largestFaceIndex(result) : 0
      if (faceCount > 0) {
        features = extractFeatures(
          result.faceLandmarks[idx],
          result.faceBlendshapes?.[idx]?.categories,
          video.videoWidth / video.videoHeight,
        )
      }

      // Draw tracking overlay straight onto the canvas (no React state).
      const canvas = canvasRef.current
      if (canvas) {
        if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
          canvas.width = video.videoWidth
          canvas.height = video.videoHeight
          ctx = null
        }
        if (!ctx) {
          ctx = canvas.getContext('2d')
          drawer = ctx ? new DrawingUtils(ctx) : null
        }
        if (ctx && drawer) {
          ctx.clearRect(0, 0, canvas.width, canvas.height)
          result.faceLandmarks.forEach((landmarks, i) => {
            const primary = i === idx
            const color = primary ? overlayColorRef.current : '#94a3b8'
            drawer!.drawConnectors(landmarks, FaceLandmarker.FACE_LANDMARKS_FACE_OVAL, {
              color: primary ? 'rgba(168,85,247,0.55)' : 'rgba(148,163,184,0.4)',
              lineWidth: 1.5,
            })
            drawer!.drawConnectors(landmarks, FaceLandmarker.FACE_LANDMARKS_LEFT_EYE, { color: 'rgba(96,165,250,0.85)', lineWidth: 1.5 })
            drawer!.drawConnectors(landmarks, FaceLandmarker.FACE_LANDMARKS_RIGHT_EYE, { color: 'rgba(96,165,250,0.85)', lineWidth: 1.5 })
            drawer!.drawConnectors(landmarks, FaceLandmarker.FACE_LANDMARKS_LIPS, { color, lineWidth: 2.5 })
          })
        }
      }

      onFrameRef.current({ faceCount, features, timestamp: now })
    }
    raf = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(raf)
      const canvas = canvasRef.current
      canvas?.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height)
    }
  }, [status, active, videoRef, canvasRef, overlayColorRef])

  return { status, error, retry: load }
}
