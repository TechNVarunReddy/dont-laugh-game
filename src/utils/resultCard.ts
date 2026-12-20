import { DIFFICULTIES, formatTime, GAME_TYPES } from './gameConfig'
import type { GameResult } from './gameConfig'
import { analyse } from './report'

/** Draws a shareable 1080x1350 PNG result card (no webcam imagery). */
export async function renderResultCard(result: GameResult): Promise<Blob> {
  const W = 1080
  const H = 1350
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const ctx = c.getContext('2d')!
  const won = result.outcome === 'win'
  const cfg = DIFFICULTIES[result.settings.difficulty]
  const a = analyse(result, cfg)
  await document.fonts?.ready

  // Background
  ctx.fillStyle = '#09090f'
  ctx.fillRect(0, 0, W, H)
  const glow = (x: number, y: number, r: number, col: string) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, col)
    g.addColorStop(1, 'rgba(9,9,15,0)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, W, H)
  }
  glow(150, 150, 650, 'rgba(147,51,234,0.45)')
  glow(950, 1100, 650, 'rgba(37,99,235,0.35)')

  const display = '"Space Grotesk", Inter, system-ui, sans-serif'
  const body = 'Inter, system-ui, sans-serif'
  ctx.textAlign = 'center'

  ctx.fillStyle = 'rgba(255,255,255,0.6)'
  ctx.font = `600 34px ${body}`
  ctx.fillText(`DON'T LAUGH · ${GAME_TYPES[result.settings.gameType].label.toUpperCase()}`, W / 2, 120)

  ctx.font = '170px system-ui, "Apple Color Emoji", "Segoe UI Emoji", sans-serif'
  ctx.fillText(won ? '🏆' : '😂', W / 2, 330)

  const grad = ctx.createLinearGradient(200, 0, 880, 0)
  grad.addColorStop(0, '#e879f9')
  grad.addColorStop(0.5, '#a78bfa')
  grad.addColorStop(1, '#38bdf8')
  ctx.fillStyle = grad
  ctx.font = `700 110px ${display}`
  ctx.fillText(won ? 'SURVIVED' : 'I LAUGHED', W / 2, 480)

  ctx.fillStyle = '#ffffff'
  ctx.font = `700 190px ${display}`
  ctx.fillText(formatTime(result.survivedMs), W / 2, 700)
  ctx.fillStyle = 'rgba(255,255,255,0.6)'
  ctx.font = `500 38px ${body}`
  ctx.fillText(won ? 'without smiling' : 'before my face betrayed me', W / 2, 770)

  // Stat pills
  const stats: Array<[string, string]> = [
    ['Difficulty', cfg.label],
    ['Score', result.score.toLocaleString()],
    ['Grade', a.grade],
  ]
  const pw = 290
  const gap = 30
  const x0 = (W - (pw * 3 + gap * 2)) / 2
  stats.forEach(([label, value], i) => {
    const x = x0 + i * (pw + gap)
    ctx.fillStyle = 'rgba(255,255,255,0.06)'
    ctx.beginPath()
    ctx.roundRect(x, 850, pw, 170, 32)
    ctx.fill()
    ctx.strokeStyle = 'rgba(255,255,255,0.12)'
    ctx.lineWidth = 2
    ctx.stroke()
    ctx.fillStyle = 'rgba(255,255,255,0.55)'
    ctx.font = `600 28px ${body}`
    ctx.fillText(label, x + pw / 2, 905)
    ctx.fillStyle = '#fff'
    ctx.font = `700 64px ${display}`
    ctx.fillText(value, x + pw / 2, 985)
  })

  // Mini timeline
  const tl = result.timeline
  if (tl.length > 1) {
    const cx = 120
    const cw = W - 240
    const cy = 1080
    const ch = 120
    const span = Math.max(1000, result.survivedMs)
    ctx.strokeStyle = 'rgba(248,113,113,0.6)'
    ctx.setLineDash([10, 10])
    ctx.beginPath()
    ctx.moveTo(cx, cy + ch - cfg.smileThreshold * ch)
    ctx.lineTo(cx + cw, cy + ch - cfg.smileThreshold * ch)
    ctx.stroke()
    ctx.setLineDash([])
    ctx.strokeStyle = '#c4b5fd'
    ctx.lineWidth = 5
    ctx.lineJoin = 'round'
    ctx.beginPath()
    tl.forEach((p, i) => {
      const px = cx + (p.t / span) * cw
      const py = cy + ch - p.s * ch
      if (i) ctx.lineTo(px, py)
      else ctx.moveTo(px, py)
    })
    ctx.stroke()
  }

  ctx.fillStyle = 'rgba(255,255,255,0.75)'
  ctx.font = `600 40px ${body}`
  ctx.fillText(`${result.player || 'I'} - can you beat this?`, W / 2, 1290)

  return new Promise((resolve, reject) => c.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not create image'))), 'image/png'))
}
