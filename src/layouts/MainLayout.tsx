import { Suspense, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  BookOpen,
  CalendarDays,
  ClipboardList,
  DatabaseBackup,
  GraduationCap,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  School,
  Search,
  Sun,
  Trophy,
  Users,
  X,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import Avatar from '../components/Avatar'
import Brand from '../components/Brand'
import InstallApp from '../components/InstallApp'
import { PageFoot } from '../components/Panorama'
import QuickSearch from '../components/QuickSearch'
import { PageState, Spinner } from '../components/States'
import { cn } from '../utils/cn'
import { loadSchedule } from '../hooks/useSchedule'
import { sectionOf } from '../utils/sections'

// The sections of a school day first, the ones that are set up once last.
const NAV = [
  { to: '/', label: 'Bosh sahifa', icon: LayoutDashboard, end: true },
  { to: '/journal', label: 'Jurnal', icon: ClipboardList },
  { to: '/schedule', label: 'Jadval', icon: CalendarDays },
  { to: '/lessons', label: 'Darslar', icon: BookOpen },
  { to: '/students', label: 'O‘quvchilar', icon: Users },
  { to: '/leaderboard', label: 'Reyting', icon: Trophy },
  { to: '/classes', label: 'Sinflar', icon: School },
  { to: '/teachers', label: 'O‘qituvchilar', icon: GraduationCap },
  { to: '/subjects', label: 'Fanlar', icon: Layers },
  { to: '/backups', label: 'Zaxira nusxa', icon: DatabaseBackup },
]

// Teachers work only with their lessons, journal, students and leaderboard
const TEACHER_HIDDEN = ['/classes', '/teachers', '/subjects']

// The four sections used during a lesson sit under the thumb on a phone; the rest are in the menu.
const PHONE_TABS = ['/', '/journal', '/lessons', '/students']

function useNavItems() {
  const { user } = useAuth()
  return NAV.filter(
    (n) => !(user?.role === 'teacher' && TEACHER_HIDDEN.includes(n.to)) && (n.to !== '/backups' || user?.role === 'admin'),
  )
}

const RAIL_KEY = 'mit:rail'

/** Cards marked .card-hover are lit from where the pointer is. */
function followPointer(e: PointerEvent) {
  if (e.pointerType !== 'mouse') return
  const card = (e.target as Element).closest?.<HTMLElement>('.card-hover')
  if (!card) return
  const box = card.getBoundingClientRect()
  card.style.setProperty('--mx', `${e.clientX - box.left}px`)
  card.style.setProperty('--my', `${e.clientY - box.top}px`)
}

/** `rail` shows icons only, with the names as tooltips. */
function Nav({ onNavigate, rail }: { onNavigate?: () => void; rail?: boolean }) {
  return (
    <nav className="flex flex-col gap-1 px-3" aria-label="Bo‘limlar">
      {useNavItems().map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          onClick={onNavigate}
          title={rail ? label : undefined}
          data-section={sectionOf(to)}
          className={({ isActive }) =>
            cn(
              'group flex h-12 items-center gap-3 rounded-xl text-[15px] font-semibold transition-colors duration-150',
              rail ? 'justify-center' : 'px-1.5',
              isActive ? 'bg-white/10 text-white' : 'text-night-ink hover:bg-white/6 hover:text-white',
            )
          }
        >
          <span className="nav-icon flex h-9 w-9 shrink-0 items-center justify-center rounded-lg">
            <Icon size={20} aria-hidden />
          </span>
          <span className={cn(rail && 'sr-only')}>{label}</span>
        </NavLink>
      ))}
    </nav>
  )
}

function ThemeButton({ className }: { className?: string }) {
  const { theme, toggle } = useTheme()
  const label = theme === 'dark' ? 'Yorug‘ rejimga o‘tish' : 'Qorong‘u rejimga o‘tish'
  return (
    <button type="button" onClick={toggle} aria-label={label} title={label} className={className}>
      {theme === 'dark' ? <Sun size={18} aria-hidden /> : <Moon size={18} aria-hidden />}
    </button>
  )
}

