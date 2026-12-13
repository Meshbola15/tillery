// Notifications derived from the demo data. Read state lives in this browser only.
import { useSyncExternalStore } from 'react'
import { products } from '../data/catalog'
import { O0, P } from '../data/pages/orders'
import { orderHref, productEditHref } from './links'

export type NoticeKind = 'blocked' | 'stock' | 'return' | 'payments'

export interface Notice {
  id: string
  kind: NoticeKind
  /** Bold lead, e.g. "#23716 · Grace Lin" */
  title: string
  text: string
  href: string
  /** When it happened: day of December 2026 and minutes after midnight */
  day: number
  min: number
  /** Product SKU for a thumbnail */
  sku?: string
}

const RETURN_WHY: Record<string, string> = {
  chipped: 'arrived chipped',
  'changed mind': 'changed their mind',
  'not as pictured': 'says it was not as pictured',
  'wrong colour': 'received the wrong colour',
}

export function buildNotices(): Notice[] {
  const out: Notice[] = []
  const blocked: Record<number, string> = {
    23716: 'Payment under review: the addresses are in different states',
    23688: 'Address needs an apartment number',
    23497: 'Engraving request, which we do not offer',
  }
  for (const o of O0) {
    if (o[8] === 'late' && blocked[o[0]]) {
      out.push({ id: `blocked-${o[0]}`, kind: 'blocked', title: `#${o[0]} · ${o[1]}`, text: blocked[o[0]], href: orderHref(o[0]), day: o[9], min: o[10], sku: P[o[3][0][0]]?.[1] })
    }
  }
  const low = products
    .filter((p) => p.perDay7 > 0 && p.stock / p.perDay7 < 14)
    .sort((a, b) => a.stock / a.perDay7 - b.stock / b.perDay7)
  low.forEach((p, i) => {
    const days = Math.max(1, Math.floor(p.stock / p.perDay7))
    out.push({
      id: `stock-${p.sku}`,
      kind: 'stock',
      title: p.name,
      text: `${p.name} runs out in ${days} day${days === 1 ? '' : 's'}`,
      href: productEditHref(p.slug),
      day: 13,
      min: 8 * 60 + i * 7,
      sku: p.sku,
    })
  })
  out.push({
    id: 'payments-1012',
    kind: 'payments',
    title: 'Card payments',
    text: 'Card payments timed out from 10:12 to 10:41. The provider says it is fixed.',
    href: '/',
    day: 13,
    min: 10 * 60 + 41,
  })
  for (const o of O0) {
    if (o[8] === 'return') {
      out.push({ id: `return-${o[0]}`, kind: 'return', title: `#${o[0]} · ${o[1]}`, text: `Return open: ${RETURN_WHY[o[13]] ?? o[13]}`, href: orderHref(o[0]), day: o[9], min: o[10], sku: P[o[3][0][0]]?.[1] })
    }
  }
  return out
}

let cache: Notice[] | null = null
export const getNotices = (): Notice[] => (cache ??= buildNotices())

const KEY = 'tillery.notifications.read'
// Older returns start out as already seen; blocked orders, stock and the outage are new.
const defaultRead = () => getNotices().filter((n) => n.kind === 'return').map((n) => n.id)
let readSet: Set<string> | null = null
const listeners = new Set<() => void>()
let snapshot = ''

function load(): Set<string> {
  if (readSet) return readSet
  try {
    const raw = localStorage.getItem(KEY)
    readSet = new Set<string>(raw ? (JSON.parse(raw) as string[]) : defaultRead())
  } catch {
    readSet = new Set(defaultRead())
  }
  return readSet
}
function commit() {
  const s = load()
  try { localStorage.setItem(KEY, JSON.stringify([...s])) } catch { /* private mode */ }
  snapshot = [...s].sort().join('|')
  listeners.forEach((l) => l())
}
export const markRead = (id: string) => { if (!load().has(id)) { load().add(id); commit() } }
export const markAllRead = () => { getNotices().forEach((n) => load().add(n.id)); commit() }
const subscribe = (l: () => void) => { listeners.add(l); return () => listeners.delete(l) }

/** Set of read notification ids; re-renders on change. */
export function useReadSet(): Set<string> {
  useSyncExternalStore(subscribe, () => (snapshot ||= [...load()].sort().join('|')))
  return load()
}

/** Current read ids (not reactive; pair with onReadChange). */
export const readIds = (): Set<string> => load()
/** Subscribe to read-state changes; returns an unsubscribe function. */
export const onReadChange = (l: () => void) => subscribe(l)
