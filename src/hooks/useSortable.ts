import { useCallback, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from 'react'
import { startDrag } from '../utils/drag'

/** Lists by name, each with its items' ids in order */
export type SortGroups = Record<string, string[]>

interface Options {
  groups: SortGroups
  /** Called once with the new order; update the page's data here, saving can follow. */
  onSort: (groups: SortGroups, id: string, group: string) => void
  /** Items flow in rows, as tiles do */
  grid?: boolean
  ghostClass?: string
}

const SLIDE_MS = 170

function place(groups: SortGroups, id: string, group: string, index: number): SortGroups {
  const next = Object.fromEntries(Object.entries(groups).map(([g, ids]) => [g, ids.filter((i) => i !== id)]))
  next[group].splice(index, 0, id)
  return next
}

const groupOf = (groups: SortGroups, id: string) => Object.keys(groups).find((g) => groups[g].includes(id))!

const same = (a: SortGroups, b: SortGroups) => Object.keys(a).every((g) => a[g].join() === b[g]?.join())

/**
 * Lists put in order by dragging a handle, or by the arrow keys on it; with several groups an item also moves
 * between them. Render `order`, spread `listProps`, `itemProps` and `handleProps` on the elements. A list that is
 * not on screen can have a tab with `dropProps`: an item dropped on it goes to the end of that list.
 */
export function useSortable({ groups, onSort, grid = false, ghostClass }: Options) {
  const root = useRef<HTMLElement | null>(null)
  const [drag, setDrag] = useState<{ id: string; order: SortGroups } | null>(null)
  const refocus = useRef<string | null>(null)
  const places = useRef(new Map<string, DOMRect>())
  const order = drag?.order ?? groups

  const elements = () => [...(root.current?.querySelectorAll<HTMLElement>('[data-sort-id]') ?? [])]

  // Neighbours slide to their new places instead of jumping.
  useLayoutEffect(() => {
    const before = places.current
    places.current = new Map()
    if (before.size && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      for (const el of elements()) {
        const old = before.get(el.dataset.sortId!)
        const now = el.getBoundingClientRect()
        if (old && (old.left !== now.left || old.top !== now.top)) {
          el.animate([{ transform: `translate(${old.left - now.left}px, ${old.top - now.top}px)` }, { transform: 'none' }], {
            duration: SLIDE_MS,
            easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
          })
        }
      }
    }
    if (refocus.current) {
      root.current?.querySelector<HTMLElement>(`[data-sort-handle="${refocus.current}"]`)?.focus()
      refocus.current = null
    }
  }, [order])

  const keepPlaces = () => {
    places.current = new Map(elements().map((el) => [el.dataset.sortId!, el.getBoundingClientRect()]))
  }

  const listRef = useCallback((el: HTMLElement | null) => {
    root.current = el
  }, [])

  const grab = (e: ReactPointerEvent, id: string) => {
    const item = (e.currentTarget as HTMLElement).closest<HTMLElement>('[data-sort-id]')
    if (!item) return
    let current = groups
    let movedAt = 0

    const home = groupOf(groups, id)
    const target = (x: number, y: number): [string, number] | null => {
      const tab = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-sort-drop]')?.dataset.sortDrop
      if (tab !== undefined && tab !== home && current[tab]) return [tab, current[tab].filter((i) => i !== id).length]
      const list = [...(root.current?.querySelectorAll<HTMLElement>('[data-sort-group]') ?? [])]
        .filter((el) => el.offsetParent !== null)
        .find((el) => {
          const box = el.getBoundingClientRect()
          return x >= box.left && x <= box.right
        })
      const group = list?.dataset.sortGroup
      const items = [...(list?.querySelectorAll<HTMLElement>('[data-sort-id]') ?? [])]
      // Carried off a tab without being dropped on it: back to where it was.
      const lost = !root.current?.querySelector(`[data-sort-id="${CSS.escape(id)}"]`)
      const back: [string, number] | null = lost ? [home, groups[home].indexOf(id)] : null
      if (!list || group === undefined || !current[group]) return back
      if (grid) {
        const over = items.find((el) => {
          const box = el.getBoundingClientRect()
          return x >= box.left && x <= box.right && y >= box.top && y <= box.bottom
        })
        return over ? [group, current[group].indexOf(over.dataset.sortId!)] : back
      }
      // A neighbour gives way once the pointer is a quarter into it. A tall one waits until the dragged item,
      // in its new place, reaches the pointer: otherwise the two would keep swapping.
      const own = items.findIndex((el) => el.dataset.sortId === id)
      const ownHeight = own < 0 ? 0 : items[own].offsetHeight
      const above = items.filter((el, i) => {
        if (i === own) return false
        const { top, bottom, height } = el.getBoundingClientRect()
        if (own < 0) return top + height / 2 < y
        const into = Math.max(height / 4, height * 0.75 - ownHeight)
        return i < own ? y > bottom - into : y > top + into
      })
      return [group, above.length]
    }

    startDrag(
      e.nativeEvent,
      item,
      {
        onStart: () => setDrag({ id, order: groups }),
        onFrame: (x, y) => {
          // While the neighbours are sliding their places say nothing.
          if (performance.now() - movedAt < SLIDE_MS) return
          const to = target(x, y)
          if (!to) return
          const next = place(current, id, ...to)
          if (same(next, current)) return
          keepPlaces()
          current = next
          movedAt = performance.now()
          setDrag({ id, order: next })
        },
        onDrop: () => {
          setDrag(null)
          if (!same(current, groups)) onSort(current, id, groupOf(current, id))
        },
        onCancel: () => setDrag(null),
      },
      ghostClass,
    )
  }

  const onKeyDown = (e: KeyboardEvent, id: string) => {
    const names = Object.keys(groups)
    const group = groupOf(groups, id)
    const index = groups[group].indexOf(id)
    const step = { ArrowUp: -1, ArrowDown: 1, ArrowLeft: -1, ArrowRight: 1 }[e.key]
    if (!step) return
    e.preventDefault()
    let to: [string, number]
    if (names.length > 1 && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
      const other = names[names.indexOf(group) + step]
      if (other === undefined) return
      to = [other, Math.min(index, groups[other].length)]
    } else {
      if (index + step < 0 || index + step >= groups[group].length) return
      to = [group, index + step]
    }
    keepPlaces()
    refocus.current = id
    onSort(place(groups, id, ...to), id, to[0])
  }

  return {
    order,
    draggingId: drag?.id ?? null,
    /** On the element that holds all the lists */
    listRef,
    listProps: (group: string) => ({ 'data-sort-group': group }),
    dropProps: (group: string) => ({ 'data-sort-drop': group }),
    itemProps: (id: string) => ({ 'data-sort-id': id, 'data-dragged': drag?.id === id || undefined }),
    handleProps: (id: string) => ({
      'data-sort-handle': id,
      onPointerDown: (e: ReactPointerEvent) => grab(e, id),
      onKeyDown: (e: KeyboardEvent) => onKeyDown(e, id),
    }),
  }
}
