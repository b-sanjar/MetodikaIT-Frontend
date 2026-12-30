/** The part of the site an address belongs to. Each has a sky, colours and a view of its own (index.css). */
export type Section =
  | 'home'
  | 'journal'
  | 'lessons'
  | 'students'
  | 'leaderboard'
  | 'classes'
  | 'teachers'
  | 'subjects'
  | 'profile'

const SECTIONS: Section[] = ['journal', 'lessons', 'students', 'leaderboard', 'classes', 'teachers', 'subjects', 'profile']

export function sectionOf(pathname: string): Section {
  return SECTIONS.find((s) => pathname.startsWith(`/${s}`)) ?? 'home'
}

export type DayTime = 'dawn' | 'day' | 'sunset' | 'night'

export function dayTime(hour = new Date().getHours()): DayTime {
  if (hour >= 5 && hour < 8) return 'dawn'
  if (hour >= 8 && hour < 17) return 'day'
  if (hour >= 17 && hour < 20) return 'sunset'
  return 'night'
}
