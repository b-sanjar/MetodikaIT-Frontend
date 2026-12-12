import { useCallback, useEffect, useMemo, useState, type MouseEvent } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ChevronLeft, ChevronRight, Maximize, Minimize, X } from 'lucide-react'
import * as api from '../services/api'
import { useFetch } from '../hooks/useFetch'
import { ErrorState, Spinner } from '../components/States'
import type { Lesson } from '../types'
import { cn } from '../utils/cn'
import { formatDateLong, todayISO } from '../utils/format'

interface Slide {
  kind: 'title' | 'content' | 'closing'
  title: string
  note?: string
  text?: string
  items?: string[]
  numbered?: boolean
}

/** One idea per slide; parts of the lesson that are still empty get no slide. */
function buildSlides(lesson: Lesson): Slide[] {
  const slides: Slide[] = [
    { kind: 'title', title: lesson.title, note: [`${lesson.grade}-sinf`, lesson.subjectName].filter(Boolean).join(', ') },
  ]
  if (lesson.objective) slides.push({ kind: 'content', title: 'Bugun nimani o‘rganamiz?', text: lesson.objective })
  lesson.theory.forEach((text, i) =>
    slides.push({
      kind: 'content',
      title: lesson.title,
      note: lesson.theory.length > 1 ? `Nazariya, ${i + 1}-qism` : 'Nazariya',
      text,
    }),
  )
  if (lesson.practice.length)
    slides.push({ kind: 'content', title: 'Amaliy topshiriqlar', items: lesson.practice, numbered: true })
  if (lesson.outcomes.length) slides.push({ kind: 'content', title: 'Bugun nimalarni bilib oldik?', items: lesson.outcomes })
  if (lesson.homework) slides.push({ kind: 'content', title: 'Uyga vazifa', text: lesson.homework })
  slides.push({ kind: 'closing', title: 'E’tiboringiz uchun rahmat!', text: 'Savollaringiz bormi?' })
  return slides
}

const BUTTON =
  'flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-lg text-white/80 transition-colors hover:bg-white/10 hover:text-white disabled:cursor-default disabled:opacity-35 disabled:hover:bg-transparent'

