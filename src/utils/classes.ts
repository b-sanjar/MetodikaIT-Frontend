// Every class keeps one colour wherever it appears.
const TONES = [
  { solid: 'bg-primary-600 text-white', line: 'text-primary-600 dark:text-primary-300', bar: 'bg-primary-600 dark:bg-primary-400' },
  { solid: 'bg-teal-700 text-white', line: 'text-teal-600 dark:text-teal-300', bar: 'bg-teal-600 dark:bg-teal-400' },
  { solid: 'bg-orange-700 text-white', line: 'text-orange-600 dark:text-orange-300', bar: 'bg-orange-500 dark:bg-orange-400' },
  { solid: 'bg-pink-700 text-white', line: 'text-pink-600 dark:text-pink-300', bar: 'bg-pink-600 dark:bg-pink-400' },
  { solid: 'bg-sky-700 text-white', line: 'text-sky-600 dark:text-sky-300', bar: 'bg-sky-600 dark:bg-sky-400' },
]

export function classTone(c: { grade: number; letter: string }) {
  return TONES[(c.grade * 2 + c.letter.charCodeAt(0) - 10 - 65 + TONES.length * 4) % TONES.length]
}

export function classLabel(c: { grade: number; letter: string }): string {
  return `${c.grade}-«${c.letter}»`
}

export function byClass(a: { grade: number; letter: string }, b: { grade: number; letter: string }): number {
  return a.grade - b.grade || a.letter.localeCompare(b.letter)
}
