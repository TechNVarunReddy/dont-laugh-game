import { useCallback, useEffect, useRef, useState } from 'react'

interface Callbacks {
  onTick?: (elapsedMs: number) => void
  onComplete?: () => void
}

const TICK_MS = 100

/**
 * Pausable countdown based on performance.now() (so it never drifts).
 * React state updates at 10 Hz; `getElapsed()` is always exact.
 */
export function useGameTimer(durationMs: number, callbacks: Callbacks) {
  const [elapsed, setElapsed] = useState(0)
  const [running, setRunning] = useState(false)
  const accRef = useRef(0)
  const startRef = useRef<number | null>(null)
  const intervalRef = useRef<number | null>(null)
  const cbRef = useRef(callbacks)
  const doneRef = useRef(false)

  useEffect(() => {
    cbRef.current = callbacks
  }, [callbacks])

  const getElapsed = useCallback(
    () => Math.min(durationMs, accRef.current + (startRef.current !== null ? performance.now() - startRef.current : 0)),
    [durationMs],
  )

  const clear = () => {
    if (intervalRef.current !== null) {
      window.clearInterval(intervalRef.current)
      intervalRef.current = null
    }
  }

  const tick = useCallback(() => {
    const e = getElapsed()
    setElapsed(e)
    if (e >= durationMs && !doneRef.current) {
      doneRef.current = true
      accRef.current = durationMs
      startRef.current = null
      clear()
      setRunning(false)
      cbRef.current.onComplete?.()
      return
    }
    cbRef.current.onTick?.(e)
  }, [durationMs, getElapsed])

  const begin = useCallback(() => {
    clear()
    startRef.current = performance.now()
    intervalRef.current = window.setInterval(tick, TICK_MS)
    setRunning(true)
  }, [tick])

  const start = useCallback(() => {
    accRef.current = 0
    doneRef.current = false
    setElapsed(0)
    begin()
  }, [begin])

  const pause = useCallback(() => {
    if (startRef.current === null) return
    accRef.current = getElapsed()
    startRef.current = null
    clear()
    setElapsed(accRef.current)
    setRunning(false)
  }, [getElapsed])

  const resume = useCallback(() => {
    if (startRef.current !== null || doneRef.current) return
    begin()
  }, [begin])

  useEffect(() => clear, [])

  return { elapsed, running, start, pause, resume, getElapsed }
}
