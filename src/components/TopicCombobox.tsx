import { useId, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { Check, ChevronDown, FileCheck, Search } from 'lucide-react'
import type { LessonSummary } from '../types'
import { cn } from '../utils/cn'

interface Props {
  lessons: LessonSummary[]
  value: string
  onChange: (lessonId: string) => void
  /** Lessons already held with this class: shown as "o‘tilgan" and listed after the others. */
  heldLessonIds?: Set<string>
  placeholder?: string
  id?: string
}

/** Treats o‘, o', oʻ and o’ as the same letter so typing on any keyboard finds the topic. */
function normalize(text: string): string {
  return text.toLowerCase().replace(/[‘’ʻʼ`´]/g, "'")
}

export default function TopicCombobox({
  lessons,
  value,
  onChange,
  heldLessonIds,
  placeholder = 'Mavzuni qidiring yoki tanlang',
  id,
}: Props) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLUListElement>(null)
  const autoId = useId()
  const inputId = id ?? autoId
  const listId = `${inputId}-list`

  const selected = lessons.find((l) => l.id === value)

  const options = useMemo(() => {
    const q = normalize(query.trim())
    const matches = q
      ? lessons.filter((l) => normalize(l.title).includes(q) || String(l.order) === q.replace(/\D/g, ''))
      : lessons
    const held = (l: LessonSummary) => (heldLessonIds?.has(l.id) ? 1 : 0)
    return [...matches].sort((a, b) => held(a) - held(b) || a.order - b.order)
  }, [lessons, query, heldLessonIds])

  const openList = () => {
    setOpen(true)
    setQuery('')
    const current = options.findIndex((l) => l.id === value)
    setActive(current >= 0 ? current : 0)
  }

  const choose = (lesson: LessonSummary) => {
    onChange(lesson.id)
    setOpen(false)
    setQuery('')
  }

  const moveActive = (next: number) => {
    const index = (next + options.length) % options.length
    setActive(index)
    listRef.current?.children[index]?.scrollIntoView({ block: 'nearest' })
  }

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      if (!open) openList()
      else if (options.length) moveActive(active + (e.key === 'ArrowDown' ? 1 : -1))
    } else if (e.key === 'Enter') {
      // Never submit the surrounding form from the topic field
      e.preventDefault()
      if (open && options[active]) choose(options[active])
      else openList()
    } else if (e.key === 'Escape' && open) {
      // Close only the list, not the dialog around it
      e.stopPropagation()
      setOpen(false)
      setQuery('')
    }
  }

  return (
    <div
      className="relative w-full"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setOpen(false)
          setQuery('')
        }
      }}
    >
      <div
        className={cn(
          'flex h-11 w-full items-center gap-2 rounded-lg border bg-white px-3 text-[15px] transition-colors dark:bg-surface-2',
          open
            ? 'border-primary-600 outline outline-primary-600 dark:border-primary-400 dark:outline-primary-400'
            : 'border-gray-300 hover:border-gray-500 dark:border-edge dark:hover:border-gray-500',
        )}
        onMouseDown={(e) => {
          if (e.target !== inputRef.current) {
            e.preventDefault()
            inputRef.current?.focus()
            if (!open) openList()
          }
        }}
      >
        {open ? (
          <Search size={15} className="shrink-0 text-gray-400" aria-hidden />
        ) : (
          selected && (
            <span className="shrink-0 rounded-md bg-gray-100 px-1.5 py-0.5 text-xs font-semibold tabular-nums text-gray-600 dark:bg-surface-3 dark:text-gray-300">
              {selected.order}-dars
            </span>
          )
        )}
        <input
          ref={inputRef}
          id={inputId}
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={open && options[active] ? `${listId}-${options[active].id}` : undefined}
          autoComplete="off"
          value={open ? query : selected?.title ?? ''}
          placeholder={open && selected ? selected.title : placeholder}
          onFocus={() => {
            if (!open) openList()
          }}
          onClick={() => {
            if (!open) openList()
          }}
          onChange={(e) => {
            setQuery(e.target.value)
            setActive(0)
            if (!open) setOpen(true)
          }}
          onKeyDown={onKeyDown}
          className="h-full min-w-0 flex-1 truncate bg-transparent text-gray-900 placeholder:text-gray-400 focus:outline-none dark:text-gray-100 dark:placeholder:text-gray-500"
        />
        <ChevronDown
          size={16}
          aria-hidden
          className={cn('shrink-0 text-gray-400 transition-transform', open && 'rotate-180')}
        />
      </div>

      {open && (
        <ul
          ref={listRef}
          id={listId}
          role="listbox"
          className="absolute top-full z-50 mt-1 max-h-64 w-full overflow-y-auto rounded-lg border border-gray-300 bg-white p-1 shadow-sheet dark:border-edge dark:bg-surface-2"
        >
          {options.length === 0 ? (
            <li className="px-3 py-6 text-center text-xs text-gray-500 dark:text-gray-400">
              «{query}» bo‘yicha mavzu topilmadi
            </li>
          ) : (
            options.map((l, i) => {
              const isSelected = l.id === value
              const isHeld = heldLessonIds?.has(l.id)
              return (
                <li
                  key={l.id}
                  id={`${listId}-${l.id}`}
                  role="option"
                  aria-selected={isSelected}
                  onMouseDown={(e) => e.preventDefault()}
                  onMouseEnter={() => setActive(i)}
                  onClick={() => choose(l)}
                  className={cn(
                    'flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm',
                    i === active ? 'bg-primary-50 dark:bg-surface-3' : '',
                    isHeld && !isSelected && 'text-gray-400 dark:text-gray-500',
                  )}
                >
                  <span className="w-6 shrink-0 text-right text-xs font-semibold tabular-nums text-gray-400">{l.order}</span>
                  <span
                    className={cn(
                      'min-w-0 flex-1 truncate',
                      isSelected ? 'font-semibold text-primary-700 dark:text-primary-300' : !isHeld && 'text-gray-800 dark:text-gray-100',
                    )}
                  >
                    {l.title}
                  </span>
                  {l.lessonType === 'control' && (
                    <FileCheck size={14} className="shrink-0 text-purple-500" aria-label="Oraliq nazorat" />
                  )}
                  {isHeld && <span className="shrink-0 text-xs">o‘tilgan</span>}
                  {isSelected && <Check size={15} className="shrink-0 text-primary-600 dark:text-primary-400" />}
                </li>
              )
            })
          )}
        </ul>
      )}
    </div>
  )
}
