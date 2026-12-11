import { todayISO } from './format'

// A school year runs from 1 September to 31 August and is named by the year it starts in
// (2026 = the 2026–2027 school year). Mirrors backend `utils/schoolYear.ts`.

export function schoolYearOf(date: string): number {
  const year = Number(date.slice(0, 4))
  return Number(date.slice(5, 7)) >= 9 ? year : year - 1
}

export function currentSchoolYear(): number {
  return schoolYearOf(todayISO())
}

export function schoolYearRange(year: number): { from: string; to: string } {
  return { from: `${year}-09-01`, to: `${year + 1}-08-31` }
}

export function schoolYearLabel(year: number): string {
  return `${year}–${year + 1}`
}
