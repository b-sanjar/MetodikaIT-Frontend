import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react'
import { cn } from '../utils/cn'

const inputBase =
  'h-11 w-full rounded-lg border border-gray-300 bg-white px-3.5 text-base text-gray-900 placeholder:text-gray-400 transition-colors focus:border-primary-500 focus:outline-2 focus:outline-offset-0 focus:outline-primary-500/40 sm:text-sm dark:border-edge dark:bg-surface-2 dark:text-gray-100 dark:placeholder:text-gray-500 dark:focus:border-primary-400 dark:focus:outline-primary-400/40'

/**
 * Wraps the control in its label. Pass `htmlFor` for composite controls (comboboxes, button groups),
 * where a wrapping label would re-route clicks inside them.
 */
export function Field({ label, htmlFor, children }: { label: string; htmlFor?: string; children: ReactNode }) {
  if (htmlFor) {
    return (
      <div>
        <label htmlFor={htmlFor} className="mb-1.5 block text-[13px] font-semibold text-gray-700 dark:text-gray-400">
          {label}
        </label>
        {children}
      </div>
    )
  }
  return (
    <label className="block">
      <span className="mb-1.5 block text-[13px] font-semibold text-gray-700 dark:text-gray-400">{label}</span>
      {children}
    </label>
  )
}

export function Input({ className, ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(inputBase, className)} {...rest} />
}

export function Textarea({ className, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn(inputBase, 'h-auto min-h-24 resize-y py-2 leading-relaxed', className)} {...rest} />
}

export function Select({ className, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={cn(inputBase, 'cursor-pointer', className)} {...rest}>
      {children}
    </select>
  )
}
