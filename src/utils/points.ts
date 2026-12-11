import type { Attendance } from '../types'

// Display-only copy of the rating rules; the backend does the actual math
// when a journal cell is saved (see API_ENDPOINTS.md, PUT /api/journal/cell).
export const POINT_RULES = [
  { label: 'Darsda «5» baho', value: '+15 ball' },
  { label: 'Darsda «4» baho', value: '+10 ball' },
  { label: 'Darsda «3» baho', value: '+5 ball' },
  { label: 'Darsda «2» baho (jarima)', value: '-10 ball' },
  { label: 'Darsga kelgani uchun', value: '+2 ball' },
  { label: 'Kechikib kelgani uchun', value: '+1 ball' },
  { label: 'O‘qituvchi rag‘bati (faollik, loyiha...)', value: '+5…+50 ball' },
  { label: 'O‘qituvchi jazosi / intizom', value: '-5…-20 ball' },
]

const GRADE_POINTS: Record<number, number> = { 5: 15, 4: 10, 3: 5 }
const ATTENDANCE_POINTS: Partial<Record<Attendance, number>> = { keldi: 2, kechikdi: 1 }

/** Points one journal cell is worth; mirrors cellPoints in the backend's pointsService. */
export function cellPoints(grade: number | null | undefined, attendance: Attendance): number {
  if (grade === 2) return -10
  return (grade ? GRADE_POINTS[grade] ?? 0 : 0) + (ATTENDANCE_POINTS[attendance] ?? 0)
}
