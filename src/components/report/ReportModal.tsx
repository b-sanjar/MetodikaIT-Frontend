import { useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { Printer } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { QUARTER_NAMES } from '../../data/curriculum'
import { useJournalBoard } from '../../hooks/useJournalBoard'
import type { ClassGroup } from '../../types'
import { classLabel } from '../../utils/classes'
import { boardSubjects, quarterReport } from '../../utils/quarterReport'
import Button from '../Button'
import { Field, Select } from '../Field'
import Modal from '../Modal'
import Segmented from '../Segmented'
import { EmptyState, ErrorState, Spinner } from '../States'
import { ClassPage, StudentPage } from './ReportPages'

interface Props {
  klass: ClassGroup
  quarter: number
  schoolYear: number
  subjectId?: string
  /** Opens on this student's page */
  studentId?: string
  onClose: () => void
}

/** Chooses what goes on paper, shows its first page and prints it; the browser can also save it as a PDF. */
export default function ReportModal({ klass, quarter: initialQuarter, schoolYear, subjectId, studentId, onClose }: Props) {
  const { user } = useAuth()
  const [quarter, setQuarter] = useState(initialQuarter)
  const [kind, setKind] = useState<'class' | 'students'>(studentId ? 'students' : 'class')
  const [who, setWho] = useState(studentId ?? 'all')
  const [subject, setSubject] = useState(subjectId)
  const [withCode, setWithCode] = useState(true)
  const { data, loading, error, reload } = useJournalBoard(klass.id, quarter, schoolYear)

  const subjects = useMemo(() => (data ? boardSubjects(data, user) : []), [data, user])
  const active = subjects.find((s) => s.id === subject) ?? subjects[0]
  const report = useMemo(() => (data && active ? quarterReport(data, active.id) : null), [data, active])

  const info = {
    klass,
    quarter,
    schoolYear,
    subjectName: active?.name ?? '',
    teacherName: user?.role === 'teacher' ? user.name : '',
  }
  const portal = withCode ? `${window.location.host}/parents` : null
  const rows = report ? report.rows.filter((r) => who === 'all' || r.student.id === who) : []
  const pages = !report
    ? []
    : kind === 'class'
      ? [<ClassPage key="class" report={report} info={info} />]
      : rows.map((row) => <StudentPage key={row.student.id} row={row} info={info} portal={portal} />)

  return (
    <Modal open size="2xl" title="Chorak hisoboti" subtitle={`${classLabel(klass)} sinf, ${QUARTER_NAMES[quarter - 1]}`} onClose={onClose}>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 md:grid-cols-[17rem_minmax(0,1fr)]">
        <div className="flex flex-col gap-4">
          <Segmented
            label="Chorak"
            value={quarter}
            onChange={setQuarter}
            options={QUARTER_NAMES.map((name, i) => ({ value: i + 1, label: name.split(' ')[0] }))}
          />
          <Segmented
            label="Hisobot turi"
            value={kind}
            onChange={setKind}
            options={[
              { value: 'class' as const, label: 'Sinf uchun' },
              { value: 'students' as const, label: 'O‘quvchiga' },
            ]}
          />
          {subjects.length > 1 && (
            <Field label="Fan">
              <Select value={active?.id} onChange={(e) => setSubject(e.target.value)}>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </Select>
            </Field>
          )}
          {kind === 'students' && report && (
            <>
              <Field label="Kim uchun">
                <Select value={who} onChange={(e) => setWho(e.target.value)}>
                  <option value="all">Butun sinf, {report.rows.length} varaq</option>
                  {report.rows.map((r) => (
                    <option key={r.student.id} value={r.student.id}>
                      {r.student.name}
                    </option>
                  ))}
                </Select>
              </Field>
              <label className="flex cursor-pointer items-start gap-2.5 text-sm text-gray-700 dark:text-gray-200">
                <input
                  type="checkbox"
                  checked={withCode}
                  onChange={(e) => setWithCode(e.target.checked)}
                  className="mt-0.5 h-4.5 w-4.5 shrink-0 accent-primary-600"
                />
                Ota-ona portalining manzili va o‘quvchi kodi yozilsin
              </label>
            </>
          )}
          <Button onClick={() => window.print()} disabled={!pages.length}>
            <Printer size={17} aria-hidden /> Chop etish
          </Button>
          <p className="text-[13px] text-gray-500 dark:text-gray-400">
            {kind === 'class'
              ? 'Imzolash uchun bitta jadval: baholar soni, davomat va chorak bahosi.'
              : 'Ota-onalar majlisiga: har bir o‘quvchining baholari, davomati va fikr yozish uchun joy.'}{' '}
            Ochilgan oynada «PDF sifatida saqlash»ni ham tanlash mumkin.
          </p>
        </div>

        <div className="min-h-80 rounded-xl bg-gray-200 p-3 sm:p-5 dark:bg-gray-950">
          {loading ? (
            <Spinner label="Hisobot tayyorlanmoqda…" />
          ) : error || !data ? (
            <ErrorState message={error ?? 'Hisobotni tayyorlab bo‘lmadi'} onRetry={reload} />
          ) : !pages.length ? (
            <EmptyState title="Hisobot uchun ma’lumot yo‘q" hint="Sinfda o‘quvchi yoki bu chorakda dars topilmadi." />
          ) : (
            <div aria-label="Birinchi varaq ko‘rinishi" role="img" className="report-preview">
              {pages[0]}
            </div>
          )}
        </div>
      </div>
      {pages.length > 0 && createPortal(<div className="report-root hidden print:block">{pages}</div>, document.body)}
    </Modal>
  )
}
