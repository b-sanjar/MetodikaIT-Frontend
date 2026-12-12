// Client-side gamification: rank titles (unvon) derived from points and
// achievements (yutuq) derived from the student + their journal history.
// The backend only stores points/badges — everything here is display logic
// recomputed on the fly (see BACKEND_GAMIFICATION.md for the server wishlist).

import type { LucideIcon } from 'lucide-react'
import {
  Award,
  CalendarCheck,
  Coins,
  Crown,
  Diamond,
  Flame,
  Footprints,
  Gem,
  GraduationCap,
  Medal,
  Shield,
  Sparkles,
  Star,
  Target,
  Trophy,
  Zap,
} from 'lucide-react'
import type { JournalEntry, Student } from '../types'

// ---------- Ranks (unvonlar) ----------

export interface Rank {
  id: string
  name: string
  /** Minimum points to hold this rank. */
  min: number
  icon: LucideIcon
  /** Icon/accent text color. */
  text: string
  /** Small pill (table rows, hero). */
  chip: string
  /** Progress bar fill. */
  bar: string
}

export const RANKS: Rank[] = [
  {
    id: 'yangi',
    name: 'Yangi o‘quvchi',
    min: 0,
    icon: Sparkles,
    text: 'text-gray-500 dark:text-gray-400',
    chip: 'bg-gray-100 text-gray-600 dark:bg-white/8 dark:text-gray-400',
    bar: 'bg-gray-400',
  },
  {
    id: 'bronza',
    name: 'Bronza',
    min: 120,
    icon: Shield,
    text: 'text-orange-700 dark:text-orange-300',
    chip: 'bg-orange-100 text-orange-800 dark:bg-orange-400/15 dark:text-orange-200',
    bar: 'bg-orange-600 dark:bg-orange-400',
  },
  {
    id: 'kumush',
    name: 'Kumush',
    min: 300,
    icon: Medal,
    text: 'text-slate-600 dark:text-slate-300',
    chip: 'bg-slate-200 text-slate-700 dark:bg-slate-300/15 dark:text-slate-200',
    bar: 'bg-slate-500 dark:bg-slate-300',
  },
  {
    id: 'oltin',
    name: 'Oltin',
    min: 600,
    icon: Trophy,
    text: 'text-amber-600 dark:text-amber-300',
    chip: 'bg-amber-100 text-amber-800 dark:bg-amber-400/15 dark:text-amber-200',
    bar: 'bg-amber-500',
  },
  {
    id: 'platina',
    name: 'Platina',
    min: 1050,
    icon: Gem,
    text: 'text-cyan-700 dark:text-cyan-300',
    chip: 'bg-cyan-100 text-cyan-800 dark:bg-cyan-400/15 dark:text-cyan-200',
    bar: 'bg-cyan-600 dark:bg-cyan-400',
  },
  {
    id: 'olmos',
    name: 'Olmos',
    min: 1650,
    icon: Diamond,
    text: 'text-primary-600 dark:text-primary-300',
    chip: 'bg-primary-100 text-primary-700 dark:bg-primary-400/15 dark:text-primary-200',
    bar: 'bg-primary-600 dark:bg-primary-400',
  },
  {
    id: 'afsona',
    name: 'Afsona',
    min: 2400,
    icon: Crown,
    text: 'text-rose-700 dark:text-rose-300',
    chip: 'bg-rose-100 text-rose-800 dark:bg-rose-400/15 dark:text-rose-200',
    bar: 'bg-rose-600 dark:bg-rose-400',
  },
]

export function rankFor(points: number): Rank {
  let current = RANKS[0]
  for (const r of RANKS) if (points >= r.min) current = r
  return current
}

export interface RankProgress {
  rank: Rank
  next: Rank | null
  /** 0–100 towards the next rank (100 at the top rank). */
  pct: number
  remaining: number
}

export function rankProgress(points: number): RankProgress {
  const rank = rankFor(points)
  const next = RANKS[RANKS.indexOf(rank) + 1] ?? null
  if (!next) return { rank, next, pct: 100, remaining: 0 }
  return {
    rank,
    next,
    pct: Math.round(((points - rank.min) / (next.min - rank.min)) * 100),
    remaining: next.min - points,
  }
}

export function starsFor(points: number): number {
  return Math.min(5, Math.floor(points / 180) + 1)
}

// ---------- Journal stats ----------

export interface StudentStats {
  totalLessons: number
  grade5: number
  grade4: number
  attended: number
  late: number
  missed: number
  excused: number
  unexcused: number
  /** 0–100, present (keldi + kechikdi) share of all recorded lessons. */
  attendancePct: number
  /** Longest run of lessons without absence. */
  bestStreak: number
}

