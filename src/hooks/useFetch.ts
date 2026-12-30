import { useCallback, useEffect, useRef, useState } from 'react'
import { onRefresh } from '../services/connection'

interface Result<T> {
  key: string
  data: T | null
  error: string | null
}

/**
 * Runs an async loader and tracks loading/error state.
 * `loading` is derived: a result is only valid while its request key matches
 * the current deps+tick key, so re-renders never need a synchronous setState.
 */
export function useFetch<T>(loader: () => Promise<T>, deps: unknown[] = []) {
  const [tick, setTick] = useState(0)
  const key = `${JSON.stringify(deps)}:${tick}`
  const [result, setResult] = useState<Result<T>>({ key: '', data: null, error: null })

  // A refresh nobody asked for keeps what is on screen when it fails.
  const quiet = useRef(false)
  useEffect(
    () =>
      onRefresh(() => {
        quiet.current = true
        setTick((t) => t + 1)
      }),
    [],
  )

  useEffect(() => {
    let alive = true
    const keepOld = quiet.current
    quiet.current = false
    loader()
      .then((data) => {
        if (alive) setResult({ key, data, error: null })
      })
      .catch((e: unknown) => {
        if (!alive) return
        const error = e instanceof Error ? e.message : 'Xatolik yuz berdi'
        setResult((old) => (keepOld && old.data !== null ? { ...old, key } : { key, data: null, error }))
      })
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  const initialLoading = result.key !== key && result.data === null
  const isRefetching = result.key !== key && result.data !== null
  const reload = useCallback(() => setTick((t) => t + 1), [])

  const setData = useCallback((updater: (prev: T) => T) => {
    setResult((r) => (r.data === null ? r : { ...r, data: updater(r.data) }))
  }, [])

  return {
    data: result.data,
    loading: initialLoading,
    isRefetching,
    error: initialLoading ? null : result.error,
    reload,
    setData,
  }
}
