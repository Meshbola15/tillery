// Small "live" hooks. Everything is simulated locally: the demo is anchored to
// Sunday 13 Dec 2026, 14:20 store time, and advances with real elapsed time.
import { useMemo, useSyncExternalStore } from 'react'

/** Store time when the app loads (month is zero-based). */
export const STORE_ANCHOR = new Date(2026, 11, 13, 14, 20, 0)
const startedAt = Date.now()

const secondListeners = new Set<() => void>()
let secondTimer: ReturnType<typeof setInterval> | undefined
let elapsedSec = 0
const readSec = () => Math.floor((Date.now() - startedAt) / 1000)
elapsedSec = readSec()

function subscribeSecond(l: () => void) {
  secondListeners.add(l)
  if (!secondTimer) {
    secondTimer = setInterval(() => {
      const s = readSec()
      if (s === elapsedSec) return
      elapsedSec = s
      secondListeners.forEach((fn) => fn())
    }, 500)
  }
  return () => {
    secondListeners.delete(l)
    if (!secondListeners.size && secondTimer) {
      clearInterval(secondTimer)
      secondTimer = undefined
    }
  }
}

/** Current store time: starts at 13 Dec 2026 14:20 and moves with real time. Re-renders every second. */
export function useStoreNow(): Date {
  const sec = useSyncExternalStore(subscribeSecond, () => elapsedSec, () => 0)
  return useMemo(() => new Date(STORE_ANCHOR.getTime() + sec * 1000), [sec])
}

/** "14:23" for a Date (24-hour, store time). */
export const clockLabel = (d: Date): string =>
  `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`

// Visitors on site now: a bounded random walk between 30 and 48, starting at 38.
let visitors = 38
const visListeners = new Set<() => void>()
let visTimer: ReturnType<typeof setTimeout> | undefined
function stepVisitors() {
  const r = Math.random()
  let d = r < 0.34 ? -1 : r < 0.68 ? 1 : r < 0.8 ? 2 : r < 0.92 ? -2 : 0
  // gentle pull towards the middle so it never sticks at an edge
  if (visitors >= 46 && d > 0) d = -d
  if (visitors <= 32 && d < 0) d = -d
  visitors = Math.max(30, Math.min(48, visitors + d))
  visListeners.forEach((fn) => fn())
  visTimer = setTimeout(stepVisitors, 3000 + Math.random() * 3500)
}
function subscribeVisitors(l: () => void) {
  visListeners.add(l)
  if (!visTimer) visTimer = setTimeout(stepVisitors, 3000 + Math.random() * 2500)
  return () => {
    visListeners.delete(l)
    if (!visListeners.size && visTimer) {
      clearTimeout(visTimer)
      visTimer = undefined
    }
  }
}

/** Visitors "on site now": drifts between 30 and 48 every few seconds, starting at 38. */
export function useLiveVisitors(): number {
  return useSyncExternalStore(subscribeVisitors, () => visitors, () => 38)
}

/** Minutes between the store clock "now" and a past moment given as (day of December 2026, minutes after midnight). */
export const minutesAgo = (now: Date, day: number, minutes: number): number =>
  Math.max(0, Math.round((now.getTime() - new Date(2026, 11, day, 0, minutes).getTime()) / 60000))

/** "just now", "12 min ago", "3 h ago", "2 days ago". */
export function relTime(mins: number): string {
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins} min ago`
  if (mins < 60 * 24) return `${Math.floor(mins / 60)} h ago`
  const d = Math.floor(mins / 1440)
  return `${d} day${d === 1 ? '' : 's'} ago`
}
