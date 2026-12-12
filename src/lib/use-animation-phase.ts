import { useEffect, useState } from 'react'

/** One shared clock for the waves in a figure. Resume at the paused phase. */
export function useAnimationPhase(playing: boolean, periodMs: number) {
  const [phase, setPhase] = useState(0.65)
  useEffect(() => {
    if (!playing) return
    let last = performance.now()
    const turn = 2 * Math.PI
    const tick = (now: number) => {
      const advance = ((now - last) * turn) / periodMs
      setPhase((current) => (current + advance) % turn)
      last = now
      frame = requestAnimationFrame(tick)
    }
    let frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [playing, periodMs])
  return phase
}
