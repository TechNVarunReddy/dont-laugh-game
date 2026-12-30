/**
 * Smile detection from MediaPipe Face Landmarker output.
 *
 * We combine two independent signals:
 *  1. MediaPipe's own blendshape coefficients (mouthSmileLeft/Right, cheekSquint) -
 *     a learned estimate of how much the smile muscles are engaged.
 *  2. Geometry from the 478 facial landmarks - mouth width relative to eye
 *     distance and how far the mouth corners lift above the lip centre, both
 *     measured in a head-roll-corrected frame.
 *
 * Every signal is compared to a personal baseline captured while the player
 * holds a neutral face, so people with naturally wide mouths or upturned
 * corners are not penalised. The raw score is then smoothed over time.
 *
 * This is a SMILE detector. It does not detect laughter as sound, and a
 * determined poker face with a silent belly laugh can still beat it.
 */
import type { Category, NormalizedLandmark } from '@mediapipe/tasks-vision'
import type { DifficultyConfig } from './gameConfig'

// Landmark indices (MediaPipe canonical face mesh)
const MOUTH_LEFT = 61
const MOUTH_RIGHT = 291
const UPPER_LIP_INNER = 13
const LOWER_LIP_INNER = 14
const EYE_OUTER_LEFT = 33
const EYE_OUTER_RIGHT = 263
const NOSE_TIP = 1
const FACE_EDGE_LEFT = 234
const FACE_EDGE_RIGHT = 454

export interface FaceFeatures {
  /** Mean of mouthSmileLeft/Right blendshapes (0..1). */
  smileBlend: number
  /** Mean of cheekSquintLeft/Right blendshapes (0..1). */
  cheekSquint: number
  /** jawOpen blendshape (0..1) - high when talking or mouth open. */
  jawOpen: number
  /** Mouth corner distance / outer-eye distance. */
  mouthWidth: number
  /** How far the mouth corners sit above the lip centre, / eye distance. */
  cornerLift: number
  /** Head yaw estimate: 0 = facing camera, +-1 = fully side-on. */
  yaw: number
  /** Inter-ocular distance as a fraction of frame width (face size). */
  faceSize: number
}

export interface Baseline {
  smileBlend: number
  cheekSquint: number
  mouthWidth: number
  cornerLift: number
}

export type SmileLevel = 'neutral' | 'possible' | 'smile'

interface P2 { x: number; y: number }

function blend(categories: Category[] | undefined, name: string): number {
  if (!categories) return 0
  for (const c of categories) if (c.categoryName === name) return c.score
  return 0
}

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v)

/**
 * Extract smile-relevant features from one face.
 * @param aspect video width / height, so x and y distances are comparable.
 */
export function extractFeatures(
  landmarks: NormalizedLandmark[],
  categories: Category[] | undefined,
  aspect: number,
): FaceFeatures {
  const p = (i: number): P2 => ({ x: landmarks[i].x * aspect, y: landmarks[i].y })

  const eL = p(EYE_OUTER_LEFT)
  const eR = p(EYE_OUTER_RIGHT)
  const eyeDx = eR.x - eL.x
  const eyeDy = eR.y - eL.y
  const eyeDist = Math.hypot(eyeDx, eyeDy) || 1e-6

  // Rotate into a frame where the eye line is horizontal (removes head roll).
  const angle = Math.atan2(eyeDy, eyeDx)
  const cos = Math.cos(-angle)
  const sin = Math.sin(-angle)
  const rot = (q: P2): P2 => ({ x: q.x * cos - q.y * sin, y: q.x * sin + q.y * cos })

  const mL = rot(p(MOUTH_LEFT))
  const mR = rot(p(MOUTH_RIGHT))
  const up = rot(p(UPPER_LIP_INNER))
  const lo = rot(p(LOWER_LIP_INNER))

  const mouthWidth = Math.hypot(mR.x - mL.x, mR.y - mL.y) / eyeDist
  const lipCentreY = (up.y + lo.y) / 2
  const cornerY = (mL.y + mR.y) / 2
  // y grows downward, so corners ABOVE the lip centre give a positive lift.
  const cornerLift = (lipCentreY - cornerY) / eyeDist

  const nose = p(NOSE_TIP)
  const fl = p(FACE_EDGE_LEFT)
  const fr = p(FACE_EDGE_RIGHT)
  const span = fr.x - fl.x
  const yaw = span !== 0 ? ((nose.x - fl.x) / span - 0.5) * 2 : 0

  return {
    smileBlend: (blend(categories, 'mouthSmileLeft') + blend(categories, 'mouthSmileRight')) / 2,
    cheekSquint: (blend(categories, 'cheekSquintLeft') + blend(categories, 'cheekSquintRight')) / 2,
    jawOpen: blend(categories, 'jawOpen'),
    mouthWidth,
    cornerLift,
    yaw,
    faceSize: eyeDist / aspect,
  }
}

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b)
  const m = s.length >> 1
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
}

