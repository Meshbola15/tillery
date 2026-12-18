import { memo, type CSSProperties } from 'react'

const DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9']

/**
 * Odometer text: each digit rolls to its new value, everything else is plain
 * text. Digits are keyed from the right, so units stay units when the number
 * gains or loses a place. Screen readers get the plain value. Styles: motion.css.
 */
export const Roll = memo(function Roll({ value }: { value: string | number }) {
  const s = String(value)
  if (!/\d/.test(s)) return <>{s}</>
  const chars = s.split('')
  return (
    <span className="roll">
      <span className="roll-sr">{s}</span>
      <span aria-hidden="true">
        {chars.map((c, i) => {
          const key = chars.length - i
          return c >= '0' && c <= '9' ? (
            <span key={key} className="roll-d" style={{ '--n': Number(c), '--d': Math.min(i, 6) } as CSSProperties}>
              0<span className="roll-s">{DIGITS.map((d) => <span key={d}>{d}</span>)}</span>
            </span>
          ) : (
            <span key={key} className="roll-c">{c}</span>
          )
        })}
      </span>
    </span>
  )
})
