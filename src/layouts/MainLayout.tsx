import { Suspense, useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  BookOpen,
  ClipboardList,
  GraduationCap,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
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
import QuickSearch from '../components/QuickSearch'
import { PageState, Spinner } from '../components/States'
import { cn } from '../utils/cn'

// The sections of a school day first, the ones that are set up once last.
const NAV = [
  { to: '/', label: 'Bosh sahifa', icon: LayoutDashboard, end: true },
  { to: '/journal', label: 'Jurnal', icon: ClipboardList },
  { to: '/lessons', label: 'Darslar', icon: BookOpen },
  { to: '/students', label: 'O‘quvchilar', icon: Users },
  { to: '/leaderboard', label: 'Reyting', icon: Trophy },
  { to: '/classes', label: 'Sinflar', icon: School },
  { to: '/teachers', label: 'O‘qituvchilar', icon: GraduationCap },
  { to: '/subjects', label: 'Fanlar', icon: Layers },
]

// Teachers work only with their lessons, journal, students and leaderboard
const TEACHER_HIDDEN = ['/classes', '/teachers', '/subjects']

// The four sections used during a lesson sit under the thumb on a phone; the rest are in the menu.
const PHONE_TABS = ['/', '/journal', '/lessons', '/students']

function useNavItems() {
  const { user } = useAuth()
  return NAV.filter((n) => !(user?.role === 'teacher' && TEACHER_HIDDEN.includes(n.to)))
}

function Nav({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <nav className="flex flex-col gap-1 px-3" aria-label="Bo‘limlar">
      {useNavItems().map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          onClick={onNavigate}
          className={({ isActive }) =>
            cn(
              'flex h-11 items-center gap-3 rounded-lg px-3.5 text-[15px] font-semibold transition-colors duration-150',
              isActive
                ? 'bg-night-2 text-white [&>svg]:text-gold'
                : 'text-night-ink hover:bg-white/8 hover:text-white',
            )
          }
        >
          <Icon size={20} aria-hidden />
          {label}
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

function Account({ onLogout, onNavigate }: { onLogout: () => void; onNavigate?: () => void }) {
  const { user } = useAuth()
  return (
    <div className="border-t border-night-edge px-3 pt-3">
      <Link
        to="/profile"
        onClick={onNavigate}
        className="flex items-center gap-2.5 rounded-lg p-1.5 transition-colors hover:bg-white/10"
        title="Profil"
      >
        <Avatar name={user?.name ?? '?'} photo={user?.photo} size="sm" />
        <span className="min-w-0 leading-tight">
          <span className="block truncate text-sm font-semibold text-white">{user?.name}</span>
          <span className="block truncate text-xs text-night-ink/80">{user?.title}</span>
        </span>
      </Link>
      <div className="mt-1 flex items-center justify-between">
        <ThemeButton className={NIGHT_BUTTON} />
        <button
          type="button"
          onClick={onLogout}
          className="flex h-10 cursor-pointer items-center gap-2 rounded-lg px-3 text-sm font-medium text-night-ink transition-colors hover:bg-white/10 hover:text-white"
        >
          Chiqish <LogOut size={16} aria-hidden />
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

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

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
    <div className="min-h-screen bg-paper text-gray-900 dark:text-gray-100">
      <aside className="night fixed inset-y-0 left-0 z-30 hidden w-62 flex-col pt-5 pb-3 lg:flex print:hidden">
        <Link to="/" className="mb-5 block px-5 text-white">
          <Brand />
        </Link>
        <button
          type="button"
          onClick={() => setSearching(true)}
          className="mx-3 mb-4 flex h-11 cursor-pointer items-center gap-3 rounded-lg bg-white/8 px-3.5 text-[15px] font-semibold text-night-ink transition-colors hover:bg-white/14 hover:text-white"
        >
          <Search size={20} aria-hidden /> Qidirish
          <kbd className="ml-auto font-sans text-xs font-medium opacity-80">Ctrl K</kbd>
        </button>
        <div className="flex-1 overflow-y-auto">
          <Nav />
        </div>
        <Account onLogout={onLogout} />
      </aside>

      {drawer && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Menyu">
          <div className="animate-fade absolute inset-0 bg-gray-950/55" onClick={() => setDrawer(false)} aria-hidden />
          <aside className="night animate-drawer absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col pt-4 pb-3">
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

      <main className="relative isolate overflow-x-clip px-4 pt-5 pb-24 sm:px-6 lg:ml-62 lg:px-8 lg:pt-8 lg:pb-10 print:m-0 print:p-0">
        <div className="mx-auto max-w-6xl">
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
        className="night fixed inset-x-0 bottom-0 z-20 flex pb-[env(safe-area-inset-bottom)] lg:hidden print:hidden"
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
