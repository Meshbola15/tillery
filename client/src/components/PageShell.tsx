import { useEffect, useRef, type ReactNode } from 'react'
import { scrollTop, useMotion } from '../lib/motion'
import { AppHeader } from './AppHeader'

interface Props {
  /** Scope class from the page's CSS file, e.g. "pg-orders" */
  scope: string
  /** Browser tab title, e.g. "Orders" → "Tillery — Orders" */
  title: string
  children: ReactNode
}

/**
 * Wraps a signed-in page: sets the tab title, applies the page's CSS scope
 * and renders the shared header above the page content.
 */
export function PageShell({ scope, title, children }: Props) {
  useEffect(() => {
    document.title = `Tillery — ${title}`
    scrollTop()
  }, [title])
  const root = useRef<HTMLDivElement>(null)
  useMotion(root)
  return (
    <div ref={root} className={`app-page ${scope}`}>
      <div className="app-wrap">
        <AppHeader />
        {children}
      </div>
    </div>
  )
}
