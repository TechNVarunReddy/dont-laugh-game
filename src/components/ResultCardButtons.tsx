import { useState } from 'react'
import { Download, ImageIcon } from 'lucide-react'
import type { GameResult } from '../utils/gameConfig'
import { renderResultCard } from '../utils/resultCard'

/** Save (or share on phones) a PNG card of this result. */
export default function ResultCardButtons({ result }: { result: GameResult }) {
  const [busy, setBusy] = useState(false)
  const [preview, setPreview] = useState<string | null>(null)

  const make = async () => {
    setBusy(true)
    try {
      const blob = await renderResultCard(result)
      const file = new File([blob], `dont-laugh-${Date.now()}.png`, { type: 'image/png' })
      if (navigator.canShare?.({ files: [file] }) && /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent)) {
        await navigator.share({ files: [file], title: "DON'T LAUGH result" }).catch(() => undefined)
      } else {
        const url = URL.createObjectURL(blob)
        setPreview((old) => {
          if (old) URL.revokeObjectURL(old)
          return url
        })
        const a = document.createElement('a')
        a.href = url
        a.download = file.name
        document.body.appendChild(a)
        a.click()
        a.remove()
      }
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <button className="btn-ghost w-full sm:w-auto" onClick={() => void make()} disabled={busy}>
        {busy ? <ImageIcon size={16} className="animate-pulse" /> : <Download size={16} />} Save result card
      </button>
      {preview && <img src={preview} alt="Your result card" className="mx-auto mt-4 w-48 rounded-2xl border border-white/10 shadow-2xl" />}
    </div>
  )
}
