import { useEffect, useSyncExternalStore } from 'react'
import * as api from '../services/api'
import { onRefresh } from '../services/connection'
import type { JournalBoard, SessionUser } from '../types'
import { teachingNow } from '../utils/timetable'
import { knownSchedule } from './useSchedule'

// Journal boards are kept per class, quarter and school year for the whole session: switching back to a class
// shows it at once while a fresh copy loads in the background.

interface CacheEntry {
  data: JournalBoard | null
  error: string | null
  fetching: boolean
}

const boards = new Map<string, CacheEntry>()
const listeners = new Set<() => void>()
let version = 0

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

function write(key: string, patch: Partial<CacheEntry>) {
  boards.set(key, { data: null, error: null, fetching: false, ...boards.get(key), ...patch })
  version++
  listeners.forEach((fn) => fn())
}

export function boardKey(classId: string, quarter: number, schoolYear: number): string {
  return `${classId}:${schoolYear}:${quarter}`
}

export function loadBoard(classId: string, quarter: number, schoolYear: number): void {
  const key = boardKey(classId, quarter, schoolYear)
  if (boards.get(key)?.fetching) return
  write(key, { fetching: true, error: null })
  api
    .getJournalBoard(classId, quarter, schoolYear)
    .then((data) => write(key, { data, fetching: false }))
    .catch((e: unknown) => write(key, { fetching: false, error: e instanceof Error ? e.message : 'Jurnalni yuklab bo‘lmadi' }))
}

/** Loads a board only if it has never been loaded (used to prefetch the other classes). */
export function prefetchBoard(classId: string, quarter: number, schoolYear: number): void {
  if (!boards.has(boardKey(classId, quarter, schoolYear))) loadBoard(classId, quarter, schoolYear)
}

/** Applies a local change to a cached board; `key` pins it to the board the change was made on. */
export function updateBoard(key: string, fn: (board: JournalBoard) => JournalBoard): void {
  const data = boards.get(key)?.data
  if (!data) return
  const changed = fn(data)
  write(key, { data: changed })
  api.keepJournalBoard(changed)
}

/** Forgets every board, e.g. after a student moved between classes. */
export function invalidateBoards(): void {
  boards.clear()
  version++
  listeners.forEach((fn) => fn())
}

export function useJournalBoard(classId: string | undefined, quarter: number, schoolYear: number) {
  useSyncExternalStore(subscribe, () => version)
  const key = classId ? boardKey(classId, quarter, schoolYear) : ''

  useEffect(() => {
    if (!classId) return
    loadBoard(classId, quarter, schoolYear)
    return onRefresh(() => loadBoard(classId, quarter, schoolYear))
  }, [classId, quarter, schoolYear])

  const entry = key ? boards.get(key) : undefined
  return {
    key,
    data: entry?.data ?? null,
    error: entry?.data ? null : entry?.error ?? null,
    loading: Boolean(key) && !entry?.data && !entry?.error,
    refreshing: Boolean(entry?.data && entry.fetching),
    reload: () => {
      if (classId) loadBoard(classId, quarter, schoolYear)
    },
  }
}

const CLASS_KEY = 'mit:journal_active_class'
const PICKED_KEY = 'mit:journal_class_at'

/** The class the journal opens on; the home page sets it when a class is picked there. */
export function rememberJournalClass(id: string) {
  try {
    localStorage.setItem(CLASS_KEY, id)
    localStorage.setItem(PICKED_KEY, String(Date.now()))
  } catch {
    // private mode: the journal opens on the first class
  }
}

/** The class picked last, unless a lesson of the timetable has begun in another class since. */
export function journalClassToOpen(user: SessionUser | null): string {
  const lesson = teachingNow(knownSchedule(), user)
  if (lesson && lesson.startedAt > Number(localStorage.getItem(PICKED_KEY) ?? 0)) return lesson.slot.classId
  return localStorage.getItem(CLASS_KEY) || ''
}