export function computeStats(entries: JournalEntry[]): StudentStats {
  const sorted = [...entries].sort((a, b) => a.date.localeCompare(b.date))
  let grade5 = 0
  let grade4 = 0
  let attended = 0
  let late = 0
  let missed = 0
  let excused = 0
  let unexcused = 0
  let best = 0
  let run = 0
  for (const e of sorted) {
    if (e.grade === 5) grade5++
    if (e.grade === 4) grade4++
    if (e.attendance === 'sababli') {
      missed++
      excused++
      run = 0
    } else if (e.attendance === 'kelmadi' || e.attendance === 'sababsiz') {
      missed++
      unexcused++
      run = 0
    } else {
      if (e.attendance === 'kechikdi') late++
      else attended++
      run++
      best = Math.max(best, run)
    }
  }
  const total = sorted.length
  const present = attended + late
  return {
    totalLessons: total,
    grade5,
    grade4,
    attended,
    late,
    missed,
    excused,
    unexcused,
    attendancePct: total ? Math.round((present / total) * 100) : 0,
    bestStreak: best,
  }
}

// ---------- Achievements (yutuqlar) ----------

interface AchievementCtx {
  student: Student
  stats: StudentStats
  /** 1-based leaderboard position, 0 when unknown. */
  position: number
}

export interface AchievementDef {
  id: string
  name: string
  description: string
  icon: LucideIcon
  /** Unlocked tile accent classes. */
  tone: string
  target: number
  value: (ctx: AchievementCtx) => number
}

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'first-step',
    name: 'Ilk qadam',
    description: 'Kamida 3 ta darsda qatnashish',
    icon: Footprints,
    tone: 'text-emerald-700 dark:text-emerald-300',
    target: 3,
    value: ({ stats }) => stats.totalLessons,
  },
  {
    id: 'five-stars',
    name: 'A‘lochi',
    description: '15 ta «5» baho olish',
    icon: Star,
    tone: 'text-amber-700 dark:text-amber-300',
    target: 15,
    value: ({ stats }) => stats.grade5,
  },
  {
    id: 'scholar',
    name: 'Bilim sohibi',
    description: '45 ta «5» baho olish',
    icon: GraduationCap,
    tone: 'text-primary-700 dark:text-primary-300',
    target: 45,
    value: ({ stats }) => stats.grade5,
  },
  {
    id: 'streak-5',
    name: 'Olovli seriya',
    description: '15 dars ketma-ket qatnashish',
    icon: Flame,
    tone: 'text-orange-700 dark:text-orange-300',
    target: 15,
    value: ({ stats }) => stats.bestStreak,
  },
  {
    id: 'streak-10',
    name: 'To‘xtatib bo‘lmas',
    description: '30 dars ketma-ket qatnashish',
    icon: Zap,
    tone: 'text-yellow-700 dark:text-yellow-300',
    target: 30,
    value: ({ stats }) => stats.bestStreak,
  },
  {
    id: 'attendance-90',
    name: 'Davomat qahramoni',
    description: 'Kamida 15 darsda 90% davomat',
    icon: CalendarCheck,
    tone: 'text-teal-700 dark:text-teal-300',
    target: 90,
    value: ({ stats }) => (stats.totalLessons >= 15 ? stats.attendancePct : 0),
  },
  {
    id: 'points-100',
    name: '300 lik klubi',
    description: '300 ball to‘plash',
    icon: Coins,
    tone: 'text-lime-700 dark:text-lime-300',
    target: 300,
    value: ({ student }) => student.points,
  },
  {
    id: 'points-300',
    name: 'Ball ovchisi',
    description: '900 ball to‘plash',
    icon: Target,
    tone: 'text-sky-700 dark:text-sky-300',
    target: 900,
    value: ({ student }) => student.points,
  },
  {
    id: 'points-600',
    name: 'Chempion',
    description: '1800 ball to‘plash',
    icon: Trophy,
    tone: 'text-amber-700 dark:text-amber-300',
    target: 1800,
    value: ({ student }) => student.points,
  },
  {
    id: 'collector',
    name: 'Kolleksioner',
    description: 'Barcha 5 xil nishonni yig‘ish',
    icon: Award,
    tone: 'text-rose-700 dark:text-rose-300',
    target: 5,
    value: ({ student }) => student.badges.length,
  },
  {
    id: 'top-3',
    name: 'Peshqadam',
    description: 'Reytingda top-3 ga kirish',
    icon: Crown,
    tone: 'text-primary-700 dark:text-primary-300',
    target: 1,
    value: ({ position }) => (position > 0 && position <= 3 ? 1 : 0),
  },
]

export interface AchievementState {
  def: AchievementDef
  value: number
  unlocked: boolean
  /** 0–100 progress towards the target. */
  pct: number
}

export function evaluateAchievements(
  student: Student,
  stats: StudentStats,
  position: number,
): AchievementState[] {
  return ACHIEVEMENTS.map((def) => {
    const value = def.value({ student, stats, position })
    return {
      def,
      value,
      unlocked: value >= def.target,
      pct: Math.min(100, Math.round((value / def.target) * 100)),
    }
  })
}
