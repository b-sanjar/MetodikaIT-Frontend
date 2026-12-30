import type { ReactNode } from 'react'
import { Outlet } from 'react-router-dom'
import Brand from '../components/Brand'
import Panorama from '../components/Panorama'
import { GRADE_TONES } from '../components/journal/grades'
import { cn } from '../utils/cn'
import { dayTime } from '../utils/sections'

const SAMPLE = [
  { day: 'Du', grades: [5, 4, 5] },
  { day: 'Se', grades: [4, 5] },
  { day: 'Ch', grades: [5, 3, 4, 5] },
  { day: 'Pa', grades: [5, 5] },
  { day: 'Ju', grades: [4, 5, 5] },
]

/** Sign-in pages: Samarkand under the sky of this hour, with a glimpse of the journal, the form beside it. */
export default function AuthLayout({ children }: { children?: ReactNode }) {
  return (
    <div className="min-h-screen bg-paper text-gray-900 lg:grid lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] dark:text-gray-100">
      <div data-time={dayTime()} className="sky on-hero relative isolate flex flex-col justify-between px-5 pt-6 pb-24 sm:px-8 lg:p-12">
        <div className="absolute inset-0 -z-10">
          <Panorama section="home" wide />
        </div>
        <Brand />
        <div className="max-lg:hidden">
          <p className="max-w-xl font-display text-5xl leading-[1.12] font-extrabold text-balance">
            Dars, baho va davomat bitta joyda
          </p>
          <div
            aria-hidden
            className="mt-8 mb-[24vh] w-fit rounded-2xl bg-white p-6 shadow-(--shadow-sheet) dark:bg-surface"
          >
            {SAMPLE.map(({ day, grades }) => (
              <div key={day} className="flex items-center gap-2 py-1.5">
                <span className="w-10 text-sm font-bold text-gray-500 dark:text-gray-400">{day}</span>
                {grades.map((g, i) => (
                  <span key={i} className={cn('flex h-10 w-13 items-center justify-center rounded-md font-bold', GRADE_TONES[g])}>
                    {g}
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="flex items-center justify-center px-4 pb-10 max-lg:-mt-16 sm:px-8 lg:py-10">
        <div className="w-full max-w-md">{children ?? <Outlet />}</div>
      </div>
    </div>
  )
}