/** Collects neutral-face samples and produces a robust (median) baseline. */
export class BaselineCollector {
  private samples: FaceFeatures[] = []

  add(f: FaceFeatures) {
    this.samples.push(f)
  }

  get count() {
    return this.samples.length
  }

  reset() {
    this.samples = []
  }

  result(): Baseline | null {
    if (this.samples.length < 10) return null
    return {
      smileBlend: median(this.samples.map((s) => s.smileBlend)),
      cheekSquint: median(this.samples.map((s) => s.cheekSquint)),
      mouthWidth: median(this.samples.map((s) => s.mouthWidth)),
      cornerLift: median(this.samples.map((s) => s.cornerLift)),
    }
  }
}

/** Baseline smile blend above this means the player was smiling during calibration. */
export const CALIBRATION_SMILE_LIMIT = 0.45

/**
 * Raw (unsmoothed) smile score in 0..1 relative to the player's baseline.
 */
export function computeSmileScore(f: FaceFeatures, b: Baseline): number {
  // 1. Learned smile coefficient, normalised to the headroom above baseline.
  const blendDelta = clamp01((f.smileBlend - b.smileBlend) / Math.max(0.35, 0.9 - b.smileBlend))
  // 2. Mouth widening: a real smile stretches the mouth ~10-25%.
  const widthDelta = clamp01((f.mouthWidth / b.mouthWidth - 1) / 0.16)
  // 3. Corner lift relative to lip centre.
  const liftDelta = clamp01((f.cornerLift - b.cornerLift) / 0.07)
  // 4. Cheeks raise in a genuine (Duchenne) smile.
  const cheekDelta = clamp01((f.cheekSquint - b.cheekSquint) / 0.35)

  let geometric = 0.6 * widthDelta + 0.4 * liftDelta

  // Talking / yawning moves the lips a lot without engaging smile muscles.
  // When the learned smile signal is low, trust the geometry much less, and
  // discount it further while the jaw is open.
  if (blendDelta < 0.15) geometric *= 0.4
  if (f.jawOpen > 0.25 && blendDelta < 0.3) geometric *= 0.5

  return clamp01(0.6 * blendDelta + 0.28 * geometric + 0.12 * cheekDelta)
}

/** Head turned too far for reliable mouth geometry. */
export const MAX_RELIABLE_YAW = 0.55

/**
 * Time-based exponential smoothing. Rising is slightly slower than falling
 * so single noisy frames cannot trigger a smile, but a relaxed face clears fast.
 */
export class SmileSmoother {
  value = 0
  private readonly riseTau: number
  private readonly fallTau: number

  constructor(riseTau = 140, fallTau = 110) {
    this.riseTau = riseTau
    this.fallTau = fallTau
  }

  update(raw: number, dtMs: number): number {
    const tau = raw > this.value ? this.riseTau : this.fallTau
    const a = 1 - Math.exp(-Math.max(0, dtMs) / tau)
    this.value += (raw - this.value) * a
    return this.value
  }

  /** Decay toward zero when there is no usable measurement. */
  decay(dtMs: number): number {
    return this.update(0, dtMs * 0.5)
  }

  reset() {
    this.value = 0
  }
}

export function classifySmile(score: number, cfg: DifficultyConfig): SmileLevel {
  if (score >= cfg.smileThreshold) return 'smile'
  if (score >= cfg.warnThreshold) return 'possible'
  return 'neutral'
}

/**
 * Rough tracking-quality estimate (0..1) from head pose and face size.
 * MediaPipe's Face Landmarker does not expose a per-frame confidence score,
 * so this tells the player how favourable their framing is.
 */
export function trackingQuality(f: FaceFeatures): number {
  const yawPenalty = clamp01(1 - Math.abs(f.yaw) / 0.8)
  // Ideal: eye distance ~ 12-30% of frame width.
  const size = f.faceSize
  const sizeScore = size < 0.06 ? size / 0.06 : size > 0.4 ? clamp01(1 - (size - 0.4) / 0.3) : 1
  return clamp01(0.55 * yawPenalty + 0.45 * sizeScore)
}

export const LEVEL_COLORS: Record<SmileLevel, string> = {
  neutral: '#22c55e',
  possible: '#facc15',
  smile: '#ef4444',
}
