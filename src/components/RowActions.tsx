import { Pencil, Trash2 } from 'lucide-react'

const BUTTON = 'cursor-pointer rounded-lg p-2.5 text-gray-400 transition-colors'

/** Edit and delete buttons at the end of a list row. */
export default function RowActions({ name, onEdit, onDelete }: { name: string; onEdit: () => void; onDelete: () => void }) {
  return (
    <span className="flex shrink-0">
      <button
        type="button"
        onClick={onEdit}
        aria-label={`Tahrirlash: ${name}`}
        title="Tahrirlash"
        className={`${BUTTON} hover:bg-primary-100 hover:text-primary-700 dark:hover:bg-white/10 dark:hover:text-white`}
      >
        <Pencil size={16} aria-hidden />
      </button>
      <button
        type="button"
        onClick={onDelete}
        aria-label={`O‘chirish: ${name}`}
        title="O‘chirish"
        className={`${BUTTON} hover:bg-red-100 hover:text-red-600 dark:hover:bg-red-400/20 dark:hover:text-red-300`}
      >
        <Trash2 size={16} aria-hidden />
      </button>
    </span>
  )
}
