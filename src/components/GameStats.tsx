import { Laugh, MessageSquareText, TriangleAlert, Zap } from 'lucide-react'

interface Props {
  progress: number
  points: number
  smileDetections: number
  smileWarnings: number
  contentShown: number
  contentLabel: string
}

/** Bottom bar: survival progress + live counters. */
export default function GameStats({ progress, points, smileDetections, smileWarnings, contentShown, contentLabel }: Props) {
  const items = [
    { icon: Zap, label: 'Score', value: points.toLocaleString(), color: 'text-purple-300' },
    { icon: Laugh, label: 'Smiles detected', value: smileDetections, color: 'text-red-300' },
    { icon: TriangleAlert, label: 'Warnings', value: smileWarnings, color: 'text-yellow-300' },
    { icon: MessageSquareText, label: contentLabel, value: contentShown, color: 'text-sky-300' },
  ]
  return (
    <div className="glass p-4 sm:p-5">
      <div className="mb-2 flex items-center justify-between text-xs font-semibold tracking-wider text-slate-400 uppercase">
        <span>Survival progress</span>
        <span className="text-white tabular-nums">{Math.floor(progress * 100)}%</span>
      </div>
      <div className="h-3 overflow-hidden rounded-full bg-white/5">
        <div
          className="h-full rounded-full bg-gradient-to-r from-purple-600 via-blue-500 to-cyan-400 shadow-[0_0_20px_rgba(139,92,246,0.7)] transition-[width] duration-100"
          style={{ width: `${progress * 100}%` }}
        />
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {items.map(({ icon: Icon, label, value, color }) => (
          <div key={label} className="rounded-2xl border border-white/5 bg-white/[0.03] px-3 py-2.5">
            <div className={`flex items-center gap-1.5 text-[11px] font-medium text-slate-400`}>
              <Icon size={13} className={color} /> {label}
            </div>
            <p className="mt-0.5 font-display text-xl font-bold text-white tabular-nums">{value}</p>
          </div>
        ))}
      </div>
    </div>
  )
}
