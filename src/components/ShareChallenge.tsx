import { useState } from 'react'
import { Check, Share2 } from 'lucide-react'
import { buildChallengeUrl } from '../utils/storage'
import type { Challenge } from '../utils/storage'
import { DIFFICULTIES, formatTime } from '../utils/gameConfig'

/** Builds a challenge link (score encoded in the URL) and shares/copies it. */
export default function ShareChallenge({ challenge, className = 'btn-ghost' }: { challenge: Challenge; className?: string }) {
  const [state, setState] = useState<'idle' | 'copied' | 'error'>('idle')

  const share = async () => {
    const url = buildChallengeUrl(challenge)
    const text = `I ${challenge.won ? 'survived' : 'lasted'} ${formatTime(challenge.survivedMs)} without smiling on ${DIFFICULTIES[challenge.difficulty].label} in DON'T LAUGH. Think you can beat me?`
    try {
      if (navigator.share && /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent)) {
        await navigator.share({ title: "DON'T LAUGH challenge", text, url })
        return
      }
      await navigator.clipboard.writeText(`${text} ${url}`)
      setState('copied')
    } catch (e) {
      if ((e as Error).name === 'AbortError') return
      // Fallback for browsers without clipboard permission
      window.prompt('Copy this challenge link:', url)
      setState('error')
    }
    window.setTimeout(() => setState('idle'), 2500)
  }

  return (
    <button type="button" onClick={() => void share()} className={className}>
      {state === 'copied' ? <Check size={16} /> : <Share2 size={16} />}
      {state === 'copied' ? 'Link copied!' : 'Challenge a friend'}
    </button>
  )
}
