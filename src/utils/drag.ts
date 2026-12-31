/** How far the pointer goes before a press becomes a drag */
const THRESHOLD = 5
const EDGE = 72
/** Bars that cover the page on a phone (MainLayout) */
const BARS = { top: 56, bottom: 64 }

export interface DragHandlers {
  onStart: () => void
  /** Called on every frame of the drag with the pointer's place in the window */
  onFrame: (x: number, y: number) => void
  onDrop: () => void
  onCancel: () => void
}

function scrollParent(el: Element): Element {
  for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
    if (/auto|scroll/.test(getComputedStyle(p).overflowY) && p.scrollHeight > p.clientHeight) return p
  }
  return document.scrollingElement ?? document.documentElement
}

/** A copy of the element that follows the pointer. Its colours come from variables of its ancestors. */
function ghostOf(el: HTMLElement, className: string): HTMLElement {
  const box = el.getBoundingClientRect()
  const style = getComputedStyle(el)
  const ghost = el.cloneNode(true) as HTMLElement
  ghost.classList.add('drag-ghost', ...className.split(' ').filter(Boolean))
  ghost.setAttribute('aria-hidden', 'true')
  ghost.removeAttribute('id')
  for (const name of ['--tone', '--tone-2']) ghost.style.setProperty(name, style.getPropertyValue(name))
  Object.assign(ghost.style, { left: `${box.left}px`, top: `${box.top}px`, width: `${box.width}px`, height: `${box.height}px` })
  document.body.append(ghost)
  return ghost
}

/**
 * Drags `el` from a pointerdown with the mouse, a pen or a finger; the page scrolls at its edges.
 * What is grabbed needs `touch-action: none`, or a finger scrolls the page instead.
 */
export function startDrag(e: PointerEvent, el: HTMLElement, handlers: DragHandlers, ghostClass = ''): void {
  if (e.button !== 0) return
  const { pointerId, clientX: fromX, clientY: fromY } = e
  let [x, y] = [fromX, fromY]
  let ghost: HTMLElement | null = null
  let frame = 0
  let scroller: Element | null = null

  const step = () => {
    if (!ghost) return
    ghost.style.transform = `translate3d(${x - fromX}px, ${y - fromY}px, 0) rotate(1.2deg)`
    if (scroller) {
      const page = scroller === document.scrollingElement
      const bars = innerWidth < 1024 ? BARS : { top: 0, bottom: 0 }
      const box = page ? { top: bars.top, bottom: innerHeight - bars.bottom } : scroller.getBoundingClientRect()
      // Only towards the edge it is carried to: something taken near the top and pulled down must not scroll up.
      const past = y < fromY && y < box.top + EDGE ? y - box.top - EDGE : y > fromY && y > box.bottom - EDGE ? y - box.bottom + EDGE : 0
      // Over a tab that takes the item the page stands still, or the tab would run away.
      const overTab = document.elementFromPoint(x, y)?.closest('[data-sort-drop]')
      if (past && !overTab) scroller.scrollBy(0, Math.max(-18, Math.min(18, past / 4)))
    }
    handlers.onFrame(x, y)
    frame = requestAnimationFrame(step)
  }

  const move = (ev: PointerEvent) => {
    if (ev.pointerId !== pointerId) return
    ;[x, y] = [ev.clientX, ev.clientY]
    if (!ghost && Math.hypot(x - fromX, y - fromY) >= THRESHOLD) {
      scroller = scrollParent(el)
      ghost = ghostOf(el, ghostClass)
      document.documentElement.classList.add('dragging')
      handlers.onStart()
      frame = requestAnimationFrame(step)
    }
  }

  const stop = (dropped: boolean) => {
    window.removeEventListener('pointermove', move)
    window.removeEventListener('pointerup', up)
    window.removeEventListener('pointercancel', cancel)
    window.removeEventListener('keydown', key, true)
    cancelAnimationFrame(frame)
    if (!ghost) return
    ghost.remove()
    ghost = null
    document.documentElement.classList.remove('dragging')
    // The browser still sends a click to what was grabbed.
    const swallow = (ev: Event) => {
      ev.stopPropagation()
      ev.preventDefault()
    }
    window.addEventListener('click', swallow, { capture: true, once: true })
    setTimeout(() => window.removeEventListener('click', swallow, true))
    if (dropped) handlers.onDrop()
    else handlers.onCancel()
  }
  const up = (ev: PointerEvent) => {
    if (ev.pointerId === pointerId) stop(true)
  }
  const cancel = (ev: PointerEvent) => {
    if (ev.pointerId === pointerId) stop(false)
  }
  // Escape puts the thing back, and must not close the dialog it is in.
  const key = (ev: KeyboardEvent) => {
    if (ev.key !== 'Escape' || !ghost) return
    ev.preventDefault()
    ev.stopImmediatePropagation()
    stop(false)
  }

  window.addEventListener('pointermove', move)
  window.addEventListener('pointerup', up)
  window.addEventListener('pointercancel', cancel)
  window.addEventListener('keydown', key, true)
}
