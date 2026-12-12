import type { Tone } from '../components/Card'

// Every class keeps one colour wherever it appears.
const TONES: Tone[] = ['lapis', 'teal', 'orange', 'pink', 'sky']

export function classTone(c: { grade: number; letter: string }): Tone {
  return TONES[(c.grade * 2 + c.letter.charCodeAt(0) - 10 - 65 + TONES.length * 4) % TONES.length]
}

export function classLabel(c: { grade: number; letter: string }): string {
  return `${c.grade}-«${c.letter}»`
}

export function byClass(a: { grade: number; letter: string }, b: { grade: number; letter: string }): number {
  return a.grade - b.grade || a.letter.localeCompare(b.letter)
}
