import { useEffect, useRef, useState } from 'react'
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
  Sun,
  Trophy,
  Users,
  X,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import Avatar from '../components/Avatar'
import Brand from '../components/Brand'
import { cn } from '../utils/cn'

const NAV = [
  { to: '/', label: 'Bosh sahifa', icon: LayoutDashboard, end: true },
  { to: '/subjects', label: 'Fanlar', icon: Layers },
  { to: '/lessons', label: 'Darslar', icon: BookOpen },
  { to: '/journal', label: 'Jurnal', icon: ClipboardList },
  { to: '/leaderboard', label: 'Reyting', icon: Trophy },
  { to: '/classes', label: 'Sinflar', icon: School },
  { to: '/students', label: 'O‘quvchilar', icon: Users },
  { to: '/teachers', label: 'O‘qituvchilar', icon: GraduationCap },
]

// Teachers work only with their lessons, journal, students and leaderboard
const TEACHER_HIDDEN = ['/classes', '/teachers', '/subjects']

// The four sections used during a lesson sit under the thumb on a phone; the rest are in the menu.
const PHONE_TABS = ['/', '/lessons', '/journal', '/students']

function useNavItems() {
  const { user } = useAuth()
  return NAV.filter((n) => !(user?.role === 'teacher' && TEACHER_HIDDEN.includes(n.to)))
}

/** The active section is a paper index tab that runs into the page beside it. */
function Nav({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <nav className="flex flex-col gap-0.5 pl-3" aria-label="Bo‘limlar">
      {useNavItems().map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          onClick={onNavigate}
          className={({ isActive }) =>
            cn(
              'flex h-11 items-center gap-3 rounded-l-lg px-3 text-[15px] font-medium transition-colors duration-150',
              isActive
                ? 'bg-paper text-gray-900 dark:text-chalk'
                : 'text-cover-ink hover:bg-white/10 hover:text-white',
            )
          }
        >
          <Icon size={18} aria-hidden />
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

const COVER_BUTTON =
  'flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-lg text-cover-ink transition-colors hover:bg-white/10 hover:text-white'

function Account({ onLogout, onNavigate }: { onLogout: () => void; onNavigate?: () => void }) {
  const { user } = useAuth()
  return (
    <div className="border-t border-cover-edge px-3 pt-3">
      <Link
        to="/profile"
        onClick={onNavigate}
        className="flex items-center gap-2.5 rounded-lg p-1.5 transition-colors hover:bg-white/10"
        title="Profil"
      >
        <Avatar name={user?.name ?? '?'} photo={user?.photo} size="sm" />
        <span className="min-w-0 leading-tight">
          <span className="block truncate text-sm font-medium text-white">{user?.name}</span>
          <span className="block truncate text-xs text-cover-ink/80">{user?.title}</span>
        </span>
      </Link>
      <div className="mt-1 flex items-center justify-between">
        <ThemeButton className={COVER_BUTTON} />
        <button
          type="button"
          onClick={onLogout}
          className="flex h-10 cursor-pointer items-center gap-2 rounded-lg px-3 text-sm font-medium text-cover-ink transition-colors hover:bg-white/10 hover:text-white"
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

  const tabs = useNavItems().filter((n) => PHONE_TABS.includes(n.to))

  return (
    <div className="sheet min-h-screen text-gray-900 dark:text-gray-100 print:bg-none">
      <aside className="cover fixed inset-y-0 left-0 z-30 hidden w-60 flex-col pt-5 pb-3 lg:flex print:hidden">
        <Link to="/" className="mb-6 block px-5 text-white">
          <Brand />
        </Link>
        <div className="flex-1 overflow-y-auto">
          <Nav />
        </div>
        <Account onLogout={onLogout} />
      </aside>

      {/* The red margin rule of the exercise book */}
      <div aria-hidden className="fixed inset-y-0 left-63 hidden w-px bg-margin/70 lg:block print:hidden" />

      {drawer && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Menyu">
          <div className="animate-fade absolute inset-0 bg-gray-950/55" onClick={() => setDrawer(false)} aria-hidden />
          <aside className="cover animate-drawer absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col pt-4 pb-3">
            <div className="mb-4 flex items-center justify-between pr-3 pl-5 text-white">
              <Brand />
              <button ref={closeButton} type="button" onClick={() => setDrawer(false)} aria-label="Menyuni yopish" className={COVER_BUTTON}>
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

      <header className="cover sticky top-0 z-20 flex h-14 items-center justify-between pr-2 pl-4 lg:hidden print:hidden">
        <Link to="/" className="text-white">
          <Brand />
        </Link>
        <ThemeButton className={COVER_BUTTON} />
      </header>

      <main className="px-4 pt-5 pb-24 sm:px-6 lg:pt-8 lg:pr-8 lg:pb-10 lg:pl-72 print:p-0">
        <div className="mx-auto max-w-6xl">
          <Outlet />
        </div>
      </main>

      <nav
        aria-label="Asosiy bo‘limlar"
        className="cover fixed inset-x-0 bottom-0 z-20 flex pb-[env(safe-area-inset-bottom)] lg:hidden print:hidden"
      >
        {tabs.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              cn(
                'flex h-14 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-medium',
                isActive ? 'bg-paper text-gray-900 dark:text-chalk' : 'text-cover-ink',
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
          className="flex h-14 min-w-0 flex-1 cursor-pointer flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-cover-ink"
        >
          <Menu size={20} aria-hidden />
          Menyu
        </button>
      </nav>
    </div>
  )
}
