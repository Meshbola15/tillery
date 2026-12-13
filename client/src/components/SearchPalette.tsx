import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router'
import { products } from '../data/catalog'
import { O0, P } from '../data/pages/orders'
import type { Customer } from '../data/types'
import { initials, money, money2, tint } from '../lib/format'
import { customerHref, orderHref, productEditHref } from '../lib/links'
import { ProductThumb } from './ProductThumb'

const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

const PAGES: { label: string; to: string; hint: string; words: string }[] = [
  { label: 'Overview', to: '/', hint: 'Today at a glance', words: 'home dashboard today' },
  { label: 'Orders', to: '/orders', hint: 'Fulfil and track', words: 'fulfilment shipping' },
  { label: 'Order analytics', to: '/orders/analytics', hint: 'Trends and channels', words: 'orders insights' },
  { label: 'Products', to: '/products', hint: 'Catalogue and stock', words: 'inventory catalog' },
  { label: 'Customers', to: '/customers', hint: 'Who buys from you', words: 'people segments' },
  { label: 'Marketing', to: '/marketing', hint: 'Campaigns and codes', words: 'email discounts campaigns' },
  { label: 'Reports', to: '/reports', hint: 'Sales and tax', words: 'export finance' },
  { label: 'Settings', to: '/settings', hint: 'Store, team, theme', words: 'preferences account theme' },
]
const STATUS: Record<string, string> = { open: 'Open', late: 'Blocked', unpaid: 'Unpaid', shipped: 'Shipped', return: 'Return', refunded: 'Refunded' }
const SUGGEST = ['Wool throw', 'Seattle', '#23716', 'candle', 'Settings']
const RECENT_KEY = 'tillery.search.recent'

interface Item { key: string; group: string; href: string; node: ReactNode }

function match(hay: string, terms: string[]): number {
  let score = 0
  for (const t of terms) {
    const i = hay.indexOf(t)
    if (i < 0) return -1
    score += i === 0 ? 3 : hay[i - 1] === ' ' ? 2 : 1
  }
  return score
}
function top<T>(rows: T[], terms: string[], hay: (r: T) => string, n: number): T[] {
  return rows
    .map((r) => ({ r, s: match(hay(r), terms) }))
    .filter((x) => x.s >= 0)
    .sort((a, b) => b.s - a.s)
    .slice(0, n)
    .map((x) => x.r)
}
const loadRecent = (): string[] => {
  try { return JSON.parse(localStorage.getItem(RECENT_KEY) ?? '[]') as string[] } catch { return [] }
}

