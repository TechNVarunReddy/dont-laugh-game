/**
 * Tiny synthesized sound effects with the Web Audio API - no audio files.
 * The AudioContext is only created on the first sound, which always follows
 * a user click, so nothing ever autoplays.
 */
type Wave = OscillatorType

class SoundEngine {
  private ctx: AudioContext | null = null
  enabled = true

  private context(): AudioContext | null {
    if (!this.enabled) return null
    if (!this.ctx) {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!Ctor) return null
      this.ctx = new Ctor()
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume()
    return this.ctx
  }

  /** Call from a click handler so browsers allow audio later. */
  unlock() {
    this.context()
  }

  private tone(freq: number, start: number, dur: number, type: Wave = 'sine', gain = 0.18, slideTo?: number) {
    const ctx = this.context()
    if (!ctx) return
    const t0 = ctx.currentTime + start
    const osc = ctx.createOscillator()
    const g = ctx.createGain()
    osc.type = type
    osc.frequency.setValueAtTime(freq, t0)
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur)
    g.gain.setValueAtTime(0.0001, t0)
    g.gain.exponentialRampToValueAtTime(gain, t0 + 0.015)
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
    osc.connect(g).connect(ctx.destination)
    osc.start(t0)
    osc.stop(t0 + dur + 0.05)
  }

  /** Filtered white-noise burst (drums, cymbals, breath). */
  private noise(start: number, dur: number, filterFreq: number, gain = 0.2, type: BiquadFilterType = 'highpass') {
    const ctx = this.context()
    if (!ctx) return
    const t0 = ctx.currentTime + start
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur))
    const buf = ctx.createBuffer(1, len, ctx.sampleRate)
    const data = buf.getChannelData(0)
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1
    const src = ctx.createBufferSource()
    src.buffer = buf
    const filter = ctx.createBiquadFilter()
    filter.type = type
    filter.frequency.value = filterFreq
    const g = ctx.createGain()
    g.gain.setValueAtTime(gain, t0)
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
    src.connect(filter).connect(g).connect(ctx.destination)
    src.start(t0)
    src.stop(t0 + dur + 0.02)
  }

  /** "Ba-dum-tss" when a punchline lands. */
  rimshot() {
    this.tone(180, 0, 0.12, 'sine', 0.22, 90)
    this.tone(150, 0.14, 0.14, 'sine', 0.22, 70)
    this.noise(0.3, 0.5, 6000, 0.12)
  }

  /** Low double-thump, used in the final seconds and when a smile is building. */
  heartbeat() {
    this.tone(70, 0, 0.12, 'sine', 0.3, 45)
    this.tone(65, 0.18, 0.14, 'sine', 0.24, 40)
  }

  /** Cheesy synthesized sitcom laugh: a crowd of "ha" bursts. */
  laughTrack() {
    for (let v = 0; v < 5; v++) {
      const base = 220 + v * 70 + Math.random() * 40
      const offset = v * 0.05 + Math.random() * 0.08
      for (let i = 0; i < 6; i++) {
        const t = offset + i * (0.17 + Math.random() * 0.04)
        const f = base * (1 - i * 0.03)
        this.tone(f, t, 0.12, 'sawtooth', 0.035, f * 0.85)
        this.noise(t, 0.1, 1200, 0.025, 'bandpass')
      }
    }
  }

  countdown() {
    this.tone(660, 0, 0.16, 'square', 0.08)
  }

  start() {
    this.tone(523, 0, 0.12, 'triangle')
    this.tone(784, 0.1, 0.12, 'triangle')
    this.tone(1047, 0.2, 0.3, 'triangle')
  }

  joke() {
    this.tone(400, 0, 0.12, 'sine', 0.14, 900)
    this.tone(1200, 0.1, 0.08, 'sine', 0.08)
  }

  smileWarning() {
    this.tone(220, 0, 0.18, 'sawtooth', 0.07)
    this.tone(180, 0.12, 0.2, 'sawtooth', 0.07)
  }

  lose() {
    this.laughTrack()
    // Sad trombone after the laughs: "wah wah wah wahhh"
    const notes = [392, 370, 349, 330]
    notes.forEach((f, i) => this.tone(f, 1.25 + i * 0.32, i === 3 ? 0.9 : 0.3, 'sawtooth', 0.09, i === 3 ? 290 : undefined))
  }

  win() {
    const notes = [523, 659, 784, 1047, 784, 1047]
    notes.forEach((f, i) => this.tone(f, i * 0.11, i === notes.length - 1 ? 0.6 : 0.14, 'triangle', 0.16))
  }

  click() {
    this.tone(880, 0, 0.05, 'sine', 0.06)
  }
}

export const sound = new SoundEngine()