const NIGHT_BUTTON =
  'flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-lg text-night-ink transition-colors hover:bg-white/10 hover:text-white'

function Account({ onLogout, onNavigate, rail }: { onLogout: () => void; onNavigate?: () => void; rail?: boolean }) {
  const { user } = useAuth()
  return (
    <div className="border-t border-night-edge px-3 pt-3">
      <InstallApp
        className={cn(
          'mb-2 flex h-11 w-full cursor-pointer items-center gap-3 rounded-xl bg-gold px-3.5 text-[15px] font-bold text-gold-ink transition-colors hover:bg-[#ffd06a]',
          rail && 'justify-center [&>span]:sr-only',
        )}
      />
      <Link
        to="/profile"
        onClick={onNavigate}
        className={cn('flex items-center gap-2.5 rounded-lg p-1.5 transition-colors hover:bg-white/10', rail && 'justify-center')}
        title="Profil"
      >
        <Avatar name={user?.name ?? '?'} photo={user?.photo} size="sm" />
        <span className={cn('min-w-0 leading-tight', rail && 'sr-only')}>
          <span className="block truncate text-sm font-semibold text-white">{user?.name}</span>
          <span className="block truncate text-xs text-night-ink/80">{user?.title}</span>
        </span>
      </Link>
      <div className={cn('mt-1 flex items-center justify-between', rail && 'flex-col')}>
        <ThemeButton className={NIGHT_BUTTON} />
        <button
          type="button"
          onClick={onLogout}
          title={rail ? 'Chiqish' : undefined}
          className="flex h-10 cursor-pointer items-center gap-2 rounded-lg px-3 text-sm font-medium text-night-ink transition-colors hover:bg-white/10 hover:text-white"
        >
          <span className={cn(rail && 'sr-only')}>Chiqish</span> <LogOut size={16} aria-hidden />
        </button>
      </div>
    </div>
  )
}

