import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Eye, EyeOff } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import Button from '../components/Button'
import Card from '../components/Card'
import { Field, Input } from '../components/Field'
import { currentSchoolYear, schoolYearLabel } from '../utils/schoolYear'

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
    <Card className="p-6 sm:p-8">
      <h1 className="font-display text-3xl font-extrabold">Tizimga kirish</h1>
      <p className="mt-1.5 text-[15px] text-gray-600 dark:text-gray-300">
        {schoolYearLabel(currentSchoolYear())} o‘quv yili. Login va parolni administrator beradi.
      </p>

      <form onSubmit={submit} className="mt-6 flex flex-col gap-4">
        <Field label="Login">
          <Input
            value={loginName}
            onChange={(e) => setLoginName(e.target.value)}
            className="h-12!"
            autoFocus
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            required
          />
        </Field>
        <Field label="Parol" htmlFor="login-password">
          <div className="relative">
            <Input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="h-12! pr-12"
              autoComplete="current-password"
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? 'Parolni yashirish' : 'Parolni ko‘rsatish'}
              title={showPassword ? 'Parolni yashirish' : 'Parolni ko‘rsatish'}
              className="absolute inset-y-1 right-1 flex w-10 cursor-pointer items-center justify-center rounded-md text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-900 dark:text-gray-400 dark:hover:bg-white/8 dark:hover:text-gray-100"
            >
              {showPassword ? <EyeOff size={18} aria-hidden /> : <Eye size={18} aria-hidden />}
            </button>
          </div>
        </Field>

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
          className="font-semibold text-primary-600 underline underline-offset-3 hover:text-primary-700 dark:text-primary-300"
        >
          Farzand kodi bilan kiring
        </Link>
      </p>
    </Card>
  )
}
