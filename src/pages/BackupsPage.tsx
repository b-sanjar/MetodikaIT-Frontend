import { useRef, useState } from 'react'
import { CalendarClock, Check, Download, FileUp, History, Hourglass, Save, ShieldCheck, TriangleAlert } from 'lucide-react'
import * as api from '../services/api'
import { useFetch } from '../hooks/useFetch'
import Button from '../components/Button'
import Card from '../components/Card'
import Modal from '../components/Modal'
import Num from '../components/Num'
import PageHeader from '../components/PageHeader'
import { EmptyState, ErrorState, PageState, Spinner } from '../components/States'
import type { Backup, BackupKind } from '../types'
import { cn } from '../utils/cn'
import { formatDateLong, formatDateShort, todayISO, weekday } from '../utils/format'
import { saveFile } from '../utils/saveFile'

const KINDS: Record<BackupKind, { label: string; icon: typeof Save; tone: string }> = {
  auto: { label: 'Kunlik nusxa', icon: CalendarClock, tone: 'tone-sky' },
  manual: { label: 'O‘zingiz olgan nusxa', icon: Save, tone: 'tone-green' },
  safety: { label: 'Ehtiyot nusxa', icon: ShieldCheck, tone: 'tone-orange' },
  file: { label: 'Fayldan yuklangan', icon: FileUp, tone: 'tone-violet' },
}

/** Parts of a copy as the user knows them; the rest (points, bells) goes along with these. */
const PARTS: { key: string; label: string }[] = [
  { key: 'classes', label: 'sinf' },
  { key: 'students', label: 'o‘quvchi' },
  { key: 'teachers', label: 'o‘qituvchi' },
  { key: 'lessons', label: 'mavzu' },
  { key: 'journalColumns', label: 'jurnaldagi dars' },
  { key: 'journalEntries', label: 'baho va davomat' },
  { key: 'quarterGrades', label: 'chorak bahosi' },
  { key: 'subjects', label: 'fan' },
  { key: 'schedule', label: 'jadvaldagi dars' },
]

const fileSize = (bytes: number) => (bytes < 1024 * 1024 ? `${Math.ceil(bytes / 1024)} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`)
const clock = (iso: string) => new Date(iso).toLocaleTimeString('uz', { hour: '2-digit', minute: '2-digit', hour12: false })
const count = (n: number) => n.toLocaleString('ru-RU')
const message = (err: unknown) => (err instanceof Error ? err.message : 'Xatolik yuz berdi')

function dayName(day: string): string {
  const days = Math.round((Date.parse(todayISO()) - Date.parse(day)) / 86400_000)
  if (days === 0) return 'Bugun'
  if (days === 1) return 'Kecha'
  return formatDateShort(day)
}

