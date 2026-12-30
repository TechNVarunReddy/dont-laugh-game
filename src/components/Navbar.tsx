import type { ReactNode } from 'react'
import Logo from './Logo'

interface Props {
  center?: ReactNode
  right?: ReactNode
  onLogoClick?: () => void
}

export default function Navbar({ center, right, onLogoClick }: Props) {
  return (
    <header className="sticky top-0 z-30 border-b border-white/5 bg-ink/70 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
        <button type="button" onClick={onLogoClick} className="shrink-0 rounded-xl" aria-label="Home">
          <Logo />
        </button>
        {center && <div className="hidden min-w-0 items-center gap-2 md:flex">{center}</div>}
        <div className="flex items-center gap-2">{right}</div>
      </div>
    </header>
  )
}
