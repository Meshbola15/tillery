// Theme switching with the View Transitions API. Changing light/dark with the
// pointer wipes the new theme outwards from where you pressed; accent changes
// and keyboard use get a short crossfade. Instant when unsupported or under
// reduced motion.
import { setThemePrefs } from './theme'
import type { ThemePrefs } from './theme'

type Transition = { ready: Promise<void>; finished: Promise<void> }
type VTDocument = Document & { startViewTransition?: (cb: () => void) => Transition }

let press: { x: number; y: number; t: number } | null = null
window.addEventListener('pointerdown', (e) => { press = { x: e.clientX, y: e.clientY, t: performance.now() } }, { capture: true, passive: true })
window.addEventListener('keydown', () => { press = null }, { capture: true, passive: true })

let run = 0

export function setThemePrefsAnimated(next: Partial<ThemePrefs>) {
  const doc = document as VTDocument
  const root = document.documentElement
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (reduced || typeof doc.startViewTransition !== 'function') {
    setThemePrefs(next)
    return
  }
  const from = next.mode && press && performance.now() - press.t < 1500 ? press : null
  const id = ++run
  root.classList.toggle('vt-wipe', !!from)
  // setThemePrefs updates <html data-theme/data-accent> synchronously, which is
  // all the colours depend on, so the callback can run it directly.
  const vt = doc.startViewTransition(() => setThemePrefs(next))
  if (from) {
    const { x, y } = from
    const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))
    vt.ready.then(
      () => root.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
        { duration: 720, easing: 'cubic-bezier(0.65, 0, 0.35, 1)', pseudoElement: '::view-transition-new(root)' },
      ),
      () => {}, // skipped by a newer switch
    )
  }
  const done = () => { if (id === run) root.classList.remove('vt-wipe') }
  vt.finished.then(done, done)
}