/** What a restore would change, then the restore itself. */
function RestoreModal({ backup, onClose }: { backup: Backup; onClose: () => void }) {
  const { data, loading, error, reload } = useFetch(() => api.compareBackup(backup.id), [backup.id])
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState<string | null>(null)
  const [done, setDone] = useState(false)

  const rows = PARTS.flatMap(({ key, label }) => {
    const change = data?.[key]
    return change && change.back + change.changed + change.gone ? [{ key, label, ...change }] : []
  })
  const differs = data ? Object.values(data).some((c) => c.back + c.changed + c.gone > 0) : false
  const loses = rows.filter((r) => r.gone)

  const restore = async () => {
    setBusy(true)
    setFailed(null)
    try {
      await api.restoreBackup(backup.id)
      setDone(true)
    } catch (err) {
      setFailed(message(err))
    } finally {
      setBusy(false)
    }
  }

  // Every page keeps some data in memory, so the site starts afresh.
  const finish = () => window.location.assign('/')

  return (
    <Modal
      open
      size="lg"
      title={done ? 'Ma’lumotlar tiklandi' : 'Shu nusxaga qaytish'}
      subtitle={`${formatDateLong(backup.day)}, soat ${clock(backup.createdAt)} holati`}
      onClose={busy ? () => {} : done ? finish : onClose}
    >
      {done ? (
        <div className="flex flex-col gap-5">
          <p className="flex items-start gap-3 text-[15px] text-gray-700 dark:text-gray-200">
            <Check size={22} className="mt-0.5 shrink-0 text-emerald-600 dark:text-emerald-300" aria-hidden />
            Hammasi {formatDateShort(backup.day)} kungi holatga qaytdi. Tiklashdan oldingi holat ham «Ehtiyot nusxa» bo‘lib saqlandi: fikringiz
            o‘zgarsa, unga qaytasiz.
          </p>
          <Button className="self-end" onClick={finish}>
            Bosh sahifaga o‘tish
          </Button>
        </div>
      ) : loading ? (
        <Spinner label="Hozirgi holat bilan solishtirilmoqda…" />
      ) : error || !data ? (
        <ErrorState message={error ?? 'Solishtirib bo‘lmadi'} onRetry={reload} />
      ) : !differs ? (
        <div className="flex flex-col gap-5">
          <p className="text-[15px] text-gray-700 dark:text-gray-200">Bu nusxa hozirgi holat bilan bir xil. Tiklashga hojat yo‘q.</p>
          <Button className="self-end" onClick={onClose}>
            Yopish
          </Button>
        </div>
      ) : (
        <div className="flex flex-col gap-5">
          {rows.length > 0 ? (
            <table className="w-full text-left text-[15px]">
              <thead className="text-[13px] text-gray-500 dark:text-gray-400">
                <tr>
                  <th className="pb-2 font-semibold">Nima</th>
                  <th className="pb-2 text-right font-semibold">Qaytadi</th>
                  <th className="pb-2 text-right font-semibold">Eskisiga o‘zgaradi</th>
                  <th className="pb-2 text-right font-semibold">O‘chadi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 border-y border-gray-200 dark:divide-edge dark:border-edge">
                {rows.map((r) => (
                  <tr key={r.key}>
                    <th scope="row" className="py-2.5 font-semibold text-gray-900 first-letter:uppercase dark:text-white">
                      {r.label}
                    </th>
                    <td className={cn('text-right font-bold', r.back ? 'text-emerald-700 dark:text-emerald-300' : 'text-gray-400')}>{count(r.back)}</td>
                    <td className={cn('text-right font-bold', r.changed ? 'text-amber-600 dark:text-amber-300' : 'text-gray-400')}>{count(r.changed)}</td>
                    <td className={cn('text-right font-bold', r.gone ? 'text-red-600 dark:text-red-300' : 'text-gray-400')}>{count(r.gone)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="text-[15px] text-gray-700 dark:text-gray-200">Faqat ballar yoki qo‘ng‘iroq vaqtlari farq qiladi.</p>
          )}
          {loses.length > 0 && (
            <p className="flex items-start gap-2.5 rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-200">
              <TriangleAlert size={18} className="mt-0.5 shrink-0" aria-hidden />
              Shu nusxadan keyin qo‘shilgan {loses.map((r) => `${count(r.gone)} ta ${r.label}`).join(', ')} o‘chadi.
            </p>
          )}
          <p className="text-sm text-gray-600 dark:text-gray-300">
            Tiklashdan oldin hozirgi holatdan ehtiyot nusxa olinadi. Tiklash paytida boshqalar jurnalga baho qo‘ymagani ma’qul.
          </p>
          {failed && (
            <p role="alert" className="text-sm text-red-600 dark:text-red-300">
              {failed}. Sahifani yangilab, qaytadan urinib ko‘ring.
            </p>
          )}
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={onClose} disabled={busy}>
              Bekor qilish
            </Button>
            <Button variant="danger" onClick={restore} disabled={busy}>
              <History size={17} aria-hidden /> {busy ? 'Tiklanmoqda…' : 'Shu holatga qaytarish'}
            </Button>
          </div>
        </div>
      )}
    </Modal>
  )
}

export default function BackupsPage() {
  const { data, loading, error, reload } = useFetch(() => api.getBackups())
  const fileInput = useRef<HTMLInputElement>(null)
  const [restoring, setRestoring] = useState<Backup | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const [note, setNote] = useState<{ text: string; bad?: boolean } | null>(null)

  if (loading)
    return (
      <PageState>
        <Spinner />
      </PageState>
    )
  if (error || !data)
    return (
      <PageState>
        <ErrorState message={error ?? 'Nusxalarni yuklab bo‘lmadi'} onRetry={reload} />
      </PageState>
    )

  const run = async (name: string, job: () => Promise<string>) => {
    setBusy(name)
    setNote(null)
    try {
      setNote({ text: await job() })
    } catch (err) {
      setNote({ text: message(err), bad: true })
    } finally {
      setBusy(null)
    }
  }

  const create = () =>
    run('create', async () => {
      await api.createBackup()
      reload()
      return 'Nusxa olindi'
    })

  const download = (b: Backup) =>
    run(b.id, async () => {
      await saveFile(`metodika-${b.day}.json.gz`, await api.getBackupFile(b.id))
      return 'Fayl tayyor. Uni kompyuteringizda yoki fleshkada saqlang'
    })

  const upload = (file: File) =>
    run('import', async () => {
      const { id } = await api.importBackup(file)
      const list = await api.getBackups()
      reload()
      setRestoring(list.find((b) => b.id === id) ?? null)
      return 'Fayl yuklandi'
    })

  const latest = data[0]

  return (
    <div>
      <PageHeader
        title="Zaxira nusxa"
        subtitle="Baho, davomat, mavzu va o‘quvchilarning nusxasi har kuni o‘zi olinadi"
        actions={
          <>
            <Button variant="glass" onClick={() => fileInput.current?.click()} disabled={busy !== null}>
              <FileUp size={18} aria-hidden /> {busy === 'import' ? 'Yuklanmoqda…' : 'Fayldan tiklash'}
            </Button>
            <Button variant="gold" onClick={create} disabled={busy !== null}>
              <Save size={18} aria-hidden /> {busy === 'create' ? 'Olinmoqda…' : 'Hozir nusxa olish'}
            </Button>
          </>
        }
      />
      <input
        ref={fileInput}
        type="file"
        accept=".gz,application/gzip"
        className="hidden"
        aria-label="Zaxira nusxa fayli"
        onChange={(e) => {
          const file = e.target.files?.[0]
          e.target.value = ''
          if (file) upload(file)
        }}
      />

      {note && (
        <Card className="mb-4 p-4 font-semibold">
          <p role={note.bad ? 'alert' : 'status'} className={note.bad ? 'text-red-700 dark:text-red-300' : 'text-emerald-700 dark:text-emerald-300'}>
            {note.text}
          </p>
        </Card>
      )}

      <div className="grid items-start gap-4 sm:gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(20rem,28rem)]">
        <Card className="overflow-hidden">
          {data.length === 0 ? (
            <EmptyState
              title="Hali nusxa yo‘q"
              hint="Birinchi kunlik nusxa server keyingi safar ishga tushganda olinadi. Kutmasdan hozir ham olishingiz mumkin."
              action={
                <Button onClick={create} disabled={busy !== null}>
                  Hozir nusxa olish
                </Button>
              }
            />
          ) : (
            <ul className="divide-y divide-gray-200 dark:divide-edge">
              {data.map((b) => {
                const { label, icon: Icon, tone } = KINDS[b.kind]
                return (
                  <li key={b.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3.5 sm:px-5">
                    <span className={cn('tone-fill flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white', tone)}>
                      <Icon size={20} aria-hidden />
                    </span>
                    <div className="min-w-0 flex-1 leading-snug">
                      <p className="font-bold text-gray-900 dark:text-white">
                        {dayName(b.day)}, {clock(b.createdAt)}
                      </p>
                      <p className="text-[13px] text-gray-600 dark:text-gray-300">
                        {b.reason || label}. {count(b.counts.students ?? 0)} o‘quvchi, {count(b.counts.journalEntries ?? 0)} baho va davomat,{' '}
                        {fileSize(b.size)}
                      </p>
                    </div>
                    <div className="flex gap-2 max-sm:w-full max-sm:pl-15">
                      <Button variant="outline" size="sm" onClick={() => download(b)} disabled={busy !== null}>
                        <Download size={15} aria-hidden /> {busy === b.id ? 'Tayyorlanmoqda…' : 'Yuklab olish'}
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => setRestoring(b)} disabled={busy !== null}>
                        <History size={15} aria-hidden /> Tiklash
                      </Button>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </Card>

        <div className="flex flex-col gap-4 sm:gap-5">
          {latest && (
            <section className="tile on-hero relative isolate overflow-hidden rounded-2xl p-5 max-xl:hidden">
              <ShieldCheck size={150} strokeWidth={1.1} aria-hidden className="absolute -right-6 -bottom-8 -z-10 opacity-20" />
              <h2 className="font-display text-lg font-bold">Oxirgi nusxada</h2>
              <dl className="mt-3 grid grid-cols-2 gap-x-5 gap-y-3">
                {PARTS.filter((p) => latest.counts[p.key]).slice(0, 6).map((p) => (
                  <div key={p.key} className="flex flex-col-reverse">
                    <dt className="text-[13px] first-letter:uppercase">{p.label}</dt>
                    <dd>
                      <Num value={latest.counts[p.key]} className="text-3xl" />
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          )}
          <Card className="tone-teal p-5 text-sm leading-relaxed text-gray-700 dark:text-gray-200">
            <h2 className="star-title font-display text-lg font-bold text-gray-900 dark:text-white">Qanday ishlaydi</h2>
            <ul className="mt-3 flex flex-col gap-3">
              <li className="flex gap-3">
                <CalendarClock size={19} className="mt-0.5 shrink-0 text-sky-700 dark:text-sky-300" aria-hidden />
                Har kuni bitta nusxa olinadi. Oxirgi 14 kun va har oyning birinchi nusxasi saqlanadi, eskilari o‘zi o‘chadi.
              </li>
              <li className="flex gap-3">
                <ShieldCheck size={19} className="mt-0.5 shrink-0 text-amber-600 dark:text-amber-300" aria-hidden />
                Sinf o‘chirilsa yoki nusxa tiklansa, undan oldin ehtiyot nusxa olinadi.
              </li>
              <li className="flex gap-3">
                <Hourglass size={19} className="mt-0.5 shrink-0 text-emerald-600 dark:text-emerald-300" aria-hidden />
                Nusxalar bazaning o‘zida turadi. Baza butunlay yo‘qolishidan saqlanish uchun oyda bir marta faylni yuklab oling.
              </li>
            </ul>
            <p className="mt-4 border-t border-gray-200 pt-3 text-[13px] text-gray-600 dark:border-edge dark:text-gray-300">
              Faylda o‘quvchilarning ismi, kodi va baholari bor, uni begonalarga bermang. Oxirgi nusxa: {latest ? `${weekday(latest.day)}, ${formatDateShort(latest.day)}` : 'yo‘q'}.
            </p>
          </Card>
        </div>
      </div>

      {restoring && <RestoreModal backup={restoring} onClose={() => setRestoring(null)} />}
    </div>
  )
}
