export type Role = 'admin' | 'teacher' | 'viewer'

export interface Subject {
  id: string
  name: string
  code: string
  description: string
  color: string
  icon: string
  order: number
  teacherCount?: number
  lessonCount?: number
}

export interface Teacher {
  id: string
  name: string
  phone: string
  email: string
  classIds: string[]
  login: string
  photo: string
  subjectId?: string | null
  subjectIds?: string[]
  subjectName?: string
  subjectNames?: string[]
}

/** Logged-in identity: an admin/viewer user or a teacher. */
export interface SessionUser {
  id: string
  name: string
  login: string
  role: Role
  title: string
  photo: string
  subjectId?: string | null
  subjectIds?: string[]
  subjectName?: string
  subjectNames?: string[]
  classIds?: string[]
}

export interface ClassGroup {
  id: string
  grade: number
  letter: string
  /** null — rahbari o‘chirilgan/biriktirilmagan sinf */
  teacherId: string | null
  tutorId: string | null
  teacherName?: string
  tutorName?: string
  leaderId?: string | null
  leaderName?: string
}

export interface Student {
  id: string
  name: string
  classId: string
  code?: string
  points: number
  badges: string[]
  previousClassIds?: string[]
}

export interface PublicStudentRank {
  position: number
  total: number
}

export interface PublicStudentRecentEvent {
  id: string
  date: string
  delta: number
  source: 'journal' | 'reward'
  reason: string
  badgeId: string | null
}

export interface ClassOverview {
  classId: string
  lessons: number
  /** Oraliq nazorat weighs double, like in the quarter grade; null before the first grade */
  average: number | null
  attendancePct: number | null
  counts: Record<5 | 4 | 3 | 2, number>
  /** Average grade of the latest lessons, oldest first */
  trend: number[]
}

export interface Attention {
  studentId: string
  classId: string
  average: number | null
  absences: number
  /** The gravest reason first */
  reasons: ('low' | 'falling' | 'absent')[]
}

export interface JournalOverview {
  schoolYear: number
  quarter: number
  classes: ClassOverview[]
  /** The last seven days */
  week: { lessons: number; grades: number; absences: number }
  recent: {
    id: string
    classId: string
    date: string
    lessonTitle: string
    lessonType: LessonType
    average: number | null
    absent: number
  }[]
  /** Students to talk to, the most urgent first */
  attention: Attention[]
  /** Classes with a lesson in the journal today; missing until the server is updated */
  heldToday?: string[]
  /** Every day of the quarter a lesson was held */
  activity: { date: string; lessons: number; grades: number; absences: number }[]
}

export interface PublicStudentData {
  id: string
  name: string
  code: string
  classId: string
  className: string
  grade: number
  letter: string
  points: number
  badges: string[]
  ranks: {
    school: PublicStudentRank
    parallel: PublicStudentRank
    class: PublicStudentRank
  }
  recentEvents: PublicStudentRecentEvent[]
}

export interface PublicLeaderboardEntry {
  studentId: string
  name: string
  classId: string
  className: string
  grade: number
  points: number
  position: number
}

export interface PublicMeta {
  subjects: { id: string; name: string; code?: string; icon?: string; color?: string }[]
  classes: { id: string; grade: number; letter: string; name: string }[]
  badges: BadgeDef[]
}

export type LessonStatus = 'ready' | 'draft'
export type LessonType = 'standard' | 'control' | 'practical'

export interface Lesson {
  id: string
  grade: number
  quarter: number
  order: number
  title: string
  /** Who created the lesson — admin and the author may delete it. */
  authorId: string
  authorName: string
  objective: string
  theory: string[]
  practice: string[]
  homework: string
  equipment: string[]
  outcomes: string[]
  videoUrl: string
  durationMin: number
  status: LessonStatus
  lessonType?: LessonType
  subjectId?: string | null
  subjectName?: string
}

export interface QuarterInfo {
  grade: number
  quarter: number
  skills: string[]
}

export type Attendance = 'keldi' | 'kelmadi' | 'kechikdi' | 'sababli' | 'sababsiz'