export default function PresentationPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { data: lesson, loading, error, reload } = useFetch(() => api.getLesson(id!), [id])
  const [index, setIndex] = useState(0)
  const [fullscreen, setFullscreen] = useState(false)

  const slides = useMemo(() => (lesson ? buildSlides(lesson) : []), [lesson])
  const total = slides.length

  const exit = useCallback(() => {
    if (document.fullscreenElement) void document.exitFullscreen()
    navigate(`/lessons/${id}`)
  }, [navigate, id])

  const go = useCallback(
    (delta: number) => setIndex((i) => Math.min(Math.max(i + delta, 0), total - 1)),
    [total],
  )

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === ' ') {
        e.preventDefault() // a focused button would be pressed too
        go(1)
      } else if (e.key === 'ArrowRight' || e.key === 'PageDown') go(1)
      else if (e.key === 'ArrowLeft' || e.key === 'PageUp') go(-1)
      else if (e.key === 'Home') setIndex(0)
      else if (e.key === 'End') setIndex(total - 1)
      else if (e.key === 'Escape') exit()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [go, exit, total])

  useEffect(() => {
    const onFs = () => setFullscreen(Boolean(document.fullscreenElement))
    document.addEventListener('fullscreenchange', onFs)
    return () => document.removeEventListener('fullscreenchange', onFs)
  }, [])

  const toggleFullscreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen()
    else void document.documentElement.requestFullscreen()
  }

  if (loading)
    return (
      <div className="bg-paper flex min-h-screen items-center justify-center">
        <Spinner label="Taqdimot tayyorlanmoqda…" />
      </div>
    )
  if (error || !lesson)
    return (
      <div className="bg-paper flex min-h-screen items-center justify-center">
        <ErrorState message={error ?? 'Dars topilmadi'} onRetry={reload} />
      </div>
    )

  const slide = slides[index]

  // A click on the left quarter of the slide goes back, anywhere else forward.
  const onSlideClick = (e: MouseEvent<HTMLElement>) => {
    const box = e.currentTarget.getBoundingClientRect()
    go(e.clientX - box.left < box.width / 4 ? -1 : 1)
  }

  return (
    <div className="hero on-hero fixed inset-0 flex flex-col text-white select-none">
      <header className="flex items-center justify-between gap-4 px-4 py-2 sm:px-8 sm:py-3">
        <p className="truncate text-sm text-white/70 sm:text-base">{slide.kind === 'title' ? '' : lesson.title}</p>
        <div className="flex">
          <button
            type="button"
            onClick={toggleFullscreen}
            aria-label={fullscreen ? 'To‘liq ekrandan chiqish' : 'To‘liq ekran'}
            title={fullscreen ? 'To‘liq ekrandan chiqish' : 'To‘liq ekran'}
            className={BUTTON}
          >
            {fullscreen ? <Minimize size={20} aria-hidden /> : <Maximize size={20} aria-hidden />}
          </button>
          <button type="button" onClick={exit} aria-label="Taqdimotdan chiqish" title="Taqdimotdan chiqish" className={BUTTON}>
            <X size={22} aria-hidden />
          </button>
        </div>
      </header>

      <main onClick={onSlideClick} className="flex-1 cursor-pointer overflow-y-auto px-6 sm:px-16 lg:px-24">
        <div key={index} className="animate-slide-in flex min-h-full flex-col justify-center py-6" aria-live="polite">
          {slide.kind === 'title' ? (
            <div className="text-center">
              <p className="text-xl text-white/85 sm:text-3xl">{formatDateLong(todayISO())}</p>
              <p className="mt-10 text-xl text-white/85 sm:mt-14 sm:text-3xl">Mavzu</p>
              <h1 className="mx-auto mt-2 max-w-5xl font-display text-4xl leading-[1.12] font-extrabold text-balance text-gold sm:text-7xl">
                {slide.title}
              </h1>
              <p className="mt-10 text-lg text-white/85 sm:mt-14 sm:text-2xl">{slide.note}</p>
            </div>
          ) : (
            <div className={cn('w-full', slide.kind === 'closing' ? 'text-center' : 'mx-auto max-w-6xl')}>
              {slide.note && <p className="mb-2 text-lg text-white/75 sm:text-2xl">{slide.note}</p>}
              <h1 className="font-display text-3xl leading-tight font-extrabold text-balance text-gold sm:text-5xl">
                {slide.title}
              </h1>
              {slide.text && <p className="mt-6 text-2xl leading-snug sm:mt-10 sm:text-4xl sm:leading-snug">{slide.text}</p>}
              {slide.items && (
                <ol className="mt-6 space-y-4 sm:mt-10 sm:space-y-6">
                  {slide.items.map((item, i) => (
                    <li key={i} className="flex gap-4 text-xl leading-snug sm:gap-6 sm:text-3xl sm:leading-snug">
                      <span aria-hidden className="w-7 shrink-0 text-right font-display font-bold text-gold sm:w-10">
                        {slide.numbered ? `${i + 1}.` : '✓'}
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          )}
        </div>
      </main>

      <footer className="flex items-center gap-3 border-t border-white/15 px-3 py-2 sm:gap-4 sm:px-8">
        <button type="button" onClick={() => go(-1)} disabled={index === 0} aria-label="Oldingi slayd" className={BUTTON}>
          <ChevronLeft size={24} aria-hidden />
        </button>
        <div className="flex flex-1">
          {slides.map((s, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setIndex(i)}
              aria-label={`${i + 1}-slayd: ${s.title}`}
              aria-current={i === index ? 'step' : undefined}
              className="group flex-1 cursor-pointer px-0.5 py-3"
            >
              <span
                className={cn(
                  'block h-1.5 rounded-full transition-colors',
                  i <= index ? 'bg-gold' : 'bg-white/25 group-hover:bg-white/50',
                )}
              />
            </button>
          ))}
        </div>
        <span className="text-base text-white/80 tabular-nums">
          {index + 1}/{total}
        </span>
        <button
          type="button"
          onClick={() => go(1)}
          disabled={index === total - 1}
          aria-label="Keyingi slayd"
          className={BUTTON}
        >
          <ChevronRight size={24} aria-hidden />
        </button>
      </footer>
    </div>
  )
}
