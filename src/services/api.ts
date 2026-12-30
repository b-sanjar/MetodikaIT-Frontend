// Single API layer for the whole app — every request to the backend goes
// through `request()`, which attaches the Bearer token and normalizes errors
// ({ detail } messages come from the backend already in Uzbek).

import type {
  Backup,
  BackupChange,
  BellTime,
  Schedule,
  ScheduleSlot,
  JournalOverview,
  Attendance,
  BadgeDef,
  ClassGroup,
  ClassYearGrades,
  GradeSummary,
  JournalBoard,
  JournalColumn,
  JournalEntry,
  LeaderboardEntry,
  LeaderboardPeriod,
  Lesson,
  LessonType,
  PointsEvent,
  PublicLeaderboardEntry,
  PublicMeta,
  PublicStudentData,
  QuarterGradeOverride,
  QuarterInfo,
  SessionUser,
  Student,
  StudentYearReport,
  Subject,
  Teacher,
} from '../types'

function resolveBaseUrl(): string {
  const envUrl = (import.meta.env.VITE_API_URL || '').trim()
  if (envUrl) return envUrl.replace(/\/+$/, '')
  if (
    typeof window !== 'undefined' &&
    (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
  ) {
    return 'http://localhost:8000'
  }
  // In production the API is reached through the site's own /api (see vercel.json), which saves
  // a CORS preflight round trip on every request.
  return ''
}

const BASE_URL: string = resolveBaseUrl()
const TOKEN_KEY = 'mit:token'
const PARENT_TOKEN_KEY = 'mit:parent_token'
// Older builds stored the PIN itself; it is only cleared now.
const LEGACY_PARENT_CODE_KEY = 'mit:parent_code'
localStorage.removeItem(LEGACY_PARENT_CODE_KEY)

export function hasToken(): boolean {
  return Boolean(localStorage.getItem(TOKEN_KEY))
}

const inFlightGets = new Map<string, Promise<unknown>>()

// Cold start listener callbacks
type ServerStatusListener = (waking: boolean) => void
const statusListeners = new Set<ServerStatusListener>()
let isServerWakingState = false

export function subscribeServerStatus(listener: ServerStatusListener): () => void {
  statusListeners.add(listener)
  listener(isServerWakingState)
  return () => statusListeners.delete(listener)
}

function notifyServerStatus(waking: boolean) {
  if (isServerWakingState !== waking) {
    isServerWakingState = waking
    statusListeners.forEach((fn) => {
      try {
        fn(waking)
      } catch {
        // a failing listener must not stop the others
      }
    })
  }
}

// Background keep-alive to prevent Render free-tier sleep while tab is open
let keepAliveTimer: ReturnType<typeof setInterval> | null = null
export function startKeepAlive(): void {
  if (keepAliveTimer) return
  // Ping /api/health every 4 minutes (Render sleeps after 15 min idle)
  keepAliveTimer = setInterval(() => {
    if (document.visibilityState === 'visible') {
      fetch(`${BASE_URL}/api/health`).catch(() => {})
    }
  }, 4 * 60 * 1000)
}
// Start keep-alive immediately
startKeepAlive()

// Warm up backend immediately on app init
export function warmupServer(): void {
  fetch(`${BASE_URL}/api/health`)
    .then((res) => {
      if (res.ok) notifyServerStatus(false)
    })
    .catch(() => {
      notifyServerStatus(true)
    })
}
warmupServer()

const NO_CONNECTION = 'Server bilan aloqa yo‘q — internetni yoki bepul server uyg‘onishini tekshiring'
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

const unauthorizedListeners = new Set<() => void>()

/** Called when the staff session token is rejected, so the app can return to the login page. */
export function onUnauthorized(listener: () => void): () => void {
  unauthorizedListeners.add(listener)
  return () => unauthorizedListeners.delete(listener)
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- the callers name the type
const readJson = (res: Response): Promise<any> => res.json().catch(() => null)

/**
 * GETs are retried only while the server is unreachable or waking up (network error, 502–504);
 * a 4xx answer is final.
 */
async function request<T>(path: string, options: RequestInit = {}, retries = 2, read = readJson): Promise<T> {
  const isGet = !options.method || options.method.toUpperCase() === 'GET'
  if (isGet && inFlightGets.has(path)) {
    return inFlightGets.get(path) as Promise<T>
  }

  // The parent portal acts as the verified parent even when a teacher is signed in on the same browser.
  const parentToken = path.startsWith('/api/public/') ? localStorage.getItem(PARENT_TOKEN_KEY) : null
  const activeToken = parentToken || localStorage.getItem(TOKEN_KEY)
  const activeKey = parentToken ? PARENT_TOKEN_KEY : TOKEN_KEY

  const reqPromise = (async () => {
    const maxAttempts = isGet ? retries + 1 : 1

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      const isLast = attempt === maxAttempts - 1
      let res: Response
      try {
        res = await fetch(BASE_URL + path, {
          ...options,
          headers: {
            ...(options.body ? { 'Content-Type': 'application/json' } : {}),
            ...(activeToken ? { Authorization: `Bearer ${activeToken}` } : {}),
            ...options.headers,
          },
        })
      } catch {
        if (isLast) break
        notifyServerStatus(true)
        await sleep(2000)
        continue
      }

      if ([502, 503, 504].includes(res.status) && !isLast) {
        notifyServerStatus(true)
        await sleep(2000)
        continue
      }
      notifyServerStatus(false)

      if (res.status === 401 && activeToken) {
        localStorage.removeItem(activeKey)
        if (activeKey === TOKEN_KEY) unauthorizedListeners.forEach((fn) => fn())
      }
      if (res.status === 204) return null as T
      if (!res.ok) throw new Error((await readJson(res))?.detail ?? 'Xatolik yuz berdi')
      return (await read(res)) as T
    }

    notifyServerStatus(false)
    throw new Error(NO_CONNECTION)
  })()

  if (isGet) {
    inFlightGets.set(path, reqPromise)
    const forget = () => inFlightGets.delete(path)
    reqPromise.then(forget, forget)
  }

  return reqPromise
}

// ---------- Auth & profile ----------

// PATCH /api/profile ignores empty strings, so a removed photo is stored as
// this sentinel on the backend and mapped back to '' whenever we read it.
const CLEARED_PHOTO = 'none'

function withPhoto<T extends { photo: string }>(obj: T): T {
  return obj.photo && !obj.photo.startsWith('data:') ? { ...obj, photo: '' } : obj
}

export async function login(loginName: string, password: string): Promise<SessionUser> {
  const { token, user } = await request<{ token: string; user: SessionUser }>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ login: loginName.trim(), password }),
  })
  localStorage.setItem(TOKEN_KEY, token)
  return withPhoto(user)
}

