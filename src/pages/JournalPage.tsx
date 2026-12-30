import { useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { AlertCircle, CalendarPlus, Check, Clock3, Crown, Download, FileCheck, RefreshCw, X } from 'lucide-react'
import * as api from '../services/api'
import { QUARTER_NAMES } from '../data/curriculum'
import { useFetch } from '../hooks/useFetch'
import {
  invalidateBoards,
  prefetchBoard,
  journalClassToOpen,
  rememberJournalClass,
  updateBoard,
  useJournalBoard,
} from '../hooks/useJournalBoard'
import { useNow } from '../hooks/useNow'
import { useSchedule } from '../hooks/useSchedule'
import { useAuth } from '../context/AuthContext'
import { useQuarter } from '../context/QuarterContext'
import { currentSchoolYear, schoolYearLabel } from '../utils/schoolYear'
import Button from '../components/Button'
import Card from '../components/Card'
import Modal from '../components/Modal'
import PageHeader from '../components/PageHeader'
import StudentEditModal from '../components/StudentEditModal'
import StudentProfileModal from '../components/StudentProfileModal'
import YearGradesTable from '../components/journal/YearGradesTable'
import CellEditor, { type CellTarget, type CellValues } from '../components/journal/CellEditor'
import JournalGrid, { type QuickMark } from '../components/journal/JournalGrid'
import type { StudentQuarterGrade } from '../components/journal/grades'
import LessonFormModal, { type LessonFormValues } from '../components/journal/LessonFormModal'
import QuarterGradeModal from '../components/journal/QuarterGradeModal'
import { Field, Select } from '../components/Field'
import Segmented from '../components/Segmented'
import { EmptyState, ErrorState, Spinner } from '../components/States'
import { formatDateShort } from '../utils/format'
import { teachesClass } from '../utils/access'
import { classLabel as classLabelOf, classTone } from '../utils/classes'
import { cn } from '../utils/cn'
import { downloadJournal } from '../utils/journalCsv'
import { cellPoints } from '../utils/points'
import { teachingNow } from '../utils/timetable'
import { computeQuarterGrade } from '../utils/quarterGrade'
import type { BadgeDef, JournalBoard, JournalColumn, JournalEntry, Student } from '../types'

const SUBJECT_KEY = 'mit:journal_subject'
const PREFETCH_LIMIT = 8

function remember(key: string, value: string) {
  try {
    localStorage.setItem(key, value)
  } catch {
    // private mode: the choice lasts for this tab only
  }
}

function byDate(a: JournalColumn, b: JournalColumn) {
  return a.date.localeCompare(b.date) || a.id.localeCompare(b.id)
}

function withEntry(board: JournalBoard, entry: JournalEntry): JournalBoard {
  return {
    ...board,
    entries: [...board.entries.filter((e) => !(e.studentId === entry.studentId && e.columnId === entry.columnId)), entry],
  }
}

function Key({ children }: { children: string }) {
  return (
    <kbd className="rounded border border-gray-300 bg-gray-50 px-1.5 py-0.5 font-sans font-bold text-gray-800 dark:border-edge dark:bg-surface-2 dark:text-gray-100">
      {children}
    </kbd>
  )
}

// Past this many classes the tabs give way to a list.
const MAX_CLASS_TABS = 10

export default function JournalPage() {
  const { user, isAdmin } = useAuth()
  const { quarter, setQuarter } = useQuarter()
  const location = useLocation()
  const navigate = useNavigate()

  const [classId, setClassId] = useState(() => journalClassToOpen(user))
  // The quick search can pick another class while the journal is already open.
  const [visit, setVisit] = useState(location.key)
  if (visit !== location.key) {
    setVisit(location.key)
    setClassId(journalClassToOpen(user))
  }
  // «Dars o‘tish» on the home page opens the form here, once; a page reload must not open it again.
  const [lessonAsked, setLessonAsked] = useState(() => Boolean(location.state?.newLesson))
  useEffect(() => {
    if (location.state) navigate(location.pathname, { replace: true, state: null })
  }, [location, navigate])
  const [subjectId, setSubjectId] = useState(() => localStorage.getItem(SUBJECT_KEY) ?? '')
  // The journal always opens on the current school year; earlier years are read-only.
  const [schoolYear, setSchoolYear] = useState(currentSchoolYear)
  const isPastYear = schoolYear !== currentSchoolYear()
  // "Yillik": the quarter and annual grades of the whole school year instead of one quarter's lessons.
  const [yearView, setYearView] = useState(false)
  const [editingStudent, setEditingStudent] = useState<Student | null>(null)

  const [cell, setCell] = useState<CellTarget | null>(null)
  const [lessonForm, setLessonForm] = useState<{ column?: JournalColumn } | null>(null)
  const [deleting, setDeleting] = useState<JournalColumn | null>(null)
  const [deleteBusy, setDeleteBusy] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const [quarterGradeFor, setQuarterGradeFor] = useState<Student | null>(null)
  const [inspect, setInspect] = useState<Student | null>(null)
  const [saveError, setSaveError] = useState<string | null>(null)

  const [leaderModal, setLeaderModal] = useState(false)
  const [leaderId, setLeaderId] = useState('')
  const [leaderBusy, setLeaderBusy] = useState(false)
  const [leaderError, setLeaderError] = useState<string | null>(null)

  const [badgeDefs, setBadgeDefs] = useState<BadgeDef[]>([])
  useEffect(() => {
    api.getBadgeDefs().then(setBadgeDefs).catch(() => setBadgeDefs([]))
  }, [])

  const classesQuery = useFetch(() => api.getClasses())
  const availableClasses = useMemo(
    () => (classesQuery.data || []).filter((c) => teachesClass(user, c)),
    [classesQuery.data, user],
  )
  const schedule = useSchedule().data
  const nowClassId = teachingNow(schedule, user, useNow())?.slot.classId
  const activeClass = availableClasses.find((c) => c.id === classId) ?? availableClasses[0]
  const classLabel = activeClass ? classLabelOf(activeClass) : ''

  const board = useJournalBoard(activeClass?.id, quarter, schoolYear)
  const data = board.data
  const yearGrades = useFetch(
    () => (yearView && activeClass ? api.getClassYear(activeClass.id, schoolYear) : Promise.resolve(null)),
    [yearView, activeClass?.id, schoolYear],
  )

  const refreshAfterStudentChange = () => {
    invalidateBoards()
    board.reload()
    if (yearView) yearGrades.reload()
  }

  // Once this class is on screen, load the teacher's other classes so switching is instant.
  const boardReady = data !== null
  useEffect(() => {
    if (!boardReady) return
    availableClasses.slice(0, PREFETCH_LIMIT).forEach((c) => prefetchBoard(c.id, quarter, schoolYear))
  }, [boardReady, availableClasses, quarter, schoolYear])

  const canGrade = !isPastYear && !!activeClass && teachesClass(user, activeClass)
  const canManageLeader = isAdmin || (user?.role === 'teacher' && activeClass?.teacherId === user.id)

  // Subjects taught in this grade; a teacher sees their own when they teach any of them here.
  const subjects = useMemo(() => {
    if (!data) return []
    const names = new Map<string, string>()
    for (const l of data.lessons) names.set(l.subjectId ?? '', l.subjectName || 'Fan')
    for (const c of [...data.columns, ...data.otherColumns]) {
      if (!names.has(c.subjectId ?? '')) names.set(c.subjectId ?? '', 'Boshqa fan')
    }
    let ids = [...names.keys()]
    const mine = isAdmin ? [] : ids.filter((id) => (user?.subjectIds || []).includes(id))
    if (mine.length) ids = mine
    return ids.map((id) => ({ id, name: names.get(id)! }))
  }, [data, isAdmin, user])
  const activeSubject = subjects.some((s) => s.id === subjectId) ? subjectId : subjects[0]?.id ?? ''
  const ofSubject = (c: { subjectId?: string | null }) => (c.subjectId ?? '') === activeSubject

  const columns = useMemo(() => (data?.columns ?? []).filter(ofSubject), [data, activeSubject]) // eslint-disable-line react-hooks/exhaustive-deps
  const otherColumns = useMemo(() => (data?.otherColumns ?? []).filter(ofSubject), [data, activeSubject]) // eslint-disable-line react-hooks/exhaustive-deps
  // The topic added last comes first
  const quarterLessons = useMemo(
    () =>
      (data?.lessons ?? [])
        .filter((l) => l.quarter === quarter && ofSubject(l))
        .sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? '') || b.order - a.order),
    [data, quarter, activeSubject], // eslint-disable-line react-hooks/exhaustive-deps
  )
  const heldLessonIds = useMemo(() => new Set(columns.map((c) => c.lessonId)), [columns])

  const entryMap = useMemo(() => {
    const map = new Map<string, JournalEntry>()
    for (const e of data?.entries ?? []) if (e.columnId) map.set(`${e.studentId}:${e.columnId}`, e)
    return map
  }, [data])
  const entryFor = (studentId: string, columnId: string) => entryMap.get(`${studentId}:${columnId}`)

  const quarterGrades = useMemo(() => {
    const map = new Map<string, StudentQuarterGrade>()
    for (const s of data?.students ?? []) {
      const grade = (c: JournalColumn) => entryMap.get(`${s.id}:${c.id}`)?.grade
      const cells = [...columns, ...otherColumns].map((c) => ({ grade: grade(c), lessonType: c.lessonType }))
      map.set(s.id, {
        computed: computeQuarterGrade(cells),
        override:
          data!.quarterGrades.find((g) => g.studentId === s.id && g.subjectId === activeSubject)?.grade ?? null,
        carried: otherColumns.filter((c) => grade(c)).length,
      })
    }
    return map
  }, [data, columns, otherColumns, entryMap, activeSubject])

  const selectClass = (id: string) => {
    setClassId(id)
    rememberJournalClass(id)
  }
  const selectSubject = (id: string) => {
    setSubjectId(id)
    remember(SUBJECT_KEY, id)
  }

  // A grade shows at once; the save runs in the background and is undone if it fails.
  const saveCell = (target: CellTarget, values: CellValues) => {
    if (!activeClass) return
    const key = board.key
    setCell(null)
    updateBoard(key, (b) =>
      withEntry(b, {
        id: target.entry?.id ?? `temp-${target.studentId}-${target.columnId}`,
        classId: activeClass.id,
        studentId: target.studentId,
        date: target.date,
        columnId: target.columnId,
        ...values,
      }),
    )
    api
      .setJournalCell(activeClass.id, target.studentId, target.date, { ...values, columnId: target.columnId })
      .then(({ entry, student }) =>
        updateBoard(key, (b) => ({
          ...withEntry(b, entry),
          students: b.students.map((s) => (s.id === student.id ? { ...s, points: student.points, badges: student.badges } : s)),
        })),
      )
      .catch((err: unknown) => {
        updateBoard(key, (b) =>
          target.entry
            ? withEntry(b, target.entry)
            : { ...b, entries: b.entries.filter((e) => !(e.studentId === target.studentId && e.columnId === target.columnId)) },
        )
        setSaveError(`${target.studentName} (${formatDateShort(target.date)}): ${err instanceof Error ? err.message : 'saqlanmadi'}`)
      })
  }

  const targetOf = (s: Student, col: JournalColumn): CellTarget => ({
    studentId: s.id,
    studentName: s.name,
    columnId: col.id,
    date: col.date,
    lessonTitle: col.lessonTitle ?? 'Mavzu',
    isControl: col.lessonType === 'control',
    entry: entryFor(s.id, col.id),
  })

  // From the keyboard: only what the key says changes, a note stays.
  const quickMark = (s: Student, col: JournalColumn, change: QuickMark) => {
    const target = targetOf(s, col)
    const { entry } = target
    const late = entry?.attendance === 'kechikdi'
    saveCell(target, {
      grade: change.grade ?? null,
      attendance: change.attendance ?? (late ? 'kechikdi' : 'keldi'),
      needsWork: entry?.needsWork ?? false,
      note: entry?.note ?? '',
    })
  }

  const submitLesson = async (values: LessonFormValues) => {
    if (!activeClass) return
    const key = board.key
    const lessonTitle = quarterLessons.find((l) => l.id === values.lessonId)?.title
    const editing = lessonForm?.column
    if (editing) {
      const saved = await api.updateJournalColumn(editing.id, values)
      updateBoard(key, (b) => ({
        ...b,
        columns: b.columns
          .map((c) => (c.id === editing.id ? { ...c, ...saved, lessonTitle: lessonTitle ?? c.lessonTitle } : c))
          .filter((c) => (c.quarter ?? quarter) === quarter)
          .sort(byDate),
        entries: b.entries.map((e) => (e.columnId === editing.id ? { ...e, date: saved.date, lessonId: saved.lessonId } : e)),
      }))
    } else {
      const { entries = [], ...column } = await api.addJournalColumn(
        activeClass.id,
        values.date,
        values.lessonId,
        quarter,
        values.lessonType,
      )
      const present = new Set(entries.map((e) => e.studentId))
      updateBoard(key, (b) => ({
        ...b,
        columns: [...b.columns, { ...column, lessonTitle }].sort(byDate),
        entries: [...b.entries, ...entries],
        students: b.students.map((s) => (present.has(s.id) ? { ...s, points: s.points + cellPoints(null, 'keldi') } : s)),
      }))
    }
    closeLessonForm()
  }

  const confirmDelete = async () => {
    if (!deleting) return
    const key = board.key
    const column = deleting
    setDeleteBusy(true)
    setDeleteError(null)
    try {
      await api.deleteJournalColumn(column.id)
      updateBoard(key, (b) => {
        const back = new Map<string, number>()
        for (const e of b.entries) if (e.columnId === column.id) back.set(e.studentId, cellPoints(e.grade, e.attendance))
        return {
          ...b,
          columns: b.columns.filter((c) => c.id !== column.id),
          entries: b.entries.filter((e) => e.columnId !== column.id),
          students: b.students.map((s) => (back.has(s.id) ? { ...s, points: s.points - back.get(s.id)! } : s)),
        }
      })
      setDeleting(null)
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : 'Darsni bekor qilib bo‘lmadi')
    } finally {
      setDeleteBusy(false)
    }
  }

  const saveQuarterGrade = async (grade: number | null) => {
    if (!quarterGradeFor) return
    const key = board.key
    const student = quarterGradeFor
    const saved = await api.setQuarterGrade(student.id, activeSubject, quarter, schoolYear, grade)
    updateBoard(key, (b) => ({
      ...b,
      quarterGrades: [
        ...b.quarterGrades.filter((g) => !(g.studentId === student.id && g.subjectId === activeSubject)),
        ...(saved ? [saved] : []),
      ],
    }))
    setQuarterGradeFor(null)
  }

  const saveLeader = async () => {
    if (!activeClass) return
    setLeaderBusy(true)
    setLeaderError(null)
    try {
      await api.setClassLeader(activeClass.id, leaderId || null)
      classesQuery.reload()
      setLeaderModal(false)
    } catch (err) {
      setLeaderError(err instanceof Error ? err.message : 'Sardorni saqlab bo‘lmadi')
    } finally {
      setLeaderBusy(false)
    }
  }

  const openLessonForm = () => setLessonForm({})

  const closeLessonForm = () => {
    setLessonForm(null)
    setLessonAsked(false)
  }
  const openForm = lessonForm ?? (lessonAsked && canGrade && data ? {} : null)

  return (
    <div className="lg:-mb-8 lg:flex lg:h-[calc(100dvh-1.75rem)] lg:flex-col">
      <PageHeader
        compact
        title="Jurnal"
        actions={
          canGrade &&
          data && (
            <Button variant="gold" onClick={openLessonForm}>
              <CalendarPlus size={18} aria-hidden /> Dars o‘tish
            </Button>
          )
        }
      >
        {availableClasses.length > 0 && (
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between xl:pl-6">
            <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Sinf">
              {availableClasses.length > MAX_CLASS_TABS ? (
                <Select
                  aria-label="Sinf"
                  value={activeClass?.id}
                  onChange={(e) => selectClass(e.target.value)}
                  className="w-auto! font-bold"
                >
                  {availableClasses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {classLabelOf(c)} sinf
                    </option>
                  ))}
                </Select>
              ) : (
                availableClasses.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => selectClass(c.id)}
                    aria-pressed={c.id === activeClass?.id}
                    className={cn(
                      'h-11 cursor-pointer rounded-xl px-3.5 text-base font-bold xl:max-2xl:px-2.5 xl:max-2xl:text-sm text-white transition-transform hover:-translate-y-0.5',
                      c.id === activeClass?.id
                        ? `tone-fill ring-2 ring-white tone-${classTone(c)}`
                        : 'bg-[color-mix(in_srgb,var(--sky-1)_70%,transparent)] hover:bg-(--sky-1)',
                    )}
                  >
                    {classLabelOf(c)}
                    {c.id === nowClassId && (
                      <span title="Jadval bo‘yicha hozir shu sinfda dars" className="ml-1.5 inline-block h-2.5 w-2.5 rounded-full bg-gold align-middle">
                        <span className="sr-only">hozir dars</span>
                      </span>
                    )}
                  </button>
                ))
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2 text-gray-900">
              {subjects.length > 1 && (
                <Select
                  aria-label="Fan"
                  value={activeSubject}
                  onChange={(e) => selectSubject(e.target.value)}
                  className="w-auto! min-w-40"
                >
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </Select>
              )}
              {data && data.schoolYears.length > 1 && (
                <Select
                  aria-label="O‘quv yili"
                  value={schoolYear}
                  onChange={(e) => setSchoolYear(Number(e.target.value))}
                  className="w-auto!"
                >
                  {data.schoolYears.map((y) => (
                    <option key={y} value={y}>
                      {schoolYearLabel(y)} o‘quv yili
                    </option>
                  ))}
                </Select>
              )}
              <Segmented<number | 'year'>
                label="Chorak"
                value={yearView ? 'year' : quarter}
                onChange={(v) => {
                  if (v !== 'year') setQuarter(v)
                  setYearView(v === 'year')
                }}
                options={[
                  ...QUARTER_NAMES.map((name, i) => ({ value: i + 1, label: name, short: name.split(' ')[0] })),
                  { value: 'year' as const, label: 'Yillik' },
                ]}
              />
            </div>
          </div>
        )}
      </PageHeader>

      {classesQuery.loading ? (
        <Card>
          <Spinner label="Sinflar yuklanmoqda…" />
        </Card>
      ) : classesQuery.error ? (
        <Card>
          <ErrorState message={classesQuery.error} onRetry={classesQuery.reload} />
        </Card>
      ) : !availableClasses.length ? (
        <Card>
          <EmptyState
            title="Sizga hali sinf biriktirilmagan"
            hint="Dars o‘tish uchun administrator sizni sinfga biriktirishi kerak."
          />
        </Card>
      ) : (
        <div className="flex min-h-0 flex-col gap-3 lg:flex-1">
          {isPastYear && (
            <div className="relative flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-900 dark:bg-[#2c2412] dark:text-amber-200">
              <span>
                {schoolYearLabel(schoolYear)} o‘quv yili jurnalini ko‘ryapsiz. Uni o‘zgartirib bo‘lmaydi.
              </span>
              <button
                type="button"
                onClick={() => setSchoolYear(currentSchoolYear())}
                className="font-semibold underline-offset-2 hover:underline"
              >
                Joriy o‘quv yiliga qaytish
              </button>
            </div>
          )}

          {saveError && (
            <div role="alert" className="relative flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
              <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden />
              <span className="flex-1">Baho saqlanmadi: {saveError}. Qaytadan qo‘yib ko‘ring.</span>
              <button type="button" onClick={() => setSaveError(null)} aria-label="Yopish" className="shrink-0">
                <X size={16} />
              </button>
            </div>
          )}

          {board.loading ? (
            <Card>
              <Spinner label="Jurnal yuklanmoqda…" />
            </Card>
          ) : board.error || !data ? (
            <Card>
              <ErrorState message={board.error ?? 'Jurnalni yuklab bo‘lmadi'} onRetry={board.reload} />
            </Card>
          ) : !data.students.length ? (
            <Card>
              <EmptyState title="Bu sinfda o‘quvchi yo‘q" hint="«O‘quvchilar» bo‘limida sinfga o‘quvchi qo‘shing." />
            </Card>
          ) : (
            <Card className="-mx-4 flex min-h-0 flex-col overflow-hidden rounded-none! sm:-mx-6 lg:flex-1 lg:rounded-t-2xl!">
          {activeClass && (
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1 border-b border-gray-200 px-4 py-2.5 text-sm dark:border-edge text-gray-600 dark:text-gray-300">
              <span>
                Sinf rahbari: <strong className="font-semibold text-gray-900 dark:text-white">{activeClass.teacherName || 'belgilanmagan'}</strong>
              </span>
              <span>{data ? `${data.students.length} o‘quvchi` : ''}</span>
              <span className="inline-flex items-center gap-1.5">
                <Crown size={14} className="text-amber-500" aria-hidden />
                Sardor: <strong className="font-semibold text-gray-900 dark:text-white">{activeClass.leaderName || 'belgilanmagan'}</strong>
                {canManageLeader && (
                  <button
                    type="button"
                    onClick={() => {
                      setLeaderId(activeClass.leaderId || '')
                      setLeaderError(null)
                      setLeaderModal(true)
                    }}
                    className="text-primary-600 hover:underline dark:text-primary-400"
                  >
                    {activeClass.leaderId ? 'o‘zgartirish' : 'belgilash'}
                  </button>
                )}
              </span>
              {!yearView && columns.length > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    downloadJournal(`${activeClass.grade}-${activeClass.letter} ${quarter}-chorak`, data.students, columns, entryFor, quarterGrades)
                  }
                  className="ml-auto inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 font-semibold text-primary-700 transition-colors hover:bg-primary-100 dark:text-primary-200 dark:hover:bg-white/10"
                >
                  <Download size={16} aria-hidden /> Excelga yuklash
                </button>
              )}
              {board.refreshing && (
                <span className="inline-flex items-center gap-1 text-xs text-gray-400">
                  <RefreshCw size={12} className="animate-spin" aria-hidden /> yangilanmoqda
                </span>
              )}
            </div>
          )}
              {yearView ? (
                yearGrades.loading && !yearGrades.data ? (
                  <Spinner label="Yillik baholar hisoblanmoqda…" />
                ) : yearGrades.error || !yearGrades.data ? (
                  <ErrorState message={yearGrades.error ?? 'Yillik baholarni yuklab bo‘lmadi'} onRetry={yearGrades.reload} />
                ) : (
                  <>
                    <p className="border-b border-gray-200 px-4 py-2.5 text-[13px] text-gray-600 dark:border-edge dark:text-gray-300">
                      {schoolYearLabel(schoolYear)} o‘quv yili. Yillik baho shu vaqtgacha chiqqan chorak baholarining
                      o‘rtachasi. Chorak nomini bosib, o‘sha chorak jurnalini oching.
                    </p>
                    <YearGradesTable
                      students={yearGrades.data.students}
                      grades={yearGrades.data.grades}
                      subjectId={activeSubject}
                      leaderId={activeClass?.leaderId}
                      onQuarter={(q) => {
                        setQuarter(q)
                        setYearView(false)
                      }}
                      onStudent={setInspect}
                      onEditStudent={isAdmin ? setEditingStudent : undefined}
                    />
                  </>
                )
              ) : (
                <>
                {columns.length === 0 && (
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 px-4 py-3 text-sm text-gray-600 dark:border-edge dark:text-gray-300">
                    <p>
                      {isPastYear
                        ? `${schoolYearLabel(schoolYear)} o‘quv yilining ${quarter}-choragida dars o‘tilmagan.`
                        : `${quarter}-chorakda hali dars o‘tilmagan.${canGrade ? ' «Dars o‘tish» tugmasi bilan birinchi ustunni oching.' : ''}`}
                      {otherColumns.length > 0 &&
                        ' Boshqa sinfdan ko‘chib kelgan o‘quvchilarning u yerdagi baholari chorak bahosida hisobga olingan.'}
                    </p>
                  </div>
                )}
                <JournalGrid
                  students={data.students}
                  columns={columns}
                  entryFor={entryFor}
                  quarterGrades={quarterGrades}
                  leaderId={activeClass?.leaderId}
                  canGrade={canGrade}
                  onCell={(s, col) => setCell(targetOf(s, col))}
                  onQuickMark={quickMark}
                  onEditColumn={(col) => setLessonForm({ column: col })}
                  onDeleteColumn={(col) => {
                    setDeleting(col)
                    setDeleteError(null)
                  }}
                  onStudent={setInspect}
                  onQuarterGrade={setQuarterGradeFor}
                  onEditStudent={isAdmin ? setEditingStudent : undefined}
                />
                </>
              )}

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-gray-200 px-4 py-2 text-xs text-gray-600 dark:border-edge dark:text-gray-400">
                {canGrade && !yearView && (
                  <span className="mr-auto max-lg:hidden">
                    Klaviatura: katakni tanlab <Key>2</Key>–<Key>5</Key> baho, <Key>K</Key> keldi, <Key>S</Key> sababli,{' '}
                    <Key>N</Key> sababsiz, strelkalar bilan yuring
                  </span>
                )}
                <span className="inline-flex items-center gap-1">
                  <Check size={12} className="text-gray-400" aria-hidden /> keldi
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock3 size={12} className="text-amber-500" aria-hidden /> kechikdi
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="font-semibold text-sky-800 dark:text-sky-300">Sb</span> sababli
                </span>
                <span className="inline-flex items-center gap-1">
                  <X size={12} className="text-red-500" aria-hidden /> sababsiz
                </span>
                <span className="inline-flex items-center gap-1">
                  <AlertCircle size={12} className="text-amber-500" aria-hidden /> kamchilik bor
                </span>
                <span className="inline-flex items-center gap-1">
                  <FileCheck size={12} className="text-purple-500" aria-hidden /> oraliq nazorat (chorakda 2×)
                </span>
              </div>
            </Card>
          )}
        </div>
      )}

      {cell && (
        <CellEditor
          key={`${cell.studentId}:${cell.columnId}`}
          target={cell}
          classLabel={classLabel}
          onClose={() => setCell(null)}
          onSave={(values) => saveCell(cell, values)}
        />
      )}

      {openForm && (
        <LessonFormModal
          column={openForm.column}
          classLabel={classLabel}
          quarter={quarter}
          lessons={quarterLessons}
          heldLessonIds={heldLessonIds}
          onClose={closeLessonForm}
          onSubmit={submitLesson}
        />
      )}

      {quarterGradeFor && (
        <QuarterGradeModal
          studentName={quarterGradeFor.name}
          quarter={quarter}
          value={quarterGrades.get(quarterGradeFor.id) ?? { computed: null, override: null, carried: 0 }}
          canEdit={canGrade}
          onClose={() => setQuarterGradeFor(null)}
          onSave={saveQuarterGrade}
        />
      )}

      <Modal open={deleting !== null} title="Darsni bekor qilish" onClose={() => setDeleting(null)} size="sm">
        {deleting && (
          <div className="flex flex-col gap-4 text-sm">
            <p className="text-gray-600 dark:text-gray-300">
              <strong className="text-gray-900 dark:text-white">{formatDateShort(deleting.date)}</strong> kungi «
              {deleting.lessonTitle ?? 'Mavzu'}» darsi jurnaldan o‘chiriladi. Shu dars uchun qo‘yilgan baholar, davomat va
              ballar ham o‘chadi.
            </p>
            {deleteError && (
              <p role="alert" className="text-red-600 dark:text-red-400">
                {deleteError}
              </p>
            )}
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setDeleting(null)}>
                Qoldirish
              </Button>
              <Button variant="danger" onClick={confirmDelete} disabled={deleteBusy}>
                {deleteBusy ? 'O‘chirilmoqda…' : 'Darsni bekor qilish'}
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {activeClass && (
        <Modal open={leaderModal} title={`${classLabel} sinf sardori`} onClose={() => setLeaderModal(false)} size="sm">
          <div className="flex flex-col gap-4">
            <Field label="Sardor">
              <Select value={leaderId} onChange={(e) => setLeaderId(e.target.value)}>
                <option value="">Belgilanmagan</option>
                {data?.students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </Select>
            </Field>
            {leaderError && <p className="text-sm text-red-600 dark:text-red-400">{leaderError}</p>}
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setLeaderModal(false)}>
                Bekor qilish
              </Button>
              <Button onClick={saveLeader} disabled={leaderBusy}>
                {leaderBusy ? 'Saqlanmoqda…' : 'Saqlash'}
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {inspect && (
        <StudentProfileModal
          student={inspect}
          position={0}
          classLabel={classLabel}
          badgeDefs={badgeDefs}
          onClose={() => setInspect(null)}
          onStudentUpdated={refreshAfterStudentChange}
        />
      )}

      {editingStudent && (
        <StudentEditModal
          student={editingStudent}
          classes={classesQuery.data ?? []}
          onClose={() => setEditingStudent(null)}
          onSaved={() => {
            setEditingStudent(null)
            refreshAfterStudentChange()
          }}
          onDeleted={() => {
            setEditingStudent(null)
            refreshAfterStudentChange()
          }}
        />
      )}
    </div>
  )
}
