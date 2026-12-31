import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Link } from 'react-router-dom'
import { ChevronsUpDown, CircleUser, LogOut, MonitorDown, Moon, Sun } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import { cn } from '../utils/cn'
import { install, pwaState, subscribePwa } from '../utils/pwa'
import Avatar from './Avatar'
import { InstallSteps } from './InstallApp'

const ITEM =
  'flex h-11 w-full cursor-pointer items-center gap-3 rounded-lg px-3 text-left text-[15px] font-semibold text-night-ink transition-colors hover:bg-white/10 hover:text-white'

interface Props {
  onLogout: () => void
  onNavigate?: () => void
  /** The folded menu: the picture alone */
  rail?: boolean
}

/** The foot of the menu: who is signed in, and under it the profile, the theme, the app and the way out. */
export default function AccountMenu({ onLogout, onNavigate, rail }: Props) {
  const { user } = useAuth()
  const { theme, toggle } = useTheme()
  const { install: way } = useSyncExternalStore(subscribePwa, pwaState)
  const [open, setOpen] = useState(false)
  const [steps, setSteps] = useState(false)
  const box = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false)
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.stopPropagation()
      setOpen(false)
      box.current?.querySelector('button')?.focus()
    }
    window.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const dark = theme === 'dark'

  return (
    <div ref={box} className={cn('relative mt-2 border-t border-night-edge px-3 pt-3', rail && 'flex justify-center')}>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-label={rail ? `${user?.name}: profil va sozlamalar` : undefined}
        title={rail ? user?.name : undefined}
        className={cn(
          'flex cursor-pointer items-center gap-3 rounded-xl text-left transition-colors hover:bg-white/10',
          rail ? 'h-11 w-11 justify-center' : 'h-13 w-full px-1.5',
          open && 'bg-white/10',
        )}
      >
        <span className="relative shrink-0">
          <Avatar name={user?.name ?? '?'} photo={user?.photo} size="sm" />
          {way && (
            <span aria-hidden className="absolute -right-1 -bottom-1 flex h-4.5 w-4.5 items-center justify-center rounded-full bg-gold text-gold-ink ring-2 ring-night">
              <MonitorDown size={11} strokeWidth={2.6} />
            </span>
          )}
        </span>
        {!rail && (
          <>
            <span className="min-w-0 flex-1 leading-tight">
              <span className="block truncate text-sm font-semibold text-white">{user?.name}</span>
              <span className="block truncate text-xs text-night-ink/80">{user?.title}</span>
            </span>
            <ChevronsUpDown size={16} aria-hidden className="mr-1 shrink-0 text-night-ink" />
          </>
        )}
      </button>

      {open && (
        <div
          className={cn(
            'animate-pop absolute bottom-full z-10 rounded-xl border border-white/12 bg-night-2 p-1.5 shadow-sheet',
            rail ? 'bottom-0! left-[calc(100%+0.5rem)] w-60' : 'inset-x-3 mb-2',
          )}
        >
          {rail && (
            <p className="mb-1 border-b border-white/12 px-3 pt-1.5 pb-2.5 leading-tight">
              <span className="block truncate text-sm font-semibold text-white">{user?.name}</span>
              <span className="block truncate text-xs">{user?.title}</span>
            </p>
          )}
          <Link
            to="/profile"
            onClick={() => {
              setOpen(false)
              onNavigate?.()
            }}
            className={ITEM}
          >
            <CircleUser size={19} aria-hidden className="shrink-0" /> Profil
          </Link>
          <button type="button" onClick={toggle} className={ITEM}>
            {dark ? <Sun size={19} aria-hidden className="shrink-0" /> : <Moon size={19} aria-hidden className="shrink-0" />}
            {dark ? 'Yorug‘ rejim' : 'Qorong‘u rejim'}
          </button>
          {way && (
            <button
              type="button"
              onClick={() => {
                setOpen(false)
                if (way === 'prompt') install()
                else setSteps(true)
              }}
              className={cn(ITEM, 'text-gold! hover:bg-gold/15!')}
            >
              <MonitorDown size={19} aria-hidden className="shrink-0" /> Ilovani o‘rnatish
            </button>
          )}
          <button type="button" onClick={onLogout} className={cn(ITEM, 'hover:bg-red-500/20! hover:text-red-200!')}>
            <LogOut size={19} aria-hidden className="shrink-0" /> Chiqish
          </button>
        </div>
      )}
      {way && way !== 'prompt' && <InstallSteps way={way} open={steps} onClose={() => setSteps(false)} />}
    </div>
  )
}
