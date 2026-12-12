import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Eye, EyeOff } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import Button from '../components/Button'
import { currentSchoolYear, schoolYearLabel } from '../utils/schoolYear'

const LINE =
  'ruled h-11 w-full min-w-0 border-gray-400 text-lg text-primary-700 focus:border-primary-600 focus:outline-none dark:border-gray-500 dark:text-primary-200 dark:focus:border-chalk'

export default function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [loginName, setLoginName] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    try {
      await login(loginName.trim(), password)
      navigate('/')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Tizimga kirib bo‘lmadi. Qayta urinib ko‘ring.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="rounded-lg border-4 border-double border-cover-edge bg-white px-6 py-7 text-gray-900 sm:px-9 sm:py-9 dark:bg-surface dark:text-gray-100">
      <h1 className="text-center font-display text-3xl font-semibold">Elektron jurnal</h1>
      <p className="mt-1 text-center text-sm text-gray-500 dark:text-gray-400">
        {schoolYearLabel(currentSchoolYear())} o‘quv yili
      </p>

      <form onSubmit={submit} className="mt-7 flex flex-col gap-5">
        <label className="flex items-end gap-3">
          <span className="w-14 shrink-0 pb-2 text-sm font-medium">Login</span>
          <input
            value={loginName}
            onChange={(e) => setLoginName(e.target.value)}
            className={LINE}
            autoFocus
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            required
          />
        </label>
        <div className="flex items-end gap-3">
          <label htmlFor="login-password" className="w-14 shrink-0 pb-2 text-sm font-medium">
            Parol
          </label>
          <div className="relative min-w-0 flex-1">
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={`${LINE} pr-11`}
              autoComplete="current-password"
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? 'Parolni yashirish' : 'Parolni ko‘rsatish'}
              title={showPassword ? 'Parolni yashirish' : 'Parolni ko‘rsatish'}
              className="absolute right-0 bottom-0.5 flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg text-gray-500 transition-colors hover:text-gray-900 dark:hover:text-gray-100"
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </div>

        {error && (
          <p role="alert" className="text-sm text-red-600 dark:text-red-300">
            {error}
          </p>
        )}

        <Button type="submit" size="lg" disabled={loading} className="mt-2 w-full">
          {loading ? 'Tekshirilmoqda…' : 'Kirish'}
        </Button>
      </form>

      <p className="mt-6 border-t border-gray-200 pt-5 text-center text-sm text-gray-500 dark:border-edge dark:text-gray-400">
        Ota-onamisiz?{' '}
        <Link
          to="/parents"
          className="font-medium text-primary-600 underline underline-offset-3 hover:text-primary-700 dark:text-primary-300"
        >
          Farzand kodi bilan kiring
        </Link>
      </p>
    </div>
  )
}
