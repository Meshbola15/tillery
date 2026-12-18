// Pointer-driven motion. Values that change every frame are written straight to
// the DOM, so moving the cursor never re-renders React.
import { useEffect, useLayoutEffect, useRef, type PointerEvent, type RefObject } from 'react'
import { reducedMotion } from './motion'

export const finePointer = () => window.matchMedia('(hover: hover) and (pointer: fine)').matches

/** Which of `n` equal columns is under the pointer. */
export function columnAt(e: PointerEvent<HTMLElement>, n: number): number {
  const r = e.currentTarget.getBoundingClientRect()
  return Math.max(0, Math.min(n - 1, Math.floor(((e.clientX - r.left) / r.width) * n)))
}

/**
 * Sets `--p` (0 to 1, how close the cursor is) on every matching element and
 * eases it, so the swell trails the cursor and settles when it leaves.
 */
export function useProximity(ref: RefObject<HTMLElement | null>, selector: string, radius: number, axis: 'x' | 'xy' = 'xy') {
  useEffect(() => {
    const root = ref.current
    if (!root || reducedMotion() || !finePointer()) return
    let items: { el: HTMLElement; x: number; y: number; p: number }[] = []
    let raf = 0, last = 0, px = 0, py = 0, inside = false

    const measure = () => {
      const b = root.getBoundingClientRect()
      items = Array.from(root.querySelectorAll<HTMLElement>(selector)).map((el) => {
        const r = el.getBoundingClientRect()
        return { el, x: r.left + r.width / 2 - b.left, y: r.top + r.height / 2 - b.top, p: parseFloat(el.style.getPropertyValue('--p')) || 0 }
      })
    }
    const frame = (now: number) => {
      const k = 1 - Math.exp(-Math.min(64, now - last) / 60)
      last = now
      let moving = false
      for (const it of items) {
        let to = 0
        if (inside) {
          const d = axis === 'x' ? Math.abs(it.x - px) : Math.hypot(it.x - px, it.y - py)
          if (d < radius) to = (Math.cos((Math.PI * d) / radius) + 1) / 2
        }
        if (it.p === to) continue
        it.p = Math.abs(to - it.p) < 0.004 ? to : it.p + (to - it.p) * k
        if (it.p !== to) moving = true
        if (it.p === 0) it.el.style.removeProperty('--p')
        else it.el.style.setProperty('--p', it.p.toFixed(3))
      }
      raf = moving ? requestAnimationFrame(frame) : 0
    }
    const wake = () => {
      if (raf) return
      last = performance.now()
      raf = requestAnimationFrame(frame)
    }
    const move = (e: globalThis.PointerEvent) => {
      if (e.pointerType === 'touch') return
      if (!inside) measure()
      inside = true
      const b = root.getBoundingClientRect()
      px = e.clientX - b.left
      py = e.clientY - b.top
      wake()
    }
    const leave = () => {
      inside = false
      wake()
    }
    root.addEventListener('pointermove', move)
    root.addEventListener('pointerleave', leave)
    return () => {
      cancelAnimationFrame(raf)
      root.removeEventListener('pointermove', move)
      root.removeEventListener('pointerleave', leave)
      items.forEach((it) => it.el.style.removeProperty('--p'))
    }
  }, [ref, selector, radius, axis])
}

const EASE = 'cubic-bezier(0.23, 1, 0.32, 1)'

/**
 * Rows or tiles (anything with `data-id`) glide to their new place when the
 * list changes, and new ones rise in. `rowsKey` must change whenever the
 * visible items do. Pass quiet=true to skip it, for example while someone is
 * typing a search.
 */
export function useFlipRows(ref: RefObject<HTMLElement | null>, rowsKey: string, quiet = false) {
  const before = useRef<Map<string, { x: number; y: number }> | null>(null)
  useLayoutEffect(() => {
    const body = ref.current
    if (!body) {
      before.current = null
      return
    }
    const rows = Array.from(body.querySelectorAll<HTMLElement>('[data-id]'))
    const prev = before.current
    before.current = new Map(rows.map((r) => [r.dataset.id ?? '', { x: r.offsetLeft, y: r.offsetTop }]))
    if (!prev || quiet || reducedMotion()) return
    let entering = 0
    for (const r of rows) {
      const was = prev.get(r.dataset.id ?? '')
      if (was === undefined) {
        r.animate([{ opacity: 0, translate: '0 12px' }, { opacity: 1, translate: '0 0' }], { duration: 380, delay: entering++ * 32, easing: EASE, fill: 'backwards' })
      } else if (was.x !== r.offsetLeft || was.y !== r.offsetTop) {
        r.animate([{ translate: `${was.x - r.offsetLeft}px ${was.y - r.offsetTop}px` }, { translate: '0 0' }], { duration: 480, easing: EASE })
      }
    }
  }, [ref, rowsKey, quiet])
}
