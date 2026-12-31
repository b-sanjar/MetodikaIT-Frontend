import { Navigate } from 'react-router-dom'
import * as api from '../services/api'
import { useAuth } from '../context/AuthContext'
import { useFetch } from '../hooks/useFetch'
import { ErrorState, PageState, Spinner } from '../components/States'
import { teachesClass } from '../utils/access'
import { byClass } from '../utils/classes'
import { lastGrade } from '../utils/lessonChoice'

/** «Darslar» opens on a grade: the last one, else the first the user teaches, else the first with topics. */
export default function GradesPage() {
  const { user } = useAuth()
  const last = lastGrade()
  const { data, error, reload } = useFetch(async () => {
    if (last) return last
    const [classes, grades] = await Promise.all([api.getClasses(), api.getGradeSummaries()])
    const own = user?.role === 'teacher' ? classes.filter((c) => teachesClass(user, c)).sort(byClass)[0] : undefined
    return own?.grade ?? grades.find((g) => g.lessonCount > 0)?.grade ?? 1
  })

  const grade = last ?? data
  if (grade) return <Navigate to={`/lessons/${grade}`} replace />
  return <PageState>{error ? <ErrorState message={error} onRetry={reload} /> : <Spinner />}</PageState>
}
