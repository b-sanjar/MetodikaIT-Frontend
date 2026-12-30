import { useLayoutEffect, useRef, useState, type ClipboardEvent, type KeyboardEvent } from 'react'
import { Plus, X } from 'lucide-react'
import { useSortable } from '../hooks/useSortable'
import { toLine, type Line } from '../utils/lines'
import DragHandle from './DragHandle'

interface Props {
  label: string
  /** What one line is: «Topshiriq» */
  itemName: string
  lines: Line[]
  onChange: (lines: Line[]) => void
}

/** A list written line by line: Enter starts the next one, pasted text is split, lines are dragged into order. */
export default function LinesField({ label, itemName, lines, onChange }: Props) {
  const [focusId, setFocusId] = useState<string | null>(null)
  const list = useRef<HTMLOListElement | null>(null)
  const { order, listRef, listProps, itemProps, handleProps } = useSortable({
    groups: { lines: lines.map((l) => l.id) },
    onSort: (groups) => onChange(groups.lines.map((id) => lines.find((l) => l.id === id)!)),
    ghostClass: 'rounded-lg bg-white dark:bg-surface-2',
  })

  useLayoutEffect(() => {
    if (!focusId) return
    const field = list.current?.querySelector<HTMLTextAreaElement>(`[data-sort-id="${focusId}"] textarea`)
    field?.focus()
    field?.setSelectionRange(field.value.length, field.value.length)
  }, [focusId, lines.length])

  const insert = (index: number, texts: string[]) => {
    const added = texts.map(toLine)
    onChange([...lines.slice(0, index), ...added, ...lines.slice(index)])
    setFocusId(added[added.length - 1].id)
  }
  const remove = (index: number) => {
    onChange(lines.filter((_, i) => i !== index))
    setFocusId(lines[index - 1]?.id ?? lines[index + 1]?.id ?? null)
  }

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>, index: number) => {
    if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
      e.preventDefault()
      const { value, selectionStart, selectionEnd } = e.currentTarget
      const next = toLine(value.slice(selectionEnd))
      onChange([...lines.slice(0, index), { ...lines[index], text: value.slice(0, selectionStart) }, next, ...lines.slice(index + 1)])
      setFocusId(next.id)
    } else if (e.key === 'Backspace' && !e.currentTarget.value && lines.length > 1) {
      e.preventDefault()
      remove(index)
    }
  }

  const onPaste = (e: ClipboardEvent<HTMLTextAreaElement>, index: number) => {
    const parts = e.clipboardData.getData('text').split(/\r?\n/).map((t) => t.trim()).filter(Boolean)
    if (parts.length < 2) return
    e.preventDefault()
    if (lines[index].text.trim()) insert(index + 1, parts)
    else {
      const added = parts.map(toLine)
      onChange([...lines.slice(0, index), ...added, ...lines.slice(index + 1)])
      setFocusId(added[added.length - 1].id)
    }
  }

  const byId = new Map(lines.map((l) => [l.id, l]))
  return (
    <fieldset ref={listRef}>
      <legend className="mb-1.5 text-[13px] font-semibold text-gray-700 dark:text-gray-400">{label}</legend>
      <ol ref={list} {...listProps('lines')} className="overflow-hidden rounded-lg border border-gray-300 dark:border-edge">
        {order.lines.map((id, i) => (
          <li
            key={id}
            {...itemProps(id)}
            className="flex items-start border-b border-gray-200 bg-white last:border-0 focus-within:bg-primary-50 dark:border-edge dark:bg-surface-2 dark:focus-within:bg-surface-3"
          >
            <DragHandle name={`${i + 1}-${itemName.toLowerCase()}`} className="h-11 w-8" {...handleProps(id)} />
            <textarea
              rows={1}
              aria-label={`${itemName} ${i + 1}`}
              value={byId.get(id)?.text ?? ''}
              onChange={(e) => onChange(lines.map((l) => (l.id === id ? { ...l, text: e.target.value } : l)))}
              onKeyDown={(e) => onKeyDown(e, i)}
              onPaste={(e) => onPaste(e, i)}
              className="field-sizing-content min-h-11 min-w-0 flex-1 resize-none bg-transparent py-2.5 text-base leading-relaxed text-gray-900 outline-none sm:text-sm dark:text-gray-100"
            />
            <button
              type="button"
              onClick={() => remove(i)}
              aria-label={`${i + 1}-${itemName.toLowerCase()}ni o‘chirish`}
              className="flex h-11 w-10 shrink-0 cursor-pointer items-center justify-center rounded-lg text-gray-400 hover:text-red-600 dark:hover:text-red-300"
            >
              <X size={16} aria-hidden />
            </button>
          </li>
        ))}
        <li>
          <button
            type="button"
            onClick={() => insert(lines.length, [''])}
            className="flex h-11 w-full cursor-pointer items-center gap-1.5 bg-gray-50 pl-2 text-[13px] font-semibold text-primary-700 hover:bg-primary-50 dark:bg-surface dark:text-primary-200 dark:hover:bg-surface-3"
          >
            <Plus size={16} aria-hidden /> {itemName} qo‘shish
          </button>
        </li>
      </ol>
    </fieldset>
  )
}
