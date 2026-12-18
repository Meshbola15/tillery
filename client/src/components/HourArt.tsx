import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { columnAt, useProximity } from '../lib/interact'
import { reducedMotion } from '../lib/motion'

/** Orders per hour; the store's clock says 14:20, so later hours are forecasts. */
const ORD = [2, 2, 1, 1, 0, 1, 3, 5, 8, 12, 3, 14, 15, 14, 6, 12, 11, 10, 10, 11, 11, 10, 8, 5]
const ROWS = 12, NOW = 14, DIP = 10, DIP_USUAL = 11

const label = (h: number) => {
  const n = ORD[h]
  const what = h === DIP ? `${n} orders, ${DIP_USUAL - n} missed`
    : h === NOW ? `${n} so far`
    : h > NOW ? `about ${n} expected`
    : n === 1 ? '1 order' : `${n} orders`
  return String(h).padStart(2, '0') + ':00 · ' + what
}

/**
 * The login page's dot chart of today's orders. Dots swell under the cursor and
 * each hour reads out; every change of `beat` sends a ripple through it (the
 * form beats once per keystroke), and `lit` floods it with the accent colour.
 */
export function HourArt({ beat, lit }: { beat: number; lit: boolean }) {
  const ref = useRef<HTMLDivElement>(null)
  const [hour, setHour] = useState<number | null>(null)
  useProximity(ref, '.ad', 78)

  useEffect(() => {
    const cols = ref.current?.querySelectorAll<HTMLElement>('.ac')
    if (!beat || !cols || reducedMotion()) return
    const from = (beat * 7) % 24
    cols.forEach((c, i) => {
      const d = Math.abs(i - from)
      if (d > 9) return
      c.animate(
        [{ translate: '0 0' }, { translate: `0 ${-9 * (1 - d / 10)}px` }, { translate: '0 0' }],
        { duration: 420, delay: d * 24, easing: 'ease-in-out' },
      )
    })
  }, [beat])

  const dots = useMemo(() => ORD.map((n, h) => (
    <span key={h} className="ac" style={{ '--c': h } as CSSProperties}>
      {Array.from({ length: ROWS }, (_, r) => {
        const k = ROWS - 1 - r
        const kind = k < n ? (h === NOW ? 'now' : h < NOW ? 'had' : 'due') : h === DIP && k < DIP_USUAL ? 'miss' : ''
        return <span key={r} className={'ad ' + kind} style={{ '--r': k } as CSSProperties} />
      })}
    </span>
  )), [])

  const at = hour ?? NOW
  return (
    <div className={'lg-art' + (lit ? ' lit' : '')} aria-hidden="true">
      <div className="art-tip" style={{ '--at': at } as CSSProperties}>{label(at)}</div>
      <div ref={ref} className="art-grid" onPointerMove={(e) => setHour(columnAt(e, 24))} onPointerLeave={() => setHour(null)}>
        {dots}
      </div>
    </div>
  )
}