export default function MainLayout() {
  const { logout } = useAuth()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [drawer, setDrawer] = useState(false)
  const [searching, setSearching] = useState(false)
  const [rail, setRail] = useState(() => localStorage.getItem(RAIL_KEY) === '1')
  const menuButton = useRef<HTMLButtonElement>(null)
  const closeButton = useRef<HTMLButtonElement>(null)

  const onLogout = () => {
    logout()
    navigate('/login')
  }

  useEffect(() => {
    if (!drawer) return
    const returnTo = menuButton.current
    closeButton.current?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setDrawer(false)
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      returnTo?.focus()
    }
  }, [drawer])

  // The journal opens on the class being taught, so the timetable has to be at hand.
  useEffect(loadSchedule, [])

  const section = sectionOf(pathname)
  // Dialogs live outside this layout, so the section's colours are set on the document.
  useLayoutEffect(() => {
    document.documentElement.dataset.section = section
    return () => {
      delete document.documentElement.dataset.section
    }
  }, [section])

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  useEffect(() => {
    window.addEventListener('pointermove', followPointer, { passive: true })
    return () => window.removeEventListener('pointermove', followPointer)
  }, [])

  const toggleRail = () => {
    localStorage.setItem(RAIL_KEY, rail ? '0' : '1')
    setRail(!rail)
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.code === 'KeyK') {
        e.preventDefault()
        setSearching(true)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const items = useNavItems()
  const tabs = items.filter((n) => PHONE_TABS.includes(n.to))

  return (
    <div
      className="min-h-screen bg-paper text-gray-900 dark:text-gray-100"
      style={{ '--menu': rail ? '5rem' : '15rem' } as CSSProperties}
    >
      <aside className="night fixed inset-y-0 left-0 z-30 hidden w-(--menu) flex-col pt-4 pb-3 lg:flex print:hidden">
        <div className={cn('mb-4 flex items-center px-4 text-white', rail ? 'flex-col gap-2' : 'justify-between')}>
          <Link to="/" title="Bosh sahifa" className={cn(rail && 'w-9 overflow-hidden')}>
            <Brand />
          </Link>
          <button
            type="button"
            onClick={toggleRail}
            aria-expanded={!rail}
            aria-label={rail ? 'Menyuni kengaytirish' : 'Menyuni yig‘ish'}
            title={rail ? 'Menyuni kengaytirish' : 'Menyuni yig‘ish'}
            className={cn(NIGHT_BUTTON, !rail && '-mr-2')}
          >
            {rail ? <PanelLeftOpen size={18} aria-hidden /> : <PanelLeftClose size={18} aria-hidden />}
          </button>
        </div>
        <button
          type="button"
          onClick={() => setSearching(true)}
          title={rail ? 'Qidirish (Ctrl K)' : undefined}
          className={cn(
            'mx-3 mb-3 flex h-11 cursor-pointer items-center gap-3 rounded-xl bg-white/8 text-[15px] font-semibold text-night-ink transition-colors hover:bg-white/14 hover:text-white',
            rail ? 'justify-center' : 'px-3.5',
          )}
        >
          <Search size={20} aria-hidden /> <span className={cn(rail && 'sr-only')}>Qidirish</span>
          {!rail && <kbd className="ml-auto font-sans text-xs font-medium opacity-80">Ctrl K</kbd>}
        </button>
        <div className="flex-1 overflow-y-auto">
          <Nav rail={rail} />
        </div>
        <Account onLogout={onLogout} rail={rail} />
      </aside>

      {drawer && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Menyu">
          <div className="animate-fade absolute inset-0 bg-gray-950/55" onClick={() => setDrawer(false)} aria-hidden />
          <aside className="night animate-drawer absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col pt-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
            <div className="mb-4 flex items-center justify-between pr-3 pl-5 text-white">
              <Brand />
              <button ref={closeButton} type="button" onClick={() => setDrawer(false)} aria-label="Menyuni yopish" className={NIGHT_BUTTON}>
                <X size={20} aria-hidden />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">
              <Nav onNavigate={() => setDrawer(false)} />
            </div>
            <Account onLogout={onLogout} onNavigate={() => setDrawer(false)} />
          </aside>
        </div>
      )}

      <header className="night sticky top-0 z-20 flex h-14 items-center justify-between pr-2 pl-4 lg:hidden print:hidden">
        <Link to="/" className="text-white">
          <Brand />
        </Link>
        <span className="flex">
          <button type="button" onClick={() => setSearching(true)} aria-label="Qidirish" className={NIGHT_BUTTON}>
            <Search size={20} aria-hidden />
          </button>
          <ThemeButton className={NIGHT_BUTTON} />
        </span>
      </header>

      <main className="relative isolate overflow-x-clip lg:min-h-screen px-4 pt-5 pb-[calc(6rem+env(safe-area-inset-bottom))] sm:px-6 lg:ml-(--menu) lg:px-6 lg:pt-7 lg:pb-8 print:m-0 print:p-0">
        <PageFoot section={section} />
        <div key={pathname} className="page-in mx-auto max-w-[120rem]">
          <Suspense
            fallback={
              <PageState>
                <Spinner />
              </PageState>
            }
          >
            <Outlet />
          </Suspense>
        </div>
      </main>

      <nav
        aria-label="Asosiy bo‘limlar"
        className="night fixed inset-x-0 bottom-0 z-20 flex pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] lg:hidden print:hidden"
      >
        {tabs.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              cn(
                'flex h-15 min-w-0 flex-1 flex-col items-center justify-center gap-1 text-[11px] font-semibold',
                isActive ? 'text-white [&>svg]:text-gold' : 'text-night-ink',
              )
            }
          >
            <Icon size={20} aria-hidden />
            {to === '/' ? 'Bosh' : label}
          </NavLink>
        ))}
        <button
          ref={menuButton}
          type="button"
          onClick={() => setDrawer(true)}
          aria-expanded={drawer}
          className="flex h-15 min-w-0 flex-1 cursor-pointer flex-col items-center justify-center gap-1 text-[11px] font-semibold text-night-ink"
        >
          <Menu size={20} aria-hidden />
          Menyu
        </button>
      </nav>

      {searching && <QuickSearch sections={items} onClose={() => setSearching(false)} />}
    </div>
  )
}
