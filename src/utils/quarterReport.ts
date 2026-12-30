import type { StudentQuarterGrade } from '../components/journal/grades'
import type { JournalBoard, JournalColumn, JournalEntry, SessionUser, Student } from '../types'
import { computeQuarterGrade } from './quarterGrade'

export interface BoardSubject {
  id: string
  name: string
}

/** Subjects taught in this grade; a teacher sees their own when they teach any of them here. */
export function boardSubjects(board: JournalBoard, user: SessionUser | null): BoardSubject[] {
  const names = new Map<string, string>()
  for (const l of board.lessons) names.set(l.subjectId ?? '', l.subjectName || 'Fan')
  for (const c of [...board.columns, ...board.otherColumns]) {
    if (!names.has(c.subjectId ?? '')) names.set(c.subjectId ?? '', 'Boshqa fan')
  }
  let ids = [...names.keys()]
  const mine = user?.role === 'admin' ? [] : ids.filter((id) => (user?.subjectIds || []).includes(id))
  if (mine.length) ids = mine
  return ids.map((id) => ({ id, name: names.get(id)! }))
}

const ofSubject = (columns: JournalColumn[], subjectId: string) => columns.filter((c) => (c.subjectId ?? '') === subjectId)

const entriesByCell = (board: JournalBoard) =>
  new Map(board.entries.filter((e) => e.columnId).map((e) => [`${e.studentId}:${e.columnId}`, e]))

export function studentQuarterGrades(board: JournalBoard, subjectId: string): Map<string, StudentQuarterGrade> {
  const entries = entriesByCell(board)
  const columns = ofSubject(board.columns, subjectId)
  const others = ofSubject(board.otherColumns, subjectId)
  return new Map(
    board.students.map((s) => {
      const grade = (c: JournalColumn) => entries.get(`${s.id}:${c.id}`)?.grade
      return [
        s.id,
        {
          computed: computeQuarterGrade([...columns, ...others].map((c) => ({ grade: grade(c), lessonType: c.lessonType }))),
          override: board.quarterGrades.find((g) => g.studentId === s.id && g.subjectId === subjectId)?.grade ?? null,
          carried: others.filter((c) => grade(c)).length,
        },
      ]
    }),
  )
}

export interface StudentReport {
  student: Student
  /** The class's lessons and, for a transferred student, those of the old class they have a mark in */
  lessons: { column: JournalColumn; entry?: JournalEntry }[]
  /** How many of each grade */
  counts: Record<number, number>
  excused: number
  unexcused: number
  late: number
  /** Lessons with a mark, and those the student came to */
  marked: number
  present: number
  average: number | null
  grade: number | null
}

export interface QuarterReport {
  lessons: number
  rows: StudentReport[]
  graded: number
  /** Percent of the graded students with 4–5, and with 3–5 */
  quality: number | null
  success: number | null
  attendance: number | null
  average: number | null
}

const percent = (part: number, whole: number) => (whole ? Math.round((part / whole) * 100) : null)
const sum = <T>(items: T[], of: (item: T) => number) => items.reduce((total, item) => total + of(item), 0)

export function quarterReport(board: JournalBoard, subjectId: string): QuarterReport {
  const entries = entriesByCell(board)
  const grades = studentQuarterGrades(board, subjectId)
  const columns = ofSubject(board.columns, subjectId)
  const others = ofSubject(board.otherColumns, subjectId)

  const rows = board.students.map((student): StudentReport => {
    const entryOf = (c: JournalColumn) => entries.get(`${student.id}:${c.id}`)
    const lessons = [...columns, ...others.filter(entryOf)]
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((column) => ({ column, entry: entryOf(column) }))
    const own = lessons.flatMap((l) => l.entry ?? [])
    const count = (test: (e: JournalEntry) => boolean) => own.filter(test).length
    const quarter = grades.get(student.id)
    const excused = count((e) => e.attendance === 'sababli')
    const unexcused = count((e) => e.attendance === 'sababsiz' || e.attendance === 'kelmadi')
    return {
      student,
      lessons,
      counts: Object.fromEntries([5, 4, 3, 2].map((g) => [g, count((e) => e.grade === g)])),
      excused,
      unexcused,
      late: count((e) => e.attendance === 'kechikdi'),
      marked: own.length,
      present: own.length - excused - unexcused,
      average: quarter?.computed?.average ?? null,
      grade: quarter?.override ?? quarter?.computed?.grade ?? null,
    }
  })

  const graded = rows.filter((r) => r.grade !== null)
  const withAverage = rows.filter((r) => r.average !== null)
  return {
    lessons: columns.length,
    rows,
    graded: graded.length,
    quality: percent(graded.filter((r) => r.grade! >= 4).length, graded.length),
    success: percent(graded.filter((r) => r.grade! >= 3).length, graded.length),
    attendance: percent(sum(rows, (r) => r.present), sum(rows, (r) => r.marked)),
    average: withAverage.length ? sum(withAverage, (r) => r.average!) / withAverage.length : null,
  }
}
