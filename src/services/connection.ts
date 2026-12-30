// Is the server reachable? `waking`: it answers slowly or is starting up; `offline`: it cannot be reached at all.
export type Connection = 'online' | 'waking' | 'offline'

const CHECK_MS = 8_000
/** A page left in the background longer than this is refreshed when it is opened again */
const AWAY_MS = 5 * 60_000

let state: Connection = 'online'
let healthUrl = ''
let timer: ReturnType<typeof setTimeout> | undefined
const listeners = new Set<() => void>()
const refreshers = new Set<() => void>()

export const connection = () => state

export function subscribeConnection(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** Called when what is on screen may be out of date: the connection is back, or the app is opened again. */
export function onRefresh(listener: () => void): () => void {
  refreshers.add(listener)
  return () => {
    refreshers.delete(listener)
  }
}

let refreshTimer: ReturnType<typeof setTimeout> | undefined
export function askRefresh(): void {
  clearTimeout(refreshTimer)
  refreshTimer = setTimeout(() => refreshers.forEach((fn) => fn()), 200)
}

export function setConnection(next: Connection): void {
  if (next === 'online') clearTimeout(timer)
  if (next === state) return
  const back = next === 'online' && state === 'offline'
  state = next
  listeners.forEach((fn) => fn())
  if (back) askRefresh()
}

/** Asks the server until it answers. */
async function check(): Promise<void> {
  clearTimeout(timer)
  try {
    const res = await fetch(healthUrl, { cache: 'no-store' })
    const health: { database?: string } | null = res.ok ? await res.json() : null
    if (health?.database === 'connected') {
      const failed = state !== 'online'
      setConnection('online')
      if (failed) askRefresh()
      return
    }
    setConnection('waking')
  } catch {
    setConnection('offline')
  }
  timer = setTimeout(check, CHECK_MS)
}

/** A request could not get through: say so and keep looking for the server. */
export function reportFailure(kind: 'waking' | 'offline'): void {
  setConnection(kind)
  clearTimeout(timer)
  timer = setTimeout(check, CHECK_MS)
}

export function watchConnection(url: string): void {
  healthUrl = url
  window.addEventListener('online', check)
  window.addEventListener('offline', () => reportFailure('offline'))
  let leftAt = 0
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      leftAt = Date.now()
      return
    }
    if (state !== 'online') check()
    else if (leftAt && Date.now() - leftAt > AWAY_MS) askRefresh()
  })
}
