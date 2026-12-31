const GRADE_KEY = 'mit:lessons_grade'
const SUBJECT_KEY = 'mit:lessons_subject'

/** The grade whose topics were open last, or null */
export function lastGrade(): number | null {
  const grade = Number(localStorage.getItem(GRADE_KEY))
  return grade >= 1 && grade <= 11 ? grade : null
}

export const rememberGrade = (grade: number) => localStorage.setItem(GRADE_KEY, String(grade))

export const lastSubject = () => localStorage.getItem(SUBJECT_KEY)

export const rememberSubject = (id: string) => localStorage.setItem(SUBJECT_KEY, id)
