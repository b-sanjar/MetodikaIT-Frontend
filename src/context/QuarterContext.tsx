/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useState, type ReactNode } from 'react'
import { QUARTER_NAMES } from '../data/curriculum'
import { currentSchoolYear } from '../utils/schoolYear'

// Stored as "<school year>:<quarter>", so last year's choice does not carry into a new school year.
const QUARTER_STORAGE_KEY = 'mit:selected_quarter'

function saveQuarter(q: number) {
  try {
    localStorage.setItem(QUARTER_STORAGE_KEY, `${currentSchoolYear()}:${q}`)
  } catch {
    // private mode: the choice lasts for this tab only
  }
}

function getDefaultQuarter(): number {
  const [year, saved] = (localStorage.getItem(QUARTER_STORAGE_KEY) || '').split(':').map(Number)
  if (year === currentSchoolYear() && saved >= 1 && saved <= 4) return saved

  // Nothing chosen this school year: the quarter the calendar is in. It is only stored once the user
  // picks one, so the month-based guess never sticks.
  const month = new Date().getMonth() // 0-based
  if (month >= 8 && month <= 9) return 1 // Sep, Oct
  if (month >= 10 && month <= 11) return 2 // Nov, Dec
  if (month >= 0 && month <= 2) return 3 // Jan, Feb, Mar
  if (month >= 3 && month <= 5) return 4 // Apr, May, Jun
  return 1 // Summer fallback
}

interface QuarterContextType {
  quarter: number
  setQuarter: (q: number) => void
  quarterName: string
  allQuarterNames: string[]
}

const QuarterContext = createContext<QuarterContextType | null>(null)

export function QuarterProvider({ children }: { children: ReactNode }) {
  const [quarter, setQuarterState] = useState<number>(getDefaultQuarter)

  const setQuarter = (q: number) => {
    const valid = Math.min(4, Math.max(1, q))
    setQuarterState(valid)
    saveQuarter(valid)
  }

  const quarterName = QUARTER_NAMES[quarter - 1] || `${quarter}-chorak`

  return (
    <QuarterContext.Provider
      value={{
        quarter,
        setQuarter,
        quarterName,
        allQuarterNames: QUARTER_NAMES,
      }}
    >
      {children}
    </QuarterContext.Provider>
  )
}

export function useQuarter(): QuarterContextType {
  const ctx = useContext(QuarterContext)
  if (!ctx) {
    // Graceful fallback if used outside provider
    const fallbackQ = getDefaultQuarter()
    return {
      quarter: fallbackQ,
      setQuarter: saveQuarter,
      quarterName: QUARTER_NAMES[fallbackQ - 1] || `${fallbackQ}-chorak`,
      allQuarterNames: QUARTER_NAMES,
    }
  }
  return ctx
}

