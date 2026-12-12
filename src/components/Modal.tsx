import { useEffect, useId, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { cn } from '../utils/cn'

export type ModalSize = 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl' | '4xl' | 'full'

interface Props {
  open: boolean
  title?: string
  subtitle?: string
  icon?: ReactNode
  onClose: () => void
  children: ReactNode
  size?: ModalSize
  className?: string
  bodyClassName?: string
}

const SIZE_MAP: Record<ModalSize, string> = {
  sm: 'sm:max-w-md',      // ~448px (tasdiqlash, qisqa xabarlar)
  md: 'sm:max-w-lg',      // ~512px (standart formalar)
  lg: 'sm:max-w-2xl',     // ~672px (kattaroq formalar)
  xl: 'sm:max-w-3xl',     // ~768px (dars qo‘shish, mavzular tanlash)
  '2xl': 'sm:max-w-5xl',  // ~1024px (keng profillar, jadvallar)
  '3xl': 'sm:max-w-6xl',  // ~1152px (to‘liq o‘quvchi profili va statistika)
  '4xl': 'sm:max-w-7xl',  // ~1280px (juda katta ekranlar)
  full: 'sm:max-w-[95vw]',
}

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

// Open dialogs, innermost last: Esc and Tab belong to the innermost one only.
const openDialogs: symbol[] = []

// Rendered through a portal: pages animate with transforms, and a transformed
// ancestor would otherwise become the containing block for position:fixed.
export default function Modal({
  open,
  title,
  subtitle,
  icon,
  onClose,
  children,
  size,
  className,
  bodyClassName,
}: Props) {
  const titleId = useId()
  const dialogRef = useRef<HTMLDivElement>(null)
  // Callers pass inline handlers; reading the latest one keeps the effect below from re-running on every render.
  const onCloseRef = useRef(onClose)
  useEffect(() => {
    onCloseRef.current = onClose
  })

  useEffect(() => {
    if (!open) return
    const token = Symbol('dialog')
    openDialogs.push(token)
    const returnFocus = document.activeElement as HTMLElement | null
    const dialog = dialogRef.current
    // Focus [data-autofocus], else the first field (or button), unless something inside already took focus (autoFocus).
    if (dialog && !dialog.contains(document.activeElement)) {
      const first =
        dialog.querySelector<HTMLElement>('[data-autofocus]') ??
        dialog.querySelector<HTMLElement>(
          'input:not([disabled]), select:not([disabled]), textarea:not([disabled])',
        ) ??
        dialog.querySelector<HTMLElement>(FOCUSABLE)
      ;(first ?? dialog).focus()
    }

    const onKey = (e: KeyboardEvent) => {
      if (openDialogs[openDialogs.length - 1] !== token || !dialog) return
      if (e.key === 'Escape') {
        e.preventDefault()
        onCloseRef.current()
        return
      }
      if (e.key !== 'Tab') return
      const items = [...dialog.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.offsetParent !== null)
      if (!items.length) return
      const first = items[0]
      const last = items[items.length - 1]
      if (e.shiftKey && (document.activeElement === first || !dialog.contains(document.activeElement))) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      openDialogs.splice(openDialogs.indexOf(token), 1)
      if (!openDialogs.length) document.body.style.overflow = ''
      if (returnFocus?.isConnected) returnFocus.focus()
    }
  }, [open])

  if (!open) return null

  const resolvedSize = SIZE_MAP[size ?? 'md']

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5">
      <div
        className="animate-fade absolute inset-0 bg-gray-950/55 dark:bg-black/65"
        onClick={onClose}
        aria-hidden
      />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        tabIndex={-1}
        {...(title ? { 'aria-labelledby': titleId } : { 'aria-label': 'Muloqot oynasi' })}
        className={cn(
          'animate-pop relative z-10 flex outline-none max-h-[calc(100vh-2rem)] sm:max-h-[calc(100vh-3.5rem)] w-full flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-(--shadow-sheet) dark:border-edge dark:bg-surface',
          resolvedSize,
          className,
        )}
      >
        {title && (
          <div className="flex shrink-0 items-center justify-between gap-4 border-b border-gray-200 px-5 py-4 sm:px-6 dark:border-edge">
            <div className="flex items-center gap-3 min-w-0">
              {icon && (
                <span className="flex shrink-0 text-primary-600 dark:text-primary-300">
                  {icon}
                </span>
              )}
              <div className="min-w-0">
                <h2 id={titleId} className="font-display text-lg leading-snug font-semibold text-gray-900 dark:text-white">
                  {title}
                </h2>
                {subtitle && (
                  <p className="mt-0.5 text-[13px] text-gray-500 dark:text-gray-400">
                    {subtitle}
                  </p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Yopish"
              className="-mr-2 rounded-lg p-2.5 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-900 dark:hover:bg-white/10 dark:hover:text-gray-200 cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>
        )}
        <div className={cn('overflow-y-auto p-5 sm:p-6', bodyClassName)}>{children}</div>
      </div>
    </div>,
    document.body,
  )
}
