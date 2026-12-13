// Theme and accent preference, kept in localStorage and applied to <html> as
// data-theme / data-accent. index.html applies the saved choice before the
// first paint so the page never flashes the wrong theme.
import { useSyncExternalStore } from 'react'

export type ThemeMode = 'light' | 'dark' | 'system'
export type Accent = 'lemon' | 'mint' | 'sky' | 'coral'
export interface ThemePrefs { mode: ThemeMode; accent: Accent }

export const ACCENTS: { id: Accent; label: string; swatch: string }[] = [
  { id: 'lemon', label: 'Lemon', swatch: '#FAEC5C' },
  { id: 'mint', label: 'Mint', swatch: '#9BE8C4' },
  { id: 'sky', label: 'Sky', swatch: '#A9D4FF' },
  { id: 'coral', label: 'Coral', swatch: '#FFB59E' },
]

const KEY = 'tillery.theme'
const DEFAULTS: ThemePrefs = { mode: 'light', accent: 'lemon' }
const media = typeof window !== 'undefined' ? window.matchMedia('(prefers-color-scheme: dark)') : null
const listeners = new Set<() => void>()

function read(): ThemePrefs {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || 'null')
    if (v && typeof v === 'object') return { ...DEFAULTS, ...v }
  } catch { /* ignore bad JSON */ }
  return DEFAULTS
}

let prefs = read()

/** The mode actually shown: 'system' resolved against the OS setting. */
export const resolvedMode = (p: ThemePrefs = prefs): 'light' | 'dark' =>
  p.mode === 'system' ? (media?.matches ? 'dark' : 'light') : p.mode

function apply() {
  const root = document.documentElement
  const mode = resolvedMode()
  root.dataset.theme = mode
  root.dataset.accent = prefs.accent
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', mode === 'dark' ? '#0E0E0F' : '#F2F2F2')
}

media?.addEventListener('change', () => {
  if (prefs.mode === 'system') {
    apply()
    listeners.forEach((l) => l())
  }
})

export function setThemePrefs(next: Partial<ThemePrefs>) {
  prefs = { ...prefs, ...next }
  localStorage.setItem(KEY, JSON.stringify(prefs))
  apply()
  listeners.forEach((l) => l())
}

const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => listeners.delete(l)
}

/** Current theme preferences; re-renders when they change. */
export const useThemePrefs = (): ThemePrefs => useSyncExternalStore(subscribe, () => prefs)
