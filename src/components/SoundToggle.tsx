import { Volume2, VolumeX } from 'lucide-react'

export default function SoundToggle({ on, onToggle }: { on: boolean; onToggle: () => void }) {
  return (
    <button type="button" className="icon-btn" onClick={onToggle} aria-label={on ? 'Mute sounds' : 'Unmute sounds'} title={on ? 'Sound on' : 'Sound off'}>
      {on ? <Volume2 size={18} /> : <VolumeX size={18} />}
    </button>
  )
}