/** Restores the session from the stored token (page refresh). */
export function getMe(): Promise<SessionUser> {
  return request<SessionUser>('/api/auth/me').then(withPhoto)
}

export function logout() {
  // JWT is stateless — dropping the token is enough; the call is best-effort
  request('/api/auth/logout', { method: 'POST' }).catch(() => {})
  localStorage.removeItem(TOKEN_KEY)
}

export interface ProfilePatch {
  name?: string
  phone?: string
  email?: string
  photo?: string
  password?: string
}

export function updateProfile(patch: ProfilePatch): Promise<SessionUser> {
  const body = { ...patch, ...(patch.photo === '' ? { photo: CLEARED_PHOTO } : {}) }
  return request<SessionUser>('/api/profile', { method: 'PATCH', body: JSON.stringify(body) }).then(withPhoto)
}

/** Extra profile fields only teachers have (phone/email). */
export function getTeacherProfile(id: string): Promise<Teacher | null> {
  return request<Teacher | null>(`/api/teachers/${id}/profile`).then((t) => (t ? withPhoto(t) : null))
}

// ---------- Lessons ----------

export function getGradeSummaries(subjectId?: string): Promise<GradeSummary[]> {
  const query = subjectId ? `?subjectId=${encodeURIComponent(subjectId)}` : ''
  return request<GradeSummary[]>(`/api/lessons/summary${query}`)
}

export function getLessonsByGrade(grade: number, subjectId?: string): Promise<Lesson[]> {
  const query = subjectId ? `&subjectId=${encodeURIComponent(subjectId)}` : ''
  return request<Lesson[]>(`/api/lessons?grade=${grade}${query}`)
}

export function getLesson(id: string): Promise<Lesson> {
  return request<Lesson>(`/api/lessons/${id}`)
}

export interface NewLessonInput {
  grade: number
  quarter: number
  title: string
  durationMin?: number
  subjectId?: string | null
  lessonType?: LessonType
}

/** The backend fills the lesson body from a template and sets the author from the token. */
export function addLesson(input: NewLessonInput): Promise<Lesson> {
  return request<Lesson>('/api/lessons', { method: 'POST', body: JSON.stringify(input) })
}

export function updateLesson(id: string, patch: Partial<Lesson>): Promise<Lesson> {
  return request<Lesson>(`/api/lessons/${id}`, { method: 'PATCH', body: JSON.stringify(patch) })
}

