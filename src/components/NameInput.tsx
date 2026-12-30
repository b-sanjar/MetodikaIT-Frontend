import { ArrowLeftRight } from 'lucide-react'
import { surnameFirst } from '../utils/names'
import { Input } from './Field'

/** A student's name, surname first; offers to swap the words when they are typed the other way round. */
export default function NameInput({ id, value, onChange }: { id?: string; value: string; onChange: (name: string) => void }) {
  const swapped = surnameFirst(value)
  return (
    <>
      <Input id={id} value={value} onChange={(e) => onChange(e.target.value)} placeholder="Aliyev Vali" required autoFocus />
      {swapped && (
        <button
          type="button"
          onClick={() => onChange(swapped)}
          className="mt-2 inline-flex cursor-pointer items-center gap-2 rounded-lg bg-primary-100 px-3 py-2 text-sm font-semibold text-primary-700 transition-colors hover:bg-primary-200 dark:bg-primary-400/20 dark:text-primary-200"
        >
          <ArrowLeftRight size={15} aria-hidden /> Familiyani oldinga qo‘yish: {swapped}
        </button>
      )}
    </>
  )
}
