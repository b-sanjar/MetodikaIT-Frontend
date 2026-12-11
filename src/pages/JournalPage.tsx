import { useEffect, useMemo, useState } from 'react'
import { AlertCircle, CalendarPlus, Check, Clock3, Crown, FileCheck, RefreshCw, X } from 'lucide-react'
import * as api from '../services/api'
import { QUARTER_NAMES } from '../data/curriculum'
import { useFetch } from '../hooks/useFetch'
import { invalidateBoards, prefetchBoard, updateBoard, useJournalBoard } from '../hooks/useJournalBoard'
import { useAuth } from '../context/AuthContext'
import { useQuarter } from '../context/QuarterContext'
import { currentSchoolYear, schoolYearLabel } from '../utils/schoolYear'
import Button from '../components/Button'
import Modal from '../components/Modal'
import PageHeader from '../components/PageHeader'
import StudentEditModal from '../components/StudentEditModal'
import StudentProfileModal from '../components/StudentProfileModal'
import YearGradesTable from '../components/journal/YearGradesTable'
import CellEditor, { type CellTarget, type CellValues } from '../components/journal/CellEditor'
import JournalGrid from '../components/journal/JournalGrid'
import type { StudentQuarterGrade } from '../components/journal/grades'
import LessonFormModal, { type LessonFormValues } from '../components/journal/LessonFormModal'
import QuarterGradeModal from '../components/journal/QuarterGradeModal'
import { Field, Select } from '../components/Field'
import { EmptyState, ErrorState, Spinner } from '../components/States'
import { formatDateShort } from '../utils/format'
import { cn } from '../utils/cn'
import { cellPoints } from '../utils/points'
import { computeQuarterGrade } from '../utils/quarterGrade'
import type { BadgeDef, JournalBoard, JournalColumn, JournalEntry, Student } from '../types'

const CLASS_KEY = 'mit:journal_active_class'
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

