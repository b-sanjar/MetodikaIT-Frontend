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
  HeartHandshake,
  Medal,
  Rocket,
  Shield,
  Sparkles,
  Star,
  Target,
  Trophy,
  Zap,
} from 'lucide-react'
import type { JournalEntry, Student } from '../types'

/** Light, base and dark shade; the facets of a medal or a gem are mixed from them. */
export type Shades = readonly [light: string, base: string, dark: string]

// What the medal's star is made of says how hard it is to earn.
export const METALS = {
  bronze: ['#ffd9b0', '#d98544', '#7a3a12'],
  silver: ['#ffffff', '#b9c4da', '#5d6a8a'],
  gold: ['#fff3b8', '#f9bf3b', '#a85f00'],
} satisfies Record<string, Shades>

// ---------- Ranks (unvonlar) ----------

export interface Rank {
  id: string
  name: string
  /** Minimum points to hold this rank. */
  min: number
  icon: LucideIcon
  gem: Shades
}

export const RANKS: Rank[] = [
  {
    id: 'yangi',
    name: 'Yangi o‘quvchi',
    min: 0,
    icon: Sparkles,
    gem: ['#e0fbea', '#6fcf9f', '#256b4c'],
  },
  {
    id: 'bronza',
    name: 'Bronza',
    min: 120,
    icon: Shield,
    gem: ['#ffdcb4', '#e08a45', '#7d3a10'],
  },
  {
    id: 'kumush',
    name: 'Kumush',
    min: 300,
    icon: Medal,
    gem: ['#ffffff', '#bccae6', '#5f6e95'],
  },
  {
    id: 'oltin',
    name: 'Oltin',
    min: 600,
    icon: Trophy,
    gem: ['#fff6c2', '#ffc53d', '#b26400'],
  },
  {
    id: 'platina',
    name: 'Platina',
    min: 1050,
    icon: Gem,
    gem: ['#d6fffb', '#35d6dd', '#0a6f93'],
  },
  {
    id: 'olmos',
    name: 'Olmos',
    min: 1650,
    icon: Diamond,
    gem: ['#f1edff', '#9a8cff', '#4a2fd0'],
  },
  {
    id: 'afsona',
    name: 'Afsona',
    min: 2400,
    icon: Crown,
    gem: ['#ffe0f0', '#ff4f9a', '#97106a'],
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

export function computeStats(entries: Pick<JournalEntry, 'date' | 'grade' | 'attendance'>[]): StudentStats {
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
  student: Pick<Student, 'points' | 'badges'>
  stats: StudentStats
  /** 1-based leaderboard position, 0 when unknown. */
  position: number
}

export interface AchievementDef {
  id: string
  name: string
  description: string
  icon: LucideIcon
  metal: keyof typeof METALS
  enamel: Shades
  target: number
  /** What is still missing, after «yana 3». */
  unit: string
  value: (ctx: AchievementCtx) => number
}

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'first-step',
    name: 'Ilk qadam',
    description: 'Kamida 3 ta darsda qatnashish',
    icon: Footprints,
    metal: 'bronze',
    enamel: ['#8ef5c4', '#12b981', '#046b4e'],
    target: 3,
    unit: 'dars',
    value: ({ stats }) => stats.totalLessons,
  },
  {
    id: 'five-stars',
    name: 'A‘lochi',
    description: '15 ta «5» baho olish',
    icon: Star,
    metal: 'silver',
    enamel: ['#ffe28a', '#ff9f1c', '#c25400'],
    target: 15,
    unit: 'ta «5» baho',
    value: ({ stats }) => stats.grade5,
  },
  {
    id: 'scholar',
    name: 'Bilim sohibi',
    description: '45 ta «5» baho olish',
    icon: GraduationCap,
    metal: 'gold',
    enamel: ['#a9b4ff', '#4f46e5', '#25208f'],
    target: 45,
    unit: 'ta «5» baho',
    value: ({ stats }) => stats.grade5,
  },
  {
    id: 'streak-5',
    name: 'Olovli seriya',
    description: '15 dars ketma-ket qatnashish',
    icon: Flame,
    metal: 'silver',
    enamel: ['#ffc08a', '#ff5b2e', '#b01e0d'],
    target: 15,
    unit: 'dars',
    value: ({ stats }) => stats.bestStreak,
  },
  {
    id: 'streak-10',
    name: 'To‘xtatib bo‘lmas',
    description: '30 dars ketma-ket qatnashish',
    icon: Zap,
    metal: 'gold',
    enamel: ['#e2b8ff', '#a03df0', '#591a9c'],
    target: 30,
    unit: 'dars',
    value: ({ stats }) => stats.bestStreak,
  },
  {
    id: 'attendance-90',
    name: 'Davomat qahramoni',
    description: 'Kamida 15 darsda 90% davomat',
    icon: CalendarCheck,
    metal: 'silver',
    enamel: ['#93f4ea', '#0fb5ae', '#066468'],
    target: 90,
    unit: 'foiz',
    value: ({ stats }) => (stats.totalLessons >= 15 ? stats.attendancePct : 0),
  },
  {
    id: 'points-100',
    name: '300 lik klubi',
    description: '300 ball to‘plash',
    icon: Coins,
    metal: 'bronze',
    enamel: ['#d9f99a', '#65b512', '#33680a'],
    target: 300,
    unit: 'ball',
    value: ({ student }) => student.points,
  },
  {
    id: 'points-300',
    name: 'Ball ovchisi',
    description: '900 ball to‘plash',
    icon: Target,
    metal: 'silver',
    enamel: ['#a6e0ff', '#1d9bf0', '#0b4f94'],
    target: 900,
    unit: 'ball',
    value: ({ student }) => student.points,
  },
  {
    id: 'points-600',
    name: 'Chempion',
    description: '1800 ball to‘plash',
    icon: Trophy,
    metal: 'gold',
    enamel: ['#ffaaa5', '#ee2b47', '#8f0b2c'],
    target: 1800,
    unit: 'ball',
    value: ({ student }) => student.points,
  },
  {
    id: 'collector',
    name: 'Kolleksioner',
    description: 'Barcha 5 xil nishonni yig‘ish',
    icon: Award,
    metal: 'gold',
    enamel: ['#ffb5e2', '#ec3fa0', '#8c1364'],
    target: 5,
    unit: 'xil nishon',
    value: ({ student }) => student.badges.length,
  },
  {
    id: 'top-3',
    name: 'Peshqadam',
    description: 'Reytingda top-3 ga kirish',
    icon: Crown,
    metal: 'gold',
    enamel: ['#9fd0ff', '#2f5bea', '#172b8f'],
    target: 1,
    unit: '',
    value: ({ position }) => (position > 0 && position <= 3 ? 1 : 0),
  },
]

