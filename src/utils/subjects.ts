import {
  Atom,
  BookOpen,
  Calculator,
  Code,
  Dna,
  FlaskConical,
  GraduationCap,
  Landmark,
  Languages,
  Layers,
  type LucideIcon,
} from 'lucide-react'
import type { Tone } from '../components/Card'
import type { Subject } from '../types'

/** The icons an administrator can give a subject */
export const SUBJECT_ICONS: Record<string, LucideIcon> = {
  Code,
  Calculator,
  Atom,
  BookOpen,
  Languages,
  FlaskConical,
  Dna,
  Landmark,
  Layers,
  GraduationCap,
}

const TONES: Record<string, Tone> = {
  indigo: 'lapis',
  emerald: 'green',
  sky: 'sky',
  amber: 'gold',
  blue: 'sky',
  rose: 'pink',
  teal: 'teal',
  orange: 'orange',
  purple: 'violet',
  violet: 'violet',
}

export const subjectTone = (s: Pick<Subject, 'color'> | undefined): Tone => TONES[s?.color ?? ''] ?? 'lapis'
