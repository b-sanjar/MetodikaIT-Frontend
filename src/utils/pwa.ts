import { isIOS, isStandalone } from './saveFile'

// Installing the app, and moving to a new version of it.

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

/**
 * How this browser installs the app: `prompt` shows its own window, the others need a few steps by hand,
 * `browser` means it has to be opened in a real browser first (Telegram's built-in one cannot install).
 */
export type InstallWay = 'prompt' | 'ios' | 'android' | 'browser' | null

interface PwaState {
  install: InstallWay
  /** A newer version is ready to take over */
  update: boolean
}

const UPDATE_CHECK_MS = 30 * 60_000

const isAndroid = /Android/.test(navigator.userAgent)
const inAppBrowser = (isIOS && !/Safari\//.test(navigator.userAgent)) || (isAndroid && /; wv\)/.test(navigator.userAgent))
/** Android browsers that install only from their own menu */
const byMenu = isAndroid && /Firefox\//.test(navigator.userAgent)

let promptEvent: InstallPromptEvent | null = null
let state: PwaState = {
  install: isStandalone() ? null : inAppBrowser ? 'browser' : isIOS ? 'ios' : byMenu ? 'android' : null,
  update: false,
}
const listeners = new Set<() => void>()

function write(patch: Partial<PwaState>) {
  state = { ...state, ...patch }
  listeners.forEach((fn) => fn())
}

export const pwaState = () => state

export function subscribePwa(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault()
  promptEvent = e as InstallPromptEvent
  write({ install: 'prompt' })
})
window.addEventListener('appinstalled', () => {
  promptEvent = null
  write({ install: null })
})

export async function install(): Promise<void> {
  const event = promptEvent
  if (!event) return
  await event.prompt()
  const { outcome } = await event.userChoice
  // The event works once; the browser sends another when it is ready to ask again.
  promptEvent = null
  if (outcome === 'accepted') write({ install: null })
}

/** Staff and parents install different apps from the same site. */
export function chooseManifest(pathname: string): void {
  const parents = /^\/parents\/?$/.test(pathname)
  const href = parents ? '/parents.webmanifest' : '/manifest.webmanifest'
  const link = document.querySelector<HTMLLinkElement>('link[rel=manifest]')
  if (link && link.getAttribute('href') !== href) link.setAttribute('href', href)
  document.querySelector('meta[name=apple-mobile-web-app-title]')?.setAttribute('content', parents ? 'Kundalik' : 'Metodika')
}

let waiting: ServiceWorker | null = null
let asked = false

export function applyUpdate(): void {
  asked = true
  if (waiting) waiting.postMessage('activate')
  else window.location.reload()
}

function versionOf(worker: ServiceWorker): Promise<string> {
  return new Promise((resolve) => {
    const { port1, port2 } = new MessageChannel()
    port1.onmessage = (e) => resolve(e.data as string)
    worker.postMessage('version', [port2])
  })
}

async function onWaiting(worker: ServiceWorker) {
  // The page itself comes from the network, so it may be the new version already: nothing to ask then.
  if ((await versionOf(worker)) === __APP_VERSION__) {
    worker.postMessage('activate')
    return
  }
  waiting = worker
  write({ update: true })
}

export function registerServiceWorker(): void {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
  const hadWorker = Boolean(navigator.serviceWorker.controller)

  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (asked) window.location.reload()
    // Another tab has moved to a new version; this one may hold something not saved yet, so it is only told.
    else if (hadWorker && navigator.serviceWorker.controller) {
      versionOf(navigator.serviceWorker.controller).then((version) => {
        if (version === __APP_VERSION__) return
        waiting = null
        write({ update: true })
      })
    }
  })

  const register = async () => {
    const registration = await navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' })
    const watch = () => {
      const worker = registration.installing
      worker?.addEventListener('statechange', () => {
        if (worker.state === 'installed' && navigator.serviceWorker.controller) onWaiting(worker)
      })
    }
    if (registration.waiting && navigator.serviceWorker.controller) onWaiting(registration.waiting)
    watch()
    registration.addEventListener('updatefound', watch)

    let checkedAt = Date.now()
    const check = () => {
      if (document.visibilityState !== 'visible' || Date.now() - checkedAt < UPDATE_CHECK_MS) return
      checkedAt = Date.now()
      registration.update().catch(() => {})
    }
    document.addEventListener('visibilitychange', check)
    setInterval(check, UPDATE_CHECK_MS)
  }
  const start = () => void register().catch((err) => console.error('Ilova rejimi yoqilmadi:', err))
  if (document.readyState === 'complete') start()
  else window.addEventListener('load', start)
}

const RELOADED_KEY = 'mit:reloaded_at'

/** After a new release an open page may ask for a file that is gone: one reload brings the new version. */
export function reloadOnMissingFile(): void {
  window.addEventListener('vite:preloadError', (e) => {
    const last = Number(sessionStorage.getItem(RELOADED_KEY) ?? 0)
    if (!navigator.onLine || Date.now() - last < 60_000) return
    e.preventDefault()
    sessionStorage.setItem(RELOADED_KEY, String(Date.now()))
    window.location.reload()
  })
}