/** How the medals given by a teacher look. Their names and meaning come from the backend. */
export const BADGE_LOOKS: Record<string, { icon: LucideIcon; enamel: Shades }> = {
  star: { icon: Star, enamel: ['#ffe28a', '#ff9f1c', '#c25400'] },
  streak: { icon: Flame, enamel: ['#ffb199', '#f43f3f', '#970f25'] },
  project: { icon: Rocket, enamel: ['#b9b5ff', '#5b4bf0', '#2a1f9c'] },
  helper: { icon: HeartHandshake, enamel: ['#ffb5d8', '#ee3f90', '#8f1058'] },
  speed: { icon: Zap, enamel: ['#93f4ea', '#0fb5ae', '#066468'] },
}

export const badgeLook = (id: string) => BADGE_LOOKS[id] ?? { icon: Award, enamel: ['#a6e0ff', '#1d9bf0', '#0b4f94'] as const }

/** 1-based place among the given students by points; equal points share a place. */
export function positionOf(student: Student, students: Student[]): number {
  return students.filter((s) => s.points > student.points).length + 1
}

export interface AchievementState {
  def: AchievementDef
  value: number
  unlocked: boolean
  /** 0–100 progress towards the target. */
  pct: number
}

export function evaluateAchievements(
  student: Pick<Student, 'points' | 'badges'>,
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