export default function JournalPage() {
  const { user, isAdmin } = useAuth()
  const { quarter, setQuarter } = useQuarter()

  const [classId, setClassId] = useState(() => localStorage.getItem(CLASS_KEY) || '')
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
    () =>
      (classesQuery.data || []).filter(
        (c) => isAdmin || c.teacherId === user?.id || c.tutorId === user?.id || (user?.classIds || []).includes(c.id),
      ),
    [classesQuery.data, isAdmin, user],
  )
  const activeClass = availableClasses.find((c) => c.id === classId) ?? availableClasses[0]
  const classLabel = activeClass ? `${activeClass.grade}-«${activeClass.letter}»` : ''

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

  const canGrade =
    !isPastYear &&
    (isAdmin ||
      (user?.role === 'teacher' &&
        !!activeClass &&
        (activeClass.teacherId === user.id || activeClass.tutorId === user.id || (user.classIds || []).includes(activeClass.id))))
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
  const quarterLessons = useMemo(
    () => (data?.lessons ?? []).filter((l) => l.quarter === quarter && ofSubject(l)),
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
    remember(CLASS_KEY, id)
  }
  const selectSubject = (id: string) => {
    setSubjectId(id)
    remember(SUBJECT_KEY, id)
  }

  // A grade shows at once; the save runs in the background and is undone if it fails.
  const saveCell = (values: CellValues) => {
    if (!cell || !activeClass) return
    const key = board.key
    const target = cell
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
    setLessonForm(null)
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

  return (
    <div className="animate-rise space-y-4">
      <PageHeader
        title="Elektron jurnal"
        subtitle="Baho, davomat va chorak baholari"
        actions={
          canGrade &&
          data && (
            <Button onClick={openLessonForm}>
              <CalendarPlus size={16} /> Dars o‘tish
            </Button>
          )
        }
      />

      {classesQuery.loading ? (
        <Spinner label="Sinflar yuklanmoqda…" />
      ) : classesQuery.error ? (
        <ErrorState message={classesQuery.error} onRetry={classesQuery.reload} />
      ) : !availableClasses.length ? (
        <EmptyState
          title="Sizga hali sinf biriktirilmagan"
          hint="Dars o‘tish uchun administrator sizni sinfga biriktirishi kerak."
        />
      ) : (
        <>
          <div className="flex flex-col gap-3 rounded-2xl border border-gray-200 bg-white p-3 lg:flex-row lg:items-center lg:justify-between dark:border-edge dark:bg-surface">
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Sinf">
              {availableClasses.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => selectClass(c.id)}
                  aria-pressed={c.id === activeClass?.id}
                  className={cn(
                    'rounded-lg px-3 py-1.5 text-sm font-semibold tabular-nums transition-colors',
                    c.id === activeClass?.id
                      ? 'bg-primary-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-surface-2 dark:text-gray-200 dark:hover:bg-surface-3',
                  )}
                >
                  {c.grade}-«{c.letter}»
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {subjects.length > 1 && (
                <Select
                  aria-label="Fan"
                  value={activeSubject}
                  onChange={(e) => selectSubject(e.target.value)}
                  className="h-9 w-auto! min-w-40"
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
                  className="h-9 w-auto!"
                >
                  {data.schoolYears.map((y) => (
                    <option key={y} value={y}>
                      {schoolYearLabel(y)} o‘quv yili
                    </option>
                  ))}
                </Select>
              )}
              <div className="flex rounded-lg bg-gray-100 p-0.5 dark:bg-surface-2" role="group" aria-label="Chorak">
                {QUARTER_NAMES.map((name, i) => (
                  <button
                    key={name}
                    type="button"
                    onClick={() => {
                      setQuarter(i + 1)
                      setYearView(false)
                    }}
                    aria-pressed={!yearView && quarter === i + 1}
                    className={cn(
                      'rounded-md px-2.5 py-1 text-xs font-semibold transition-colors',
                      !yearView && quarter === i + 1
                        ? 'bg-white text-gray-900 shadow-sm dark:bg-surface dark:text-white'
                        : 'text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200',
                    )}
                  >
                    {name}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setYearView(true)}
                  aria-pressed={yearView}
                  className={cn(
                    'rounded-md px-2.5 py-1 text-xs font-semibold transition-colors',
                    yearView
                      ? 'bg-white text-gray-900 shadow-sm dark:bg-surface dark:text-white'
                      : 'text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200',
                  )}
                >
                  Yillik
                </button>
              </div>
            </div>
          </div>

          {activeClass && (
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1 px-1 text-sm text-gray-600 dark:text-gray-300">
              <span>
                Sinf rahbari: <strong className="font-semibold text-gray-900 dark:text-white">{activeClass.teacherName || '—'}</strong>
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
              {board.refreshing && (
                <span className="inline-flex items-center gap-1 text-xs text-gray-400">
                  <RefreshCw size={12} className="animate-spin" aria-hidden /> yangilanmoqda
                </span>
              )}
            </div>
          )}

          {isPastYear && (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
              <span>
                {schoolYearLabel(schoolYear)} o‘quv yili jurnali — faqat ko‘rish uchun.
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
            <div role="alert" className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
              <AlertCircle size={16} className="mt-0.5 shrink-0" aria-hidden />
              <span className="flex-1">Baho saqlanmadi — {saveError}. Qaytadan urinib ko‘ring.</span>
              <button type="button" onClick={() => setSaveError(null)} aria-label="Yopish" className="shrink-0">
                <X size={16} />
              </button>
            </div>
          )}

          {board.loading ? (
            <Spinner label="Jurnal yuklanmoqda…" />
          ) : board.error || !data ? (
            <ErrorState message={board.error ?? 'Jurnalni yuklab bo‘lmadi'} onRetry={board.reload} />
          ) : !data.students.length ? (
            <EmptyState title="Bu sinfda o‘quvchi yo‘q" hint="«O‘quvchilar» bo‘limida sinfga o‘quvchi qo‘shing." />
          ) : (
            <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-edge dark:bg-[#161a23]">
              {yearView ? (
                yearGrades.loading && !yearGrades.data ? (
                  <Spinner label="Yillik baholar hisoblanmoqda…" />
                ) : yearGrades.error || !yearGrades.data ? (
                  <ErrorState message={yearGrades.error ?? 'Yillik baholarni yuklab bo‘lmadi'} onRetry={yearGrades.reload} />
                ) : (
                  <>
                    <p className="border-b border-gray-200 px-4 py-2.5 text-xs text-gray-600 dark:border-edge dark:text-gray-300">
                      {schoolYearLabel(schoolYear)} o‘quv yili. Yillik baho — shu vaqtgacha chiqqan chorak baholarining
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
                        : `${quarter}-chorakda hali dars o‘tilmagan.`}
                      {otherColumns.length > 0 &&
                        ' Boshqa sinfdan ko‘chib kelgan o‘quvchilarning u yerdagi baholari chorak bahosida hisobga olingan.'}
                    </p>
                    {canGrade && (
                      <Button size="sm" onClick={openLessonForm}>
                        <CalendarPlus size={14} /> Dars o‘tish
                      </Button>
                    )}
                  </div>
                )}
                <JournalGrid
                  students={data.students}
                  columns={columns}
                  entryFor={entryFor}
                  quarterGrades={quarterGrades}
                  leaderId={activeClass?.leaderId}
                  canGrade={canGrade}
                  onCell={(s, col) =>
                    setCell({
                      studentId: s.id,
                      studentName: s.name,
                      columnId: col.id,
                      date: col.date,
                      lessonTitle: col.lessonTitle ?? 'Mavzu',
                      isControl: col.lessonType === 'control',
                      entry: entryFor(s.id, col.id),
                    })
                  }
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

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-gray-200 px-4 py-2.5 text-xs text-gray-600 dark:border-edge dark:text-gray-400">
                <span className="inline-flex items-center gap-1">
                  <Check size={12} className="text-gray-400" aria-hidden /> keldi
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock3 size={12} className="text-amber-500" aria-hidden /> kechikdi
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="font-semibold text-sky-600 dark:text-sky-300">Sb</span> sababli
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
            </div>
          )}
        </>
      )}

      {cell && (
        <CellEditor
          key={`${cell.studentId}:${cell.columnId}`}
          target={cell}
          classLabel={classLabel}
          onClose={() => setCell(null)}
          onSave={saveCell}
        />
      )}

      {lessonForm && (
        <LessonFormModal
          column={lessonForm.column}
          classLabel={classLabel}
          quarter={quarter}
          lessons={quarterLessons}
          heldLessonIds={heldLessonIds}
          onClose={() => setLessonForm(null)}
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
                <option value="">— belgilanmagan —</option>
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
