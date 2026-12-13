import { useEffect, useRef } from 'react'
import { Link } from 'react-router'
import { ProductThumb } from './ProductThumb'
import { getNotices, markAllRead, markRead, useReadSet, type Notice } from '../lib/notifications'
import { minutesAgo, relTime, useStoreNow } from '../lib/live'

const ICON: Record<Notice['kind'], string> = {
  blocked: 'M12 3l9 16H3zM12 10v4M12 17v.5',
  stock: 'M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8',
  return: 'M9 7L4 12l5 5M4 12h11a5 5 0 010 10',
  payments: 'M3 7h18v10H3zM3 11h18M7 15h3',
}

function Row({ n, unread, now, onOpen }: { n: Notice; unread: boolean; now: Date; onOpen: () => void }) {
  return (
    <Link to={n.href} className={`np-row${unread ? ' unread' : ''}`} onClick={() => { markRead(n.id); onOpen() }}>
      {n.sku && n.kind === 'stock' ? (
        <ProductThumb sku={n.sku} size={40} radius={12} />
      ) : (
        <span className={`np-ico k-${n.kind}`} aria-hidden="true">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={ICON[n.kind]} /></svg>
        </span>
      )}
      <span className="np-body">
        {n.kind === 'blocked' || n.kind === 'return' ? <b>{n.title}</b> : null}
        <span className="np-text">{n.text}</span>
        <span className="np-time">{relTime(minutesAgo(now, n.day, n.min))}</span>
      </span>
      {unread && <span className="np-dot" aria-label="Unread" />}
    </Link>
  )
}

/** Popover (sheet on phones) with the notifications derived from the demo data. */
export default function NotificationsPanel({ onClose }: { onClose: () => void }) {
  const notices = getNotices()
  const read = useReadSet()
  const now = useStoreNow()
  const ref = useRef<HTMLDivElement>(null)
  const fresh = notices.filter((n) => !read.has(n.id))
  const older = notices.filter((n) => read.has(n.id))

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    const onDown = (e: MouseEvent) => {
      const t = e.target as Element
      if (ref.current && !ref.current.contains(t) && !t.closest('[data-np-trigger]')) onClose()
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('mousedown', onDown)
    return () => { document.removeEventListener('keydown', onKey); document.removeEventListener('mousedown', onDown) }
  }, [onClose])

  return (
    <>
      <div className="np-scrim" aria-hidden="true" />
      <div className="np" ref={ref} role="dialog" aria-label="Notifications">
        <div className="np-head">
          <div>
            <div className="np-title">Notifications</div>
            <div className="np-sub">{fresh.length ? `${fresh.length} unread` : 'All caught up'}</div>
          </div>
          <button className="np-mark" disabled={!fresh.length} onClick={markAllRead}>Mark all as read</button>
        </div>
        <div className="np-list">
          {fresh.length > 0 && <div className="np-group">New</div>}
          {fresh.map((n) => <Row key={n.id} n={n} unread now={now} onOpen={onClose} />)}
          {older.length > 0 && <div className="np-group">Earlier</div>}
          {older.map((n) => <Row key={n.id} n={n} unread={false} now={now} onOpen={onClose} />)}
        </div>
      </div>
    </>
  )
}