export function deleteLesson(id: string): Promise<void> {
  return request<void>(`/api/lessons/${id}`, { method: 'DELETE' })
}

/** Topics of one grade and subject in their new order; one from another quarter moves here. */
export function orderLessons(quarter: number, ids: string[]): Promise<void> {
  return request<void>('/api/lessons/order', { method: 'PUT', body: JSON.stringify({ quarter, ids }) })
}

export function getQuarterInfos(grade: number): Promise<QuarterInfo[]> {
  return request<QuarterInfo[]>(`/api/quarters?grade=${grade}`)
}

// ---------- People & classes ----------

let cachedClasses: { data: ClassGroup[]; time: number } | null = null

export function clearClassCache() {
  cachedClasses = null
}

export async function getClasses(): Promise<ClassGroup[]> {
  const now = Date.now()
  if (cachedClasses && now - cachedClasses.time < 60_000) {
    return cachedClasses.data
  }
  const classes = await request<ClassGroup[]>('/api/classes')
  cachedClasses = { data: classes, time: now }
  return classes
}

export function saveClass(data: Omit<ClassGroup, 'id'> & { id?: string }): Promise<ClassGroup> {
  clearClassCache()
  const body = JSON.stringify({
    grade: data.grade,
    letter: data.letter,
    teacherId: data.teacherId || null,
    tutorId: data.tutorId || null,
  })
  return data.id
    ? request<ClassGroup>(`/api/classes/${data.id}`, { method: 'PATCH', body })
    : request<ClassGroup>('/api/classes', { method: 'POST', body })
}

export function deleteClass(id: string): Promise<void> {
  clearClassCache()
  return request<void>(`/api/classes/${id}`, { method: 'DELETE' })
}

export function getTeachers(): Promise<Teacher[]> {
  return request<Teacher[]>('/api/teachers').then((list) => list.map(withPhoto))
}

export interface TeacherInput {
  id?: string
  name: string
  phone: string
  email: string
  classIds: string[]
  login: string
  password?: string
  subjectId?: string | null
  subjectIds?: string[]
}

export function saveTeacher(data: TeacherInput): Promise<Teacher> {
  const { id, ...fields } = data
  const body = JSON.stringify(fields)
  return id
    ? request<Teacher>(`/api/teachers/${id}`, { method: 'PATCH', body })
    : request<Teacher>('/api/teachers', { method: 'POST', body })
}

export function deleteTeacher(id: string): Promise<void> {
  return request<void>(`/api/teachers/${id}`, { method: 'DELETE' })
}

// ---------- Subjects ----------

let cachedSubjects: { data: Subject[]; time: number } | null = null

export function clearSubjectCache() {
  cachedSubjects = null
}

export async function getSubjects(): Promise<Subject[]> {
  const now = Date.now()
  if (cachedSubjects && now - cachedSubjects.time < 120_000) {
    return cachedSubjects.data
  }
  const subjects = await request<Subject[]>('/api/subjects')
  cachedSubjects = { data: subjects, time: now }
  return subjects
}

export function saveSubject(data: Partial<Subject> & { id?: string }): Promise<Subject> {
  clearSubjectCache()
  const { id, ...fields } = data
  const body = JSON.stringify(fields)
  return id
    ? request<Subject>(`/api/subjects/${id}`, { method: 'PATCH', body })
    : request<Subject>('/api/subjects', { method: 'POST', body })
}

export function orderSubjects(ids: string[]): Promise<void> {
  clearSubjectCache()
  return request<void>('/api/subjects/order', { method: 'PUT', body: JSON.stringify({ ids }) })
}

export function deleteSubject(id: string): Promise<void> {
  clearSubjectCache()
  return request<void>(`/api/subjects/${id}`, { method: 'DELETE' })
}

export function getStudents(classId?: string): Promise<Student[]> {
  return request<Student[]>(`/api/students${classId ? `?classId=${classId}` : ''}`)
}

/** Points and badges are never sent: they change only through the journal and addPoints. */
export function saveStudent(data: Pick<Student, 'name' | 'classId'> & { id?: string }): Promise<Student> {
  const { id, ...fields } = data
  const body = JSON.stringify(fields)
  return id
    ? request<Student>(`/api/students/${id}`, { method: 'PATCH', body })
    : request<Student>('/api/students', { method: 'POST', body })
}

export function deleteStudent(id: string): Promise<void> {
  return request<void>(`/api/students/${id}`, { method: 'DELETE' })
}

