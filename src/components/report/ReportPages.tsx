import type { ReactNode } from 'react'
import { QUARTER_NAMES } from '../../data/curriculum'
import type { ClassGroup, JournalEntry } from '../../types'
import { classLabel } from '../../utils/classes'
import { formatDateLong, formatDateShort, todayISO } from '../../utils/format'
import type { QuarterReport, StudentReport } from '../../utils/quarterReport'
import { schoolYearLabel } from '../../utils/schoolYear'

// Paper pages of the quarter report; the styles are `.report` in index.css.

interface PageInfo {
  klass: ClassGroup
  quarter: number
  schoolYear: number
  subjectName: string
  teacherName: string
}

/** A longer class gets closer rows, so it still fits one page */
const ROOMY_ROWS = 22

const decimal = (n: number | null) => (n === null ? '–' : n.toFixed(2).replace('.', ','))
const percent = (n: number | null) => (n === null ? '–' : `${n}%`)

function Head({ title, info, facts }: { title: string; info: PageInfo; facts: string[] }) {
  return (
    <header>
      <div className="rp-top">
        <span>Maktab Metodikasi</span>
        <span>{formatDateLong(todayISO())}</span>
      </div>
      <h1>{title}</h1>
      <p className="rp-facts">
        {[...facts, info.subjectName, `${QUARTER_NAMES[info.quarter - 1]}, ${schoolYearLabel(info.schoolYear)} o‘quv yili`].map((f) => (
          <span key={f}>{f}</span>
        ))}
      </p>
    </header>
  )
}

function Totals({ items }: { items: [string, ReactNode][] }) {
  return (
    <dl className="rp-totals">
      {items.map(([label, value]) => (
        <div key={label}>
          <dd>{value}</dd>
          <dt>{label}</dt>
        </div>
      ))}
    </dl>
  )
}

function Signatures({ names }: { names: [string, string?][] }) {
  return (
    <footer className="rp-signs">
      {names.map(([role, name]) => (
        <p key={role}>
          {role}
          <i />
          {name || '\u00a0'}
        </p>
      ))}
    </footer>
  )
}

const Mark = ({ grade }: { grade: number | null }) => (grade ? <b className={`rp-mark rp-${grade}`}>{grade}</b> : <>–</>)

export function ClassPage({ report, info }: { report: QuarterReport; info: PageInfo }) {
  return (
    <article className="report">
      <Head title={`${classLabel(info.klass)} sinfning chorak hisoboti`} info={info} facts={[]} />
      <Totals
        items={[
          ['o‘quvchi', report.rows.length],
          ['dars o‘tildi', report.lessons],
          ['o‘rtacha baho', decimal(report.average)],
          ['sifat («4» va «5»)', percent(report.quality)],
          ['o‘zlashtirish', percent(report.success)],
          ['davomat', percent(report.attendance)],
        ]}
      />
      <table className={report.rows.length > ROOMY_ROWS ? 'rp-tight' : undefined}>
        <thead>
          <tr>
            <th rowSpan={2}>№</th>
            <th rowSpan={2} className="rp-left">
              O‘quvchi
            </th>
            <th colSpan={4}>Baholar soni</th>
            <th colSpan={2}>Qoldirgan darslari</th>
            <th rowSpan={2}>Kechikkan</th>
            <th rowSpan={2}>O‘rtacha</th>
            <th rowSpan={2}>Chorak bahosi</th>
          </tr>
          <tr>
            {[5, 4, 3, 2].map((g) => (
              <th key={g}>«{g}»</th>
            ))}
            <th>sababli</th>
            <th>sababsiz</th>
          </tr>
        </thead>
        <tbody>
          {report.rows.map((r, i) => (
            <tr key={r.student.id}>
              <td>{i + 1}</td>
              <td className="rp-left rp-name">{r.student.name}</td>
              {[5, 4, 3, 2].map((g) => (
                <td key={g}>{r.counts[g] || ''}</td>
              ))}
              <td>{r.excused || ''}</td>
              <td>{r.unexcused || ''}</td>
              <td>{r.late || ''}</td>
              <td>{decimal(r.average)}</td>
              <td>
                <Mark grade={r.grade} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <Signatures names={[['Fan o‘qituvchisi', info.teacherName], ['Sinf rahbari', info.klass.teacherName ?? ''], ['O‘quv bo‘limi mudiri']]} />
    </article>
  )
}

const ATTENDANCE: Partial<Record<JournalEntry['attendance'], string>> = {
  sababli: 'sababli kelmadi',
  sababsiz: 'sababsiz kelmadi',
  kelmadi: 'kelmadi',
  kechikdi: 'kechikdi',
}

interface StudentPageProps {
  row: StudentReport
  info: PageInfo
  /** Address of the parent portal, when the student's code is to be printed */
  portal: string | null
}

export function StudentPage({ row, info, portal }: StudentPageProps) {
  const { student } = row
  return (
    <article className="report">
      <Head title={student.name} info={info} facts={[`${classLabel(info.klass)} sinf`]} />
      <Totals
        items={[
          ['chorak bahosi', <Mark grade={row.grade} />],
          ['o‘rtacha baho', decimal(row.average)],
          ['baho oldi', [5, 4, 3, 2].reduce((n, g) => n + row.counts[g], 0)],
          ['darsda qatnashdi', `${row.present}/${row.marked}`],
          ['sababli qoldirdi', row.excused],
          ['sababsiz qoldirdi', row.unexcused],
        ]}
      />
      {row.lessons.length > 0 ? (
        <table>
          <thead>
            <tr>
              <th>Sana</th>
              <th className="rp-left">Mavzu</th>
              <th>Baho</th>
              <th className="rp-left">Izoh</th>
            </tr>
          </thead>
          <tbody>
            {row.lessons.map(({ column, entry }) => (
              <tr key={column.id}>
                <td className="rp-date">{formatDateShort(column.date)}</td>
                <td className="rp-left">
                  {column.lessonTitle ?? 'Mavzu'}
                  {column.lessonType === 'control' && <strong> (oraliq nazorat)</strong>}
                </td>
                <td>{entry?.grade ? <Mark grade={entry.grade} /> : ''}</td>
                <td className="rp-left">
                  {[entry && ATTENDANCE[entry.attendance], entry?.needsWork && 'mavzuni takrorlash kerak', entry?.note].filter(Boolean).join(', ')}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p>Bu chorakda hali dars o‘tilmagan.</p>
      )}
      <section className="rp-comment">
        <h2>O‘qituvchi fikri</h2>
        <i />
        <i />
      </section>
      <Signatures names={[['Fan o‘qituvchisi', info.teacherName], ['Sinf rahbari', info.klass.teacherName ?? ''], ['Ota-ona']]} />
      {portal && student.code && (
        <p className="rp-portal">
          Farzandingizning baho va davomatini istalgan payt {portal} sahifasida ko‘ring. Kod: <b>{student.code}</b>
        </p>
      )}
    </article>
  )
}
