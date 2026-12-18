// Pretend sign-in for the demo: no server, just a flag. "Keep me signed in"
// stores it for 30 days; otherwise it lasts until the tab closes.
import { useSyncExternalStore } from 'react'

const KEY = 'tillery.session'
const DAYS_30 = 30 * 24 * 60 * 60 * 1000
const listeners = new Set<() => void>()

function read(): boolean {
  try {
    return Number(localStorage.getItem(KEY)) > Date.now() || sessionStorage.getItem(KEY) === '1'
  } catch {
    return false
  }
}

let signedIn = read()
let leftAt = -Infinity

const set = (v: boolean) => {
  signedIn = v
  listeners.forEach((l) => l())
}

export function signIn(keep: boolean) {
  try {
    if (keep) localStorage.setItem(KEY, String(Date.now() + DAYS_30))
    else sessionStorage.setItem(KEY, '1')
  } catch { /* storage blocked: signed in until reload */ }
  leftAt = -Infinity
  set(true)
}

export function signOut() {
  try {
    localStorage.removeItem(KEY)
    sessionStorage.removeItem(KEY)
  } catch { /* nothing stored */ }
  leftAt = performance.now()
  set(false)
}

/** True just after signing out, as opposed to arriving without a session. */
export const justSignedOut = () => performance.now() - leftAt < 4000

// Signing in or out in one tab applies to the others.
window.addEventListener('storage', (e) => { if (e.key === KEY) set(read()) })

const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => { listeners.delete(l) }
}
export const useSignedIn = () => useSyncExternalStore(subscribe, () => signedIn)
