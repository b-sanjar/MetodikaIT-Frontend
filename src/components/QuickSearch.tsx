import { useEffect, useMemo, useState, type KeyboardEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { BookOpen, Search, type LucideIcon } from 'lucide-react'
import * as api from '../services/api'
import { useAuth } from '../context/AuthContext'
import { rememberJournalClass } from '../hooks/useJournalBoard'
import type { ClassGroup, Student } from '../types'
import { teachesClass } from '../utils/access'
import { byClass, classLabel } from '../utils/classes'
import { cn } from '../utils/cn'
import Avatar from './Avatar'
import ClassBadge from './ClassBadge'
import Modal from './Modal'

interface Section {
  to: string
  label: string
  icon: LucideIcon
}

interface Hit {
  key: string
  title: string
  hint: string
  mark: React.ReactNode
  go: () => void
}

const MAX_STUDENTS = 8

// People type o‘ and g‘ with any apostrophe, or with none.
const plain = (s: string) => s.toLowerCase().replace(/[‘’'`ʻ«»"-]/g, '')

/** Jump to a student, a class journal, a grade's lessons or a section from anywhere (Ctrl+K). */
export default function QuickSearch({ sections, onClose }: { sections: Section[]; onClose: () => void }) {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const [students, setStudents] = useState<Student[]>([])
  const [classes, setClasses] = useState<ClassGroup[]>([])

  useEffect(() => {
    api.getStudents().then(setStudents).catch(() => setStudents([]))
    api.getClasses().then(setClasses).catch(() => setClasses([]))
  }, [])

  const hits = useMemo<Hit[]>(() => {
    const q = plain(query.trim())
    const match = (s: string) => plain(s).includes(q)
    const journals = classes
      .filter((c) => teachesClass(user, c) && match(classLabel(c)))
      .sort(byClass)
      .map((c) => ({
        key: c.id,
        title: `${classLabel(c)} jurnali`,
        hint: 'Jurnal',
        mark: <ClassBadge klass={c} className="h-9 w-15 text-[13px]" />,
        go: () => {
          rememberJournalClass(c.id)
          navigate('/journal')
        },
      }))
    const pages = sections
      .filter((s) => match(s.label))
      .map(({ to, label, icon: Icon }) => ({
        key: to,
        title: label,
        hint: 'Bo‘lim',
        mark: <Icon size={20} className="text-gray-500 dark:text-gray-400" aria-hidden />,
        go: () => navigate(to),
      }))
    if (!q) return [...journals, ...pages]

    const people = students
      .filter((s) => match(s.name) || (s.code && match(s.code)))
      .slice(0, MAX_STUDENTS)
      .map((s) => {
        const c = classes.find((k) => k.id === s.classId)
        return {
          key: s.id,
          title: s.name,
          hint: c ? `${classLabel(c)} sinf` : 'O‘quvchi',
          mark: <Avatar name={s.name} size="sm" />,
          go: () => navigate(`/students?student=${encodeURIComponent(s.id)}`),
        }
      })
    const grades = Array.from({ length: 11 }, (_, i) => i + 1)
      .filter((g) => match(`${g}sinf darslari`))
      .map((g) => ({
        key: `grade-${g}`,
        title: `${g}-sinf darslari`,
        hint: 'Dars ishlanmalari',
        mark: <BookOpen size={20} className="text-gray-500 dark:text-gray-400" aria-hidden />,
        go: () => navigate(`/lessons/${g}`),
      }))
    return [...people, ...journals, ...grades, ...pages]
  }, [query, students, classes, sections, user, navigate])

  const pick = (hit: Hit | undefined) => {
    if (!hit) return
    onClose()
    hit.go()
  }

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Enter') pick(hits[active])
    else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      const next = (active + (e.key === 'ArrowDown' ? 1 : -1) + hits.length) % (hits.length || 1)
      setActive(next)
      document.getElementById(`quick-${next}`)?.scrollIntoView({ block: 'nearest' })
    } else return
    e.preventDefault()
  }

  return (
    <Modal open onClose={onClose} title="Qidirish" size="lg" bodyClassName="p-0! sm:p-0!">
      <div className="sticky top-0 z-10 border-b border-gray-200 bg-white dark:border-edge dark:bg-surface">
        <Search size={20} className="pointer-events-none absolute top-1/2 left-5 -translate-y-1/2 text-gray-400" aria-hidden />
        <input
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            setActive(0)
          }}
          onKeyDown={onKeyDown}
          role="combobox"
          aria-expanded
          aria-controls="quick-results"
          aria-activedescendant={hits.length ? `quick-${active}` : undefined}
          aria-label="O‘quvchi, sinf yoki bo‘lim"
          placeholder="O‘quvchi ismi, sinf yoki bo‘lim"
          autoComplete="off"
          className="h-14 w-full bg-transparent pr-5 pl-13 text-base text-gray-900 outline-none placeholder:text-gray-400 dark:text-white"
        />
      </div>
      {hits.length === 0 ? (
        <p className="px-5 py-10 text-center text-sm text-gray-500 dark:text-gray-400">
          «{query}» bo‘yicha hech narsa topilmadi. Ismning bir qismini yozib ko‘ring.
        </p>
      ) : (
        <ul id="quick-results" role="listbox" aria-label="Natijalar" className="p-2">
          {hits.map((h, i) => (
            <li
              key={h.key}
              id={`quick-${i}`}
              role="option"
              aria-selected={i === active}
              onClick={() => pick(h)}
              onMouseMove={() => setActive(i)}
              className={cn(
                'flex h-13 cursor-pointer items-center gap-3 rounded-lg px-3',
                i === active && 'bg-primary-50 dark:bg-surface-3',
              )}
            >
              <span className="flex w-15 shrink-0 justify-center">{h.mark}</span>
              <span className="min-w-0 flex-1 truncate font-semibold text-gray-900 dark:text-white">{h.title}</span>
              <span className="shrink-0 text-[13px] text-gray-500 dark:text-gray-400">{h.hint}</span>
            </li>
          ))}
        </ul>
      )}
    </Modal>
  )
}
