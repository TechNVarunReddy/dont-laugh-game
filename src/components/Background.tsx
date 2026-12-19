/** Ambient glowing background shared by all pages. */
export default function Background() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="bg-grid absolute inset-0" />
      <div className="absolute -top-40 -left-32 h-[520px] w-[520px] rounded-full bg-purple-600/25 blur-[120px]" />
      <div className="absolute top-1/3 -right-40 h-[480px] w-[480px] rounded-full bg-blue-600/20 blur-[120px]" />
      <div className="absolute -bottom-40 left-1/3 h-[420px] w-[420px] rounded-full bg-cyan-500/10 blur-[120px]" />
    </div>
  )
}
