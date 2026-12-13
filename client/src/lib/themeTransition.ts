// Theme switching with a short whole-page crossfade (View Transitions API),
// falling back to an instant switch when unsupported or under reduced motion.
import { setThemePrefs } from './theme'
import type { ThemePrefs } from './theme'

type VTDocument = Document & { startViewTransition?: (cb: () => void) => unknown }

export function setThemePrefsAnimated(next: Partial<ThemePrefs>) {
  const doc = document as VTDocument
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (reduced || typeof doc.startViewTransition !== 'function') {
    setThemePrefs(next)
    return
  }
  // setThemePrefs updates <html data-theme/data-accent> synchronously, which is
  // all the colours depend on, so the callback can run it directly.
  doc.startViewTransition(() => setThemePrefs(next))
}