/** One conducted lesson in a class journal: a date bound to the taught topic. */
export interface JournalColumn {
  id: string
  classId: string
  date: string
  lessonId: string
  quarter?: number
  lessonType?: LessonType
  subjectId?: string | null
  /** Filled in by GET /journal/board. */
  lessonTitle?: string
}

/** The fields of a lesson the journal needs (GET /journal/board). */
export type LessonSummary = Pick<
  Lesson,
  'id' | 'grade' | 'quarter' | 'order' | 'title' | 'lessonType' | 'status' | 'subjectId' | 'subjectName'
> & { createdAt?: string }

/** A quarter grade the teacher set by hand, in place of the computed one. */
export interface QuarterGradeOverride {
  id: string
  studentId: string
  subjectId: string
  quarter: number
  schoolYear: number
  grade: number
}

export interface JournalBoard {
  classId: string
  quarter: number
  /** The year the school year starts in (2026 = 2026–2027). */
  schoolYear: number
  /** School years the class has lessons in, newest first, always with the current one. */
  schoolYears: number[]
  students: Student[]
  lessons: LessonSummary[]
  columns: JournalColumn[]
  /** Lessons of classes a transferred student came from; they count toward the quarter grade. */
  otherColumns: JournalColumn[]
  entries: JournalEntry[]
  quarterGrades: QuarterGradeOverride[]
}

export interface JournalEntry {
  id: string
  studentId: string
  classId: string
  date: string
  columnId?: string
  lessonId?: string
  grade: number | null
  attendance: Attendance
  needsWork?: boolean
  note?: string
}

export interface BadgeDef {
  id: string
  name: string
  description: string
}

/** One logged points change from /students/{id}/points-history. */
export interface PointsEvent {
  id: string
  date: string
  delta: number
  source: 'journal' | 'reward'
  reason: string
  /** Badge granted together with this event, if any. */
  badgeId: string | null
}

export type LeaderboardPeriod = 'week' | 'month' | 'quarter' | 'all'

export interface LeaderboardEntry {
  studentId: string
  /** Sum of point deltas within the selected period. */
  points: number
  position: number
}

export interface GradeSummary {
  grade: number
  lessonCount: number
  readyCount: number
}

/** A journal cell with its lesson's quarter, type and subject. */
export interface YearEntry extends JournalEntry {
  quarter: number
  lessonType: string
  subjectId: string
  lessonTitle: string
}

export interface QuarterSummary {
  quarter: number
  computed: { grade: number; average: number; count: number } | null
  /** The teacher's own grade, replacing the computed one. */
  override: number | null
  grade: number | null
}

export interface SubjectYearGrades {
  subjectId: string
  subjectName: string
  quarters: QuarterSummary[]
  /** Average of the quarter grades so far; null until a quarter has a grade. */
  year: { grade: number; average: number; quarters: number } | null
}

/** One student's school year (GET /api/students/:id/year, /api/public/year). */
export interface StudentYearReport {
  studentId: string
  schoolYear: number
  schoolYears: number[]
  entries: YearEntry[]
  grades: SubjectYearGrades[]
}

/** Quarter and annual grades of a class (GET /api/journal/year). */
export interface ClassYearGrades {
  classId: string
  schoolYear: number
  students: Student[]
  grades: Record<string, SubjectYearGrades[]>
}

/** One lesson of the weekly timetable (GET /api/schedule). */
export interface ScheduleSlot {
  id: string
  classId: string
  /** 1 Monday … 6 Saturday */
  weekday: number
  /** 1 is the first lesson of the day */
  lesson: number
  subjectId: string | null
  teacherId: string | null
  room: string
}

export interface BellTime {
  start: string
  end: string
}

export interface Schedule {
  slots: ScheduleSlot[]
  bells: BellTime[]
}

export type BackupKind = 'auto' | 'manual' | 'safety' | 'file'

export interface Backup {
  id: string
  kind: BackupKind
  day: string
  reason: string
  counts: Record<string, number>
  size: number
  createdAt: string
}

/** What restoring a backup would do to one part of the data. */
export interface BackupChange {
  /** Returns: it is in the copy, but not in the school now */
  back: number
  /** Turns back to how it was */
  changed: number
  /** Added after the copy, so it goes */
  gone: number
}
