import { useEffect, useSyncExternalStore } from 'react'
import * as api from '../services/api'
import { onRefresh } from '../services/connection'
import type { Schedule } from '../types'

// The timetable changes rarely and several pages need it at once, so it is kept for the session.

interface State {
  data: Schedule | null
  error: string | null
}

const FRESH_MS = 5 * 60_000

let state: State = { data: null, error: null }
let loadedAt = 0
let loading = false
const listeners = new Set<() => void>()

function write(next: State) {
  state = next
  listeners.forEach((fn) => fn())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function loadSchedule(): void {
  if (loading) return
  loading = true
  api
    .getSchedule()
    .then((data) => {
      loadedAt = Date.now()
      write({ data, error: null })
    })
    .catch((e: unknown) => write({ ...state, error: e instanceof Error ? e.message : 'Jadvalni yuklab bo‘lmadi' }))
    .finally(() => {
      loading = false
    })
}

/** A change shown before the server confirms it. */
export function updateSchedule(change: (schedule: Schedule) => Schedule): void {
  if (state.data) write({ data: change(state.data), error: null })
}

/** The timetable if it has been loaded already. */
export function knownSchedule(): Schedule | null {
  return state.data
}

export function useSchedule(): State {
  const current = useSyncExternalStore(subscribe, () => state)
  useEffect(() => {
    if (Date.now() - loadedAt > FRESH_MS) loadSchedule()
    return onRefresh(loadSchedule)
  }, [])
  return current
}
