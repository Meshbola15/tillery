import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

export interface MenuItem {
  label: string
  onSelect: () => void
  /** Set on menus that choose one value: shows a tick on the current one. */
  checked?: boolean
}

interface Props {
  items: MenuItem[]
  /** Trigger contents */
  children: ReactNode
  className?: string
  style?: CSSProperties
  /** Accessible name of the trigger */
  label: string
  note?: string
}

/**
 * A button that opens a small menu, styled like the header menus. The menu is
 * rendered on <body>, so a table that clips its cells can't cut it off.
 * Arrow keys, Home, End and Escape work; scrolling or clicking away closes it.
 */
export function Menu({ items, children, className, style, label, note }: Props) {
  const [open, setOpen] = useState(false)
  const btn = useRef<HTMLButtonElement>(null)
  const pop = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const b = btn.current, p = pop.current
    if (!open || !b || !p) return
    const r = b.getBoundingClientRect()
    const w = p.offsetWidth, h = p.offsetHeight
    const up = r.bottom + 8 + h > window.innerHeight && r.top - 8 - h > 0
    const x = Math.max(12, Math.min(r.right - w, window.innerWidth - w - 12))
    p.style.left = x + 'px'
    p.style.top = (up ? r.top - 8 - h : r.bottom + 8) + 'px'
    p.style.transformOrigin = `${r.left + r.width / 2 - x}px ${up ? '100%' : '0'}`
    const cur = p.querySelector<HTMLElement>('[aria-checked="true"]') ?? p.querySelector<HTMLElement>('button')
    cur?.focus({ preventScroll: true })
  }, [open])

  useEffect(() => {
    if (!open) return
    const away = (e: PointerEvent) => {
      const t = e.target as Node
      if (!pop.current?.contains(t) && !btn.current?.contains(t)) setOpen(false)
    }
    const close = () => setOpen(false)
    document.addEventListener('pointerdown', away)
    window.addEventListener('scroll', close, { passive: true, capture: true })
    window.addEventListener('resize', close)
    return () => {
      document.removeEventListener('pointerdown', away)
      window.removeEventListener('scroll', close, { capture: true })
      window.removeEventListener('resize', close)
    }
  }, [open])

  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape' || e.key === 'Tab') {
      if (e.key === 'Escape') e.preventDefault()
      setOpen(false)
      btn.current?.focus()
      return
    }
    const all = Array.from(pop.current?.querySelectorAll('button') ?? [])
    const i = all.indexOf(document.activeElement as HTMLButtonElement)
    const to = e.key === 'ArrowDown' ? (i + 1) % all.length : e.key === 'ArrowUp' ? (i - 1 + all.length) % all.length : e.key === 'Home' ? 0 : e.key === 'End' ? all.length - 1 : -1
    if (to < 0) return
    e.preventDefault()
    all[to].focus()
  }

  return (
    <>
      <button ref={btn} type="button" className={className} style={style} aria-label={label} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        {children}
      </button>
      {open && createPortal(
        <div ref={pop} className="hdr-menu pop" role="menu" aria-label={label} onKeyDown={onKey}>
          {note && <div className="hm-note">{note}</div>}
          {items.map((it) => (
            <button
              key={it.label}
              type="button"
              className="hm-item"
              role={it.checked === undefined ? 'menuitem' : 'menuitemradio'}
              aria-checked={it.checked}
              onClick={() => { setOpen(false); btn.current?.focus({ preventScroll: true }); it.onSelect() }}
            >
              {it.label}
              {it.checked && <span style={{ marginLeft: 'auto', color: 'var(--ok)' }} aria-hidden="true">✓</span>}
            </button>
          ))}
        </div>,
        document.body,
      )}
    </>
  )
}