export function addPoints(studentId: string, points: number, badgeId?: string, reason?: string): Promise<Student> {
  return request<Student>(`/api/students/${studentId}/points`, {
    method: 'POST',
    body: JSON.stringify({ points, badgeId, reason }),
  })
}

/** Recent point changes, newest first. */
export function getPointsHistory(studentId: string, limit = 20): Promise<PointsEvent[]> {
  return request<PointsEvent[]>(`/api/students/${studentId}/points-history?limit=${limit}`)
}

/** All journal entries of one student across every class, ordered by date. */
export function getStudentYear(studentId: string, schoolYear: number): Promise<StudentYearReport> {
  return request<StudentYearReport>(`/api/students/${encodeURIComponent(studentId)}/year?year=${schoolYear}`)
}

export function getJournalOverview(quarter: number): Promise<JournalOverview> {
  return request<JournalOverview>(`/api/journal/overview?quarter=${quarter}`).then((o) => ({
    ...o,
    // Missing until the server is updated
    attention: o.attention ?? [],
    activity: o.activity ?? [],
  }))
}

export function getClassYear(classId: string, schoolYear: number): Promise<ClassYearGrades> {
  return request<ClassYearGrades>(`/api/journal/year?classId=${encodeURIComponent(classId)}&year=${schoolYear}`)
}

export function getLeaderboard(
  period: LeaderboardPeriod,
  classId?: string,
  subjectId?: string
): Promise<LeaderboardEntry[]> {
  const params = new URLSearchParams()
  params.set('period', period)
  if (classId && classId !== 'all') params.set('classId', classId)
  if (subjectId && subjectId !== 'all') params.set('subjectId', subjectId)
  return request<LeaderboardEntry[]>(`/api/leaderboard?${params.toString()}`)
}

let cachedBadges: BadgeDef[] | null = null

export async function getBadgeDefs(): Promise<BadgeDef[]> {
  if (cachedBadges) return cachedBadges
  const badges = await request<BadgeDef[]>('/api/badges')
  cachedBadges = badges
  return badges
}

// ---------- Journal ----------

export function getJournal(classId: string): Promise<JournalEntry[]> {
  return request<JournalEntry[]>(`/api/journal?classId=${classId}`)
}

export function getJournalColumns(classId: string): Promise<JournalColumn[]> {
  return request<JournalColumn[]>(`/api/journal/columns?classId=${classId}`)
}

export function addJournalColumn(
  classId: string,
  date: string,
  lessonId: string,
  quarter?: number,
  lessonType?: string,
): Promise<JournalColumn & { entries?: JournalEntry[] }> {
  return request<JournalColumn & { entries?: JournalEntry[] }>('/api/journal/columns', {
    method: 'POST',
    body: JSON.stringify({ classId, date, lessonId, quarter, lessonType }),
  })
}

export function deleteJournalColumn(columnId: string): Promise<{ message: string; id: string }> {
  return request<{ message: string; id: string }>(`/api/journal/columns/${columnId}`, {
    method: 'DELETE',
  })
}

/** One class's journal for one quarter: students, lessons held, cells and quarter grades. */
export function getJournalBoard(classId: string, quarter: number, schoolYear: number): Promise<JournalBoard> {
  return request<JournalBoard>(
    `/api/journal/board?classId=${encodeURIComponent(classId)}&quarter=${quarter}&year=${schoolYear}`,
  )
}

/** `grade: null` drops the teacher's grade so the computed one applies again. */
export function setQuarterGrade(
  studentId: string,
  subjectId: string,
  quarter: number,
  schoolYear: number,
  grade: number | null,
): Promise<QuarterGradeOverride | null> {
  return request<QuarterGradeOverride | null>('/api/journal/quarter-grade', {
    method: 'PUT',
    body: JSON.stringify({ studentId, subjectId, quarter, schoolYear, grade }),
  })
}

