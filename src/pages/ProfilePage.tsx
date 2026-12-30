import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Camera, Check, Trash2 } from 'lucide-react'
import * as api from '../services/api'
import { useAuth } from '../context/AuthContext'
import Avatar from '../components/Avatar'
import Button from '../components/Button'
import Card from '../components/Card'
import PageHeader from '../components/PageHeader'
import PhotoViewer from '../components/PhotoViewer'
import { Field, Input } from '../components/Field'
import { fileToAvatarDataURL } from '../utils/image'

export default function ProfilePage() {
  const { user, updateProfile } = useAuth()
  const fileRef = useRef<HTMLInputElement>(null)

  const [name, setName] = useState(user?.name ?? '')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [photo, setPhoto] = useState(user?.photo ?? '')
  const [password, setPassword] = useState('')
  const [password2, setPassword2] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const [viewer, setViewer] = useState(false)
  const [removing, setRemoving] = useState(false)

  const isTeacher = user?.role === 'teacher'

  // Teachers have extra contact fields stored on the teacher record
  useEffect(() => {
    if (!isTeacher || !user) return
    let alive = true
    api
      .getTeacherProfile(user.id)
      .then((t) => {
        if (alive && t) {
          setPhone(t.phone)
          setEmail(t.email)
        }
      })
      .catch((err: unknown) => {
        if (alive) setError(err instanceof Error ? err.message : 'Kontakt ma’lumotlarini yuklab bo‘lmadi')
      })
    return () => {
      alive = false
    }
  }, [isTeacher, user])

  if (!user) return null

  const onPhotoPick = async (file: File | undefined) => {
    if (!file) return
    if (file.size > 10 * 1024 * 1024) {
      setError('Rasm hajmi 10 MB dan oshmasin')
      return
    }
    setError(null)
    try {
      setPhoto(await fileToAvatarDataURL(file))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Rasmni o‘qib bo‘lmadi. Boshqa fayl tanlang')
    }
  }

  /** Telegram-style: removing the photo saves immediately, not on form submit. */
  const removePhoto = async () => {
    setRemoving(true)
    setError(null)
    try {
      await updateProfile({ photo: '' })
      setPhoto('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'O‘chirishda xatolik')
    } finally {
      setRemoving(false)
      setViewer(false)
    }
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setSaved(false)
    if (password && password !== password2) {
      setError('Parollar bir-biriga mos kelmadi')
      return
    }
    if (password && password.length < 4) {
      setError('Parol kamida 4 belgidan iborat bo‘lsin')
      return
    }
    setSaving(true)
    try {
      await updateProfile({
        name: name.trim(),
        photo,
        ...(isTeacher ? { phone: phone.trim(), email: email.trim() } : {}),
        ...(password ? { password } : {}),
      })
      setPassword('')
      setPassword2('')
      setSaved(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Saqlashda xatolik')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div>
      <PageHeader title="Profil" />

      <form onSubmit={submit} className="flex flex-col gap-6">
        <Card className="grid divide-gray-200 max-lg:divide-y lg:grid-cols-[1fr_1.3fr_1.3fr] lg:divide-x dark:divide-edge">
          <div className="flex items-center gap-5 p-5 sm:p-6">
            <button
              type="button"
              onClick={() => (photo ? setViewer(true) : fileRef.current?.click())}
              aria-label={photo ? 'Rasmni kattaroq ko‘rish' : 'Rasm yuklash'}
              className={photo ? 'cursor-zoom-in rounded-full' : 'cursor-pointer rounded-full'}
            >
              <Avatar name={name || user.name} photo={photo} size="xl" />
            </button>
            <div className="min-w-0">
              <h2 className="font-display text-xl font-bold text-gray-900 dark:text-white">{user.name}</h2>
              <p className="text-sm text-gray-600 dark:text-gray-300">{user.title}</p>
              <p className="text-sm break-words text-gray-600 dark:text-gray-300">Login: {user.login}</p>
              <Button type="button" variant="outline" size="sm" className="mt-3" onClick={() => fileRef.current?.click()}>
                <Camera size={15} aria-hidden /> {photo ? 'Rasmni almashtirish' : 'Rasm yuklash'}
              </Button>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  onPhotoPick(e.target.files?.[0])
                  e.target.value = ''
                }}
              />
            </div>
          </div>

          <div className="flex flex-col gap-4 p-5 sm:p-6">
            <Field label="Familiya va ism">
              <Input value={name} onChange={(e) => setName(e.target.value)} required autoComplete="name" />
            </Field>
            {isTeacher && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="Telefon">
                  <Input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+998 90 123 45 67" />
                </Field>
                <Field label="Email">
                  <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="siz@maktab.uz" />
                </Field>
              </div>
            )}
          </div>

          <div className="p-5 sm:p-6">
            <h2 className="font-display text-lg font-bold text-gray-900 dark:text-white">Parolni almashtirish</h2>
            <p className="mt-0.5 mb-4 text-sm text-gray-600 dark:text-gray-300">
              Bo‘sh qoldirsangiz, hozirgi parol o‘zgarmaydi.
            </p>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Yangi parol">
                <Input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="new-password"
                />
              </Field>
              <Field label="Yangi parol yana bir marta">
                <Input
                  type="password"
                  value={password2}
                  onChange={(e) => setPassword2(e.target.value)}
                  autoComplete="new-password"
                />
              </Field>
            </div>
          </div>
        </Card>

        <div className="flex flex-wrap items-center justify-end gap-x-4 gap-y-2">
          {error && (
            <p role="alert" className="text-sm text-red-600 dark:text-red-300">
              {error}
            </p>
          )}
          {saved && (
            <p role="status" className="flex items-center gap-1.5 text-sm text-emerald-700 dark:text-emerald-300">
              <Check size={16} aria-hidden /> Profil saqlandi
            </p>
          )}
          <Button type="submit" disabled={saving}>
            {saving ? 'Saqlanmoqda…' : 'Saqlash'}
          </Button>
        </div>
      </form>

      <PhotoViewer
        open={viewer && !!photo}
        src={photo}
        alt={name || user.name}
        onClose={() => setViewer(false)}
        actions={
          <>
            <Button
              variant="outline"
              onClick={() => {
                setViewer(false)
                fileRef.current?.click()
              }}
            >
              <Camera size={15} /> Almashtirish
            </Button>
            <Button variant="danger" onClick={removePhoto} disabled={removing}>
              <Trash2 size={15} /> {removing ? 'O‘chirilmoqda…' : 'O‘chirish'}
            </Button>
          </>
        }
      />
    </div>
  )
}