/** Command palette: products, customers, orders and pages. Opened from the header, Ctrl/Cmd+K or "/". */
export default function SearchPalette({ onClose }: { onClose: () => void }) {
  const navigate = useNavigate()
  const [q, setQ] = useState('')
  const [active, setActive] = useState(0)
  const [customers, setCustomers] = useState<Customer[]>([])
  const [recent, setRecent] = useState(loadRecent)
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let live = true
    import('../data/people').then((m) => { if (live) setCustomers(m.customers.filter((c) => c.listIndex !== undefined)) })
    return () => { live = false }
  }, [])
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null
    inputRef.current?.focus()
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = prevOverflow; prev?.focus?.() }
  }, [])

  const orderRows = useMemo(() => O0.map((o) => ({ o, hay: norm(`${o[0]} ${o[1]} ${o[2]} ${P[o[3][0][0]]?.[0] ?? ''} ${P[o[3][0][0]]?.[1] ?? ''}`) })), [])
  const prodRows = useMemo(() => products.map((p) => ({ p, hay: norm(`${p.name} ${p.sku} ${p.category} ${p.collections.join(' ')}`) })), [])
  const custRows = useMemo(() => customers.map((c) => ({ c, hay: norm(`${c.name} ${c.city} ${c.state} ${c.email}`) })), [customers])

  const saveRecent = () => {
    const t = q.trim()
    if (!t) return
    const next = [t, ...recent.filter((r) => r.toLowerCase() !== t.toLowerCase())].slice(0, 5)
    setRecent(next)
    try { localStorage.setItem(RECENT_KEY, JSON.stringify(next)) } catch { /* ignore */ }
  }

  const terms = norm(q.replace(/^#/, '')).split(/\s+/).filter(Boolean)
  const items: Item[] = useMemo(() => {
    const out: Item[] = []
    if (!terms.length) {
      PAGES.forEach((pg) => out.push({ key: 'pg' + pg.to, group: 'Pages', href: pg.to, node: pageNode(pg.label, pg.hint) }))
      return out
    }
    top(prodRows, terms, (r) => r.hay, 5).forEach(({ p }) =>
      out.push({
        key: 'p' + p.sku, group: 'Products', href: productEditHref(p.slug),
        node: (
          <>
            <ProductThumb sku={p.sku} size={36} radius={11} />
            <span className="sp-main"><b>{p.name}</b><span>{p.sku} · {p.category} · {money(p.price)}</span></span>
            <span className={`sp-side${p.stock < 25 ? ' warn' : ''}`}>{p.stock === 0 ? 'Out of stock' : `${p.stock} in stock`}</span>
          </>
        ),
      }),
    )
    top(custRows, terms, (r) => r.hay, 5).forEach(({ c }) => {
      const [bg, fg] = tint(c.name)
      out.push({
        key: 'c' + c.id, group: 'Customers', href: customerHref(c.listIndex as number),
        node: (
          <>
            <span className="sp-av" style={{ background: bg, color: fg }}>{initials(c.name)}</span>
            <span className="sp-main"><b>{c.name}</b><span>{c.city}, {c.state}</span></span>
            <span className="sp-side">{c.orders} order{c.orders === 1 ? '' : 's'} · {money(c.totalSpent)}</span>
          </>
        ),
      })
    })
    top(orderRows, terms, (r) => r.hay, 5).forEach(({ o }) =>
      out.push({
        key: 'o' + o[0], group: 'Orders', href: orderHref(o[0]),
        node: (
          <>
            <span className="sp-ico" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4" /></svg></span>
            <span className="sp-main"><b>#{o[0]} · {o[1]}</b><span>{P[o[3][0][0]]?.[0]}{o[3].length > 1 ? ` + ${o[3].length - 1} more` : ''}</span></span>
            <span className="sp-side">{money2(o[5] - o[6] + o[7])} · <i className={`sp-st st-${o[8]}`}>{STATUS[o[8]] ?? o[8]}</i></span>
          </>
        ),
      }),
    )
    top(PAGES, terms, (pg) => norm(pg.label + ' ' + pg.words), 4).forEach((pg) => out.push({ key: 'pg' + pg.to, group: 'Pages', href: pg.to, node: pageNode(pg.label, pg.hint) }))
    return out
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, prodRows, custRows, orderRows])

  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>('[data-active="true"]')?.scrollIntoView({ block: 'nearest' })
  }, [active, items])

  const go = (href: string) => { saveRecent(); onClose(); navigate(href) }
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(a + 1, items.length - 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)) }
    else if (e.key === 'Enter' && items[active]) { e.preventDefault(); go(items[active].href) }
    else if (e.key === 'Escape') { e.preventDefault(); onClose() }
    else if (e.key === 'Tab') { e.preventDefault() }
  }

  let lastGroup = ''
  return (
    <div className="sp-ov" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div className="sp" role="dialog" aria-modal="true" aria-label="Search the store" onKeyDown={onKey}>
        <div className="sp-in">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5" /><path d="M16 16l4 4" /></svg>
          <input
            ref={inputRef} value={q} onChange={(e) => { setQ(e.target.value); setActive(0) }} placeholder="Search products, customers, orders, pages"
            aria-label="Search" role="combobox" aria-expanded="true" aria-controls="sp-list" autoComplete="off" spellCheck={false}
          />
          <kbd onClick={onClose}>Esc</kbd>
        </div>
        <div className="sp-list" id="sp-list" role="listbox" ref={listRef}>
          {!terms.length && (
            <div className="sp-empty">
              {recent.length > 0 && (
                <div className="sp-chips">
                  <span className="sp-lab">Recent</span>
                  {recent.map((r) => <button key={r} onClick={() => { setQ(r); setActive(0); inputRef.current?.focus() }}>{r}</button>)}
                  <button className="sp-clear" onClick={() => { setRecent([]); try { localStorage.removeItem(RECENT_KEY) } catch { /* ignore */ } }}>Clear</button>
                </div>
              )}
              <div className="sp-chips">
                <span className="sp-lab">Try</span>
                {SUGGEST.map((r) => <button key={r} onClick={() => { setQ(r); setActive(0); inputRef.current?.focus() }}>{r}</button>)}
              </div>
            </div>
          )}
          {items.map((it, i) => {
            const head = it.group !== lastGroup ? it.group : null
            lastGroup = it.group
            return (
              <div key={it.key}>
                {head && <div className="sp-group">{!terms.length && head === 'Pages' ? 'Go to' : head}</div>}
                <Link
                  to={it.href} role="option" aria-selected={i === active} data-active={i === active}
                  className={`sp-row${i === active ? ' on' : ''}`}
                  onMouseMove={() => i !== active && setActive(i)}
                  onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); go(it.href) }}
                >
                  {it.node}
                </Link>
              </div>
            )
          })}
          {terms.length > 0 && items.length === 0 && (
            <div className="sp-none">{customers.length ? <>Nothing matches “{q.trim()}”. Try a product name, SKU, city or order number.</> : 'Searching…'}</div>
          )}
        </div>
        <div className="sp-foot">
          <span><kbd>↑</kbd><kbd>↓</kbd> move</span><span><kbd>↵</kbd> open</span><span><kbd>Esc</kbd> close</span>
        </div>
      </div>
    </div>
  )
}

function pageNode(label: string, hint: string) {
  return (
    <>
      <span className="sp-ico" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg></span>
      <span className="sp-main"><b>{label}</b><span>{hint}</span></span>
    </>
  )
}
