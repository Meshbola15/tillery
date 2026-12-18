import { useEffect, useRef, useState } from 'react'
import { finePointer } from '../lib/interact'
import { reducedMotion } from '../lib/motion'

const SIZE = 208
const GAP = 26

/**
 * A large product photo that trails the cursor while it rests on any element
 * with `data-peek="<image url>"`. Mouse only, decorative. Styles: motion.css.
 */
export function ProductPeek() {
  const box = useRef<HTMLDivElement>(null)
  const [shots, setShots] = useState<string[]>([])
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!finePointer()) return
    const still = reducedMotion()
    let raf = 0, last = 0, timer = 0, shown = false
    let src = '', x = 0, y = 0, tx = 0, ty = 0

    const frame = (now: number) => {
      const k = still ? 1 : 1 - Math.exp(-Math.min(64, now - last) / 85)
      last = now
      const dx = tx - x
      x += dx * k
      y += (ty - y) * k
      if (box.current) {
        box.current.style.translate = `${x.toFixed(1)}px ${y.toFixed(1)}px`
        box.current.style.rotate = still ? '0deg' : `${Math.max(-7, Math.min(7, dx * 0.07)).toFixed(2)}deg`
      }
      raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.2 ? requestAnimationFrame(frame) : 0
    }
    const hide = () => {
      clearTimeout(timer)
      src = ''
      if (shown) setOpen(false)
      shown = false
    }
    const show = (s: string) => {
      setShots((p) => (p[p.length - 1] === s ? p : [...p.filter((v) => v !== s).slice(-1), s]))
      setOpen(true)
      shown = true
    }
    const move = (e: PointerEvent) => {
      const hit = e.pointerType === 'mouse' && e.target instanceof Element ? e.target.closest<HTMLElement>('[data-peek]') : null
      const next = hit?.dataset.peek
      if (!next) {
        if (src) hide()
        return
      }
      tx = e.clientX + GAP + SIZE > window.innerWidth ? e.clientX - GAP - SIZE : e.clientX + GAP
      ty = Math.max(12, Math.min(window.innerHeight - SIZE - 12, e.clientY - SIZE / 2))
      if (!shown) {
        x = tx
        y = ty
      }
      if (next !== src) {
        src = next
        clearTimeout(timer)
        // A short dwell, so crossing the table doesn't flash photos.
        if (shown) show(next)
        else timer = window.setTimeout(() => show(next), 130)
      }
      if (!raf) {
        last = performance.now()
        raf = requestAnimationFrame(frame)
      }
    }
    document.addEventListener('pointermove', move)
    document.documentElement.addEventListener('pointerleave', hide)
    window.addEventListener('scroll', hide, { passive: true })
    return () => {
      clearTimeout(timer)
      cancelAnimationFrame(raf)
      document.removeEventListener('pointermove', move)
      document.documentElement.removeEventListener('pointerleave', hide)
      window.removeEventListener('scroll', hide)
    }
  }, [])

  return (
    <div ref={box} className={open ? 'peek open' : 'peek'} aria-hidden="true">
      <div className="peek-in">{shots.map((s) => <img key={s} src={s} alt="" />)}</div>
    </div>
  )
}
