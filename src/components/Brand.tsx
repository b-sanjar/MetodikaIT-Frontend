import { cn } from '../utils/cn'

/** The school's shield on a white plate (the logo file has a wide white border, cropped here). */
export function BrandMark({ className }: { className?: string }) {
  return (
    <span aria-hidden className={cn('flex shrink-0 overflow-hidden rounded-md bg-white', className ?? 'h-9 w-9')}>
      <img src="/logo-ilmkon.webp" alt="" className="h-full w-full scale-[1.35] object-contain" />
    </span>
  )
}

export default function Brand() {
  return (
    <span className="flex items-center gap-2.5">
      <BrandMark />
      <span className="font-display text-[17px] leading-tight font-semibold">Maktab Metodikasi</span>
    </span>
  )
}
