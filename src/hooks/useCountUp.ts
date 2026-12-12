import { useEffect, useState } from 'react'

const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Animates a number from 0 up to `target` with an ease-out curve. */
export function useCountUp(target: number, duration = 900): number {
  const [value, setValue] = useState(() => (calm() ? target : 0))

  useEffect(() => {
    let raf = 0
    const start = performance.now()
    const step = (now: number) => {
      const t = calm() ? 1 : Math.min(1, (now - start) / duration)
      setValue(target * (1 - Math.pow(1 - t, 3)))
      if (t < 1) raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [target, duration])

  return value
}
