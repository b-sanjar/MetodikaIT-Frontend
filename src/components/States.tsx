import type { ReactNode } from 'react'
import { CircleAlert, LoaderCircle } from 'lucide-react'
import Button from './Button'
import Card from './Card'
import { Ornament } from './Sky'

/** Stands in for a whole page while it loads or when it fails. */
export function PageState({ children }: { children: ReactNode }) {
  return (
    <>
      <div aria-hidden className="relative h-18">
        <div className="hero hero-bleed absolute -top-5 -bottom-20 -z-10 lg:-top-8" />
      </div>
      <Card>{children}</Card>
    </>
  )
}

export function Spinner({ label = 'Yuklanmoqda...' }: { label?: string }) {
  return (
    <div role="status" className="flex items-center justify-center gap-3 py-16 text-sm text-gray-500 dark:text-gray-400">
      <LoaderCircle size={20} className="animate-spin" aria-hidden />
      {label}
    </div>
  )
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-center gap-3 py-16 text-center">
      <CircleAlert size={24} className="text-red-600 dark:text-red-300" aria-hidden />
      <p className="max-w-md text-sm text-gray-700 dark:text-gray-300">{message}</p>
      {onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry}>
          Qayta urinish
        </Button>
      )}
    </div>
  )
}

export function EmptyState({ title, hint, action }: { title: string; hint?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-4 py-16 text-center">
      <Ornament className="mb-4 h-20 w-20" />
      <p className="font-display text-lg font-bold text-gray-900 dark:text-gray-100">{title}</p>
      {hint && <p className="mt-1 max-w-sm text-sm text-gray-500 dark:text-gray-400">{hint}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}
