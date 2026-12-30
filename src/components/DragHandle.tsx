import type { ButtonHTMLAttributes } from 'react'
import { GripVertical } from 'lucide-react'
import { cn } from '../utils/cn'

/** The grip an item is dragged by; spread `handleProps` of useSortable on it. */
export default function DragHandle({ name, className, ...rest }: { name: string } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      aria-label={`«${name}»ning o‘rnini almashtirish: sichqoncha bilan suring yoki strelkalarni bosing`}
      title="Surib joyini almashtiring"
      className={cn(
        'relative z-10 flex shrink-0 cursor-grab touch-none items-center justify-center rounded-lg text-gray-400 transition-colors select-none hover:bg-gray-200 hover:text-gray-700 dark:hover:bg-white/10 dark:hover:text-white',
        className ?? 'h-10 w-7',
      )}
      {...rest}
    >
      <GripVertical size={17} aria-hidden />
    </button>
  )
}
