import type { QuarterGradeResult } from '../../utils/quarterGrade'

export const GRADE_TONES: Record<number, string> = {
  5: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
  4: 'bg-primary-500/15 text-primary-700 dark:text-primary-300',
  3: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
  2: 'bg-red-500/15 text-red-700 dark:text-red-300',
}

export interface StudentQuarterGrade {
  computed: QuarterGradeResult | null
  override: number | null
  /** Grades from the classes a transferred student came from. */
  carried: number
}
