import type { QuarterGradeResult } from '../../utils/quarterGrade'

export const GRADE_TONES: Record<number, string> = {
  5: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-400/20 dark:text-emerald-200',
  4: 'bg-primary-100 text-primary-700 dark:bg-primary-400/20 dark:text-primary-200',
  3: 'bg-amber-100 text-amber-800 dark:bg-amber-400/20 dark:text-amber-200',
  2: 'bg-red-100 text-red-800 dark:bg-red-400/20 dark:text-red-200',
}

export const GRADE_TEXT: Record<number, string> = {
  5: 'text-emerald-700 dark:text-emerald-300',
  4: 'text-primary-600 dark:text-primary-300',
  3: 'text-amber-800 dark:text-amber-300',
  2: 'text-red-600 dark:text-red-300',
}

export const GRADE_BAR: Record<number, string> = {
  5: 'bg-emerald-600 dark:bg-emerald-400',
  4: 'bg-primary-500 dark:bg-primary-400',
  3: 'bg-amber-400 dark:bg-amber-300',
  2: 'bg-red-500 dark:bg-red-400',
}

export interface StudentQuarterGrade {
  computed: QuarterGradeResult | null
  override: number | null
  /** Grades from the classes a transferred student came from. */
  carried: number
}
