import type { JournalColumn, JournalEntry, Student } from '../types'
import type { StudentQuarterGrade } from '../components/journal/grades'

const cell = (value: string | number) => {
  const text = String(value)
  return /[;"\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

function mark(entry: JournalEntry | undefined): string {
  if (!entry) return ''
  if (entry.attendance === 'sababli') return 'Sb'
  if (entry.attendance === 'sababsiz' || entry.attendance === 'kelmadi') return 'Ss'
  return entry.grade ? String(entry.grade) : '+'
}

/** Saves the quarter as a table Excel opens as is: «;» between cells, a BOM for the letters. */
export function downloadJournal(
  fileName: string,
  students: Student[],
  columns: JournalColumn[],
  entryFor: (studentId: string, columnId: string) => JournalEntry | undefined,
  quarterGrades: Map<string, StudentQuarterGrade>,
) {
  const rows = [
    ['№', 'O‘quvchi', ...columns.map((c) => `${c.date} ${c.lessonTitle ?? ''}`.trim()), 'O‘rtacha', 'Chorak bahosi'],
    ...students.map((s, i) => {
      const q = quarterGrades.get(s.id)
      return [
        i + 1,
        s.name,
        ...columns.map((c) => mark(entryFor(s.id, c.id))),
        q?.computed ? q.computed.average.toFixed(2).replace('.', ',') : '',
        q?.override ?? q?.computed?.grade ?? '',
      ]
    }),
  ]
  const url = URL.createObjectURL(new Blob(['\ufeff' + rows.map((r) => r.map(cell).join(';')).join('\r\n')], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = `${fileName}.csv`
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