export function updateJournalColumn(
  columnId: string,
  patch: { lessonId?: string; date?: string; quarter?: number; lessonType?: string },
): Promise<JournalColumn> {
  return request<JournalColumn>(`/api/journal/columns/${columnId}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  })
}

export function setClassLeader(classId: string, leaderId: string | null): Promise<ClassGroup> {
  clearClassCache()
  return request<ClassGroup>(`/api/classes/${classId}/leader`, {
    method: 'PATCH',
    body: JSON.stringify({ leaderId }),
  })
}

/**
 * Upserts a grade/attendance cell; the backend recalculates the student's
 * rating points and returns both the entry and the updated student.
 */
export function setJournalCell(
  classId: string,
  studentId: string,
  date: string,
  patch: {
    grade?: number | null
    attendance?: Attendance
    needsWork?: boolean
    note?: string
    columnId?: string
    lessonId?: string
  },
): Promise<{ entry: JournalEntry; student: Student }> {
  return request<{ entry: JournalEntry; student: Student }>('/api/journal/cell', {
    method: 'PUT',
    body: JSON.stringify({ classId, studentId, date, ...patch }),
  })
}

// ---------- Public Parent Portal ----------

export function getPublicMeta(): Promise<PublicMeta> {
  return request<PublicMeta>('/api/public/meta')
}

/** The child of the verified parent (see verifyParentCode). */
export function getPublicStudent(): Promise<PublicStudentData> {
  return request<PublicStudentData>('/api/public/student')
}

export function getPublicYear(schoolYear: number): Promise<StudentYearReport> {
  return request<StudentYearReport>(`/api/public/year?year=${schoolYear}`)
}

export function getPublicLeaderboard(params: {
  scope?: 'school' | 'parallel' | 'class'
  grade?: number
  classId?: string
  subjectId?: string
  period?: LeaderboardPeriod
}): Promise<PublicLeaderboardEntry[]> {
  const qs = new URLSearchParams()
  if (params.scope) qs.set('scope', params.scope)
  if (params.grade) qs.set('grade', String(params.grade))
  if (params.classId && params.classId !== 'all') qs.set('classId', params.classId)
  if (params.subjectId && params.subjectId !== 'all') qs.set('subjectId', params.subjectId)
  if (params.period && params.period !== 'all') qs.set('period', params.period)

  const query = qs.toString() ? `?${qs.toString()}` : ''
  return request<PublicLeaderboardEntry[]>(`/api/public/leaderboard${query}`)
}

export async function verifyParentCode(code: string): Promise<{ token: string; student: PublicStudentData }> {
  const res = await request<{ token: string; student: PublicStudentData }>('/api/public/verify', {
    method: 'POST',
    body: JSON.stringify({ code: code.trim() }),
  })
  if (res?.token) localStorage.setItem(PARENT_TOKEN_KEY, res.token)
  return res
}

export function logoutParent(): void {
  localStorage.removeItem(PARENT_TOKEN_KEY)
}

export function hasParentSession(): boolean {
  return Boolean(localStorage.getItem(PARENT_TOKEN_KEY))
}

// ---------- Timetable ----------

export function getSchedule(): Promise<Schedule> {
  return request<Schedule>('/api/schedule')
}

/** Adds a lesson to the timetable, or changes the one with this id. */
export async function saveSlot(slot: Partial<ScheduleSlot>): Promise<ScheduleSlot> {
  const { id, ...fields } = slot
  const body = JSON.stringify(fields)
  return id
    ? (await request<ScheduleSlot[]>(`/api/schedule/${id}`, { method: 'PATCH', body }))[0]
    : request<ScheduleSlot>('/api/schedule', { method: 'POST', body })
}

/** Two lessons of the timetable change places. */
export function swapSlots(id: string, swapWith: string): Promise<ScheduleSlot[]> {
  return request<ScheduleSlot[]>(`/api/schedule/${id}`, { method: 'PATCH', body: JSON.stringify({ swapWith }) })
}

export function deleteSlot(id: string): Promise<void> {
  return request<void>(`/api/schedule/${id}`, { method: 'DELETE' })
}

export function saveBells(times: BellTime[]): Promise<BellTime[]> {
  return request<BellTime[]>('/api/schedule/bells', { method: 'PUT', body: JSON.stringify({ times }) })
}

// ---------- Backups ----------

export function getBackups(): Promise<Backup[]> {
  return request<Backup[]>('/api/backups')
}

export function createBackup(): Promise<{ id: string }> {
  return request<{ id: string }>('/api/backups', { method: 'POST', body: '{}' })
}

export function getBackupFile(id: string): Promise<Blob> {
  return request<Blob>(`/api/backups/${id}/file`, {}, 2, (res) => res.blob())
}

export function importBackup(file: File): Promise<{ id: string }> {
  return request<{ id: string }>('/api/backups/import', { method: 'POST', body: file, headers: { 'Content-Type': 'application/gzip' } })
}

export function compareBackup(id: string): Promise<Record<string, BackupChange>> {
  return request<Record<string, BackupChange>>(`/api/backups/${id}/compare`)
}

export function restoreBackup(id: string): Promise<{ safetyId: string }> {
  return request<{ safetyId: string }>(`/api/backups/${id}/restore`, { method: 'POST', body: '{}' })
}
