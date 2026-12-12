import type { ClassGroup, SessionUser } from '../types'

/** May this user keep the class's journal and give its students points? Mirrors canTeachClass on the server. */
export function teachesClass(user: SessionUser | null, c: ClassGroup): boolean {
  if (!user) return false
  if (user.role === 'admin') return true
  return (
    user.role === 'teacher' &&
    (c.teacherId === user.id || c.tutorId === user.id || (user.classIds ?? []).includes(c.id))
  )
}
