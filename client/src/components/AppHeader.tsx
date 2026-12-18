import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router'
import { useToast } from './useToast'
import { cover } from '../lib/intro'
import { signOut } from '../lib/session'
import { clockLabel, useLiveVisitors, useStoreNow } from '../lib/live'
import { resolvedMode, useThemePrefs } from '../lib/theme'
import { setThemePrefsAnimated } from '../lib/themeTransition'

const SearchPalette = lazy(() => import('./SearchPalette'))
const NotificationsPanel = lazy(() => import('./NotificationsPanel'))

const NAV = [
  { to: '/', label: 'Overview', end: true },
  { to: '/orders', label: 'Orders', end: false },
  { to: '/products', label: 'Products', end: false },
  { to: '/customers', label: 'Customers', end: false },
  { to: '/marketing', label: 'Marketing', end: false },
  { to: '/reports', label: 'Reports', end: false },
]

function useDismiss(open: boolean, close: () => void) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) close()
    }
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close()
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open, close])
  return ref
}

/** Header shared by every signed-in page: logo, store switcher, nav, actions. */
export function AppHeader() {
  const toast = useToast()
  const navigate = useNavigate()
  const liveVisitors = useLiveVisitors()
  const now = useStoreNow()
  const prefs = useThemePrefs()
  const dark = resolvedMode(prefs) === 'dark'
  const [menu, setMenu] = useState<'' | 'store' | 'account'>('')
  const [searchOpen, setSearchOpen] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)
  const [keysOpen, setKeysOpen] = useState(false)
  const [unread, setUnread] = useState(0)
  const close = () => setMenu('')
  const storeRef = useDismiss(menu === 'store', close)
  const accountRef = useDismiss(menu === 'account', close)
  const closeNotif = useCallback(() => setNotifOpen(false), [])

  // Unread count comes from the notifications module, loaded after first paint.
  useEffect(() => {
    let live = true
    let off = () => {}
    import('../lib/notifications').then((m) => {
      if (!live) return
      const sync = () => setUnread(m.getNotices().filter((n) => !m.readIds().has(n.id)).length)
      sync()
      off = m.onReadChange(sync)
    })
    return () => { live = false; off() }
  }, [])

  // ⌘K / Ctrl+K and "/" open the search palette.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null
      const typing = !!t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setNotifOpen(false)
        setSearchOpen((o) => !o)
      } else if (e.key === '/' && !typing && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault()
        setSearchOpen(true)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <header className="app-hdr">
      <div className="hdr-left">
        <Link
          to="/"
          aria-label="Tillery home"
          className="hdr-logo"
        >
          <svg width="26" height="26" viewBox="0 0 26 26" fill="none" aria-hidden="true">
            <rect x="3" y="3" width="9" height="9" rx="3" fill="var(--on-accent)" />
            <rect x="14" y="3" width="9" height="9" rx="4.5" fill="var(--on-accent)" />
            <rect x="3" y="14" width="9" height="9" rx="4.5" fill="var(--on-accent)" />
            <rect x="14" y="14" width="9" height="9" rx="3" fill="var(--on-accent)" />
          </svg>
        </Link>
        <div className="hdr-menu-wrap" ref={storeRef}>
          <button
            className="pillbox hdr-store"
            aria-label="Switch store, current: Hollow Pine Home"
            aria-expanded={menu === 'store'}
            onClick={() => setMenu(menu === 'store' ? '' : 'store')}
>
            <span className="av" style={{ width: 40, height: 40, fontSize: 13, background: 'var(--c-e9f0e4)', color: 'var(--c-33572a)' }}>HP</span>
            <span className="hdr-store-text">
              <span className="hdr-store-name">Hollow Pine Home</span>
              <span className="hdr-store-live">
                <span className="hdr-live-dot" />
                <span className="tnum">{liveVisitors}</span> on site now
              </span>
            </span>
            <span className="caret" style={{ marginLeft: 8 }} />
          </button>
          {menu === 'store' && (
            <div className="hdr-menu left" role="menu">
              <div className="hm-note">Stores</div>
              <button className="hm-item" role="menuitem" onClick={close}>
                <span className="av" style={{ background: 'var(--c-e9f0e4)', color: 'var(--c-33572a)' }}>HP</span>Hollow Pine Home
                <span style={{ marginLeft: 'auto', color: 'var(--c-137a45)' }}>✓</span>
              </button>
              <button className="hm-item" role="menuitem" onClick={() => { close(); toast('This demo has one store') }}>
                <span className="av" style={{ background: 'var(--c-f4f4f4)', color: 'var(--c-3d3d3d)' }}>+</span>Add a store
              </button>
            </div>
          )}
        </div>
        <span className="hdr-clock tnum" title="Store time (Portland)">{clockLabel(now)}<br />Portland</span>
      </div>

      <nav className="navwrap" aria-label="Main">
        {NAV.map((n) => (
          <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => (isActive ? 'nav on' : 'nav')}>
            {n.label}
          </NavLink>
        ))}
      </nav>

      <div className="hdr-actions">
        <button className="circ dark" aria-label="Search the store (Ctrl+K)" title="Search  ⌘K" onClick={() => { setNotifOpen(false); setSearchOpen(true) }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <circle cx="11" cy="11" r="6.5" />
            <path d="M16 16l4 4" />
          </svg>
        </button>
        <div className="hdr-menu-wrap">
          <button
            className="circ"
            data-np-trigger
            aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'}
            aria-expanded={notifOpen}
            onClick={() => { close(); setNotifOpen((o) => !o) }}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M6 16V11a6 6 0 1112 0v5l1.5 2h-15z" />
              <path d="M10 20.5a2 2 0 004 0" />
            </svg>
            {unread > 0 && <span className="hdr-badge" />}
          </button>
          {notifOpen && (
            <Suspense fallback={null}>
              <NotificationsPanel onClose={closeNotif} />
            </Suspense>
          )}
        </div>
        <Link className="circ hdr-gear" to="/settings" aria-label="Settings">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="3" />
            <path d="M12 2.8v2.4M12 18.8v2.4M4.2 7.5l2 1.2M17.8 15.3l2 1.2M4.2 16.5l2-1.2M17.8 8.7l2-1.2" />
          </svg>
        </Link>
        <div className="hdr-menu-wrap" ref={accountRef}>
          <button
            className="circ hdr-acct"
            aria-label="Account: Jordan Reyes"
            aria-expanded={menu === 'account'}
            onClick={() => { setNotifOpen(false); setMenu(menu === 'account' ? '' : 'account') }}
          >
            JR
          </button>
          {menu === 'account' && (
            <div className="hdr-menu right" role="menu">
              <div className="hm-note">Jordan Reyes · Owner</div>
              <button className="hm-item" role="menuitem" onClick={() => { close(); navigate('/settings') }}>Settings</button>
              <button className="hm-item" role="menuitem" onClick={() => { close(); setKeysOpen(true) }}>
                Keyboard shortcuts
              </button>
              <button className="hm-item" role="menuitem" onClick={() => setThemePrefsAnimated({ mode: dark ? 'light' : 'dark' })}>
                {dark ? 'Light mode' : 'Dark mode'}
                <svg style={{ marginLeft: 'auto' }} width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  {dark ? (<><circle cx="12" cy="12" r="4" /><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4" /></>) : <path d="M20 14.5A8 8 0 019.5 4 8 8 0 1020 14.5z" />}
                </svg>
              </button>
              <div className="hm-sep" />
              <button className="hm-item" role="menuitem" onClick={() => { close(); void cover('See you soon, Jordan', signOut, '.pg-login') }}>
                Sign out
              </button>
            </div>
          )}
        </div>
      </div>

      {searchOpen && (
        <Suspense fallback={null}>
          <SearchPalette onClose={() => setSearchOpen(false)} />
        </Suspense>
      )}
      {keysOpen && <ShortcutsDialog onClose={() => setKeysOpen(false)} />}
    </header>
  )
}

const MAC = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent)

function ShortcutsDialog({ onClose }: { onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])
  const rows: [string[], string][] = [
    [[MAC ? '⌘' : 'Ctrl', 'K'], 'Open search'],
    [['/'], 'Open search (when not typing in a field)'],
    [['↑', '↓'], 'Move through results'],
    [['↵'], 'Open the selected result'],
    [['Esc'], 'Close search, menus and dialogs'],
  ]
  return (
    <div className="sp-ov" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div className="kb" role="dialog" aria-modal="true" aria-label="Keyboard shortcuts">
        <div className="kb-head">
          <h2>Keyboard shortcuts</h2>
          <button className="circ sm" aria-label="Close" onClick={onClose}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
        </div>
        {rows.map(([keys, label]) => (
          <div className="kb-row" key={label}>
            <span>{label}</span>
            <span className="kb-keys">{keys.map((k) => <kbd key={k}>{k}</kbd>)}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
