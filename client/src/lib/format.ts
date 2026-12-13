// Formatting helpers ported from the design scripts. They use a true minus
// sign (−) for negatives, as the design does.

export const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
export const WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export const comma = (n: number): string => {
  const neg = n < 0
  const s = Math.round(Math.abs(n)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  return (neg ? '−' : '') + s
}

export const money = (n: number): string => (n < 0 ? '−$' : '$') + comma(Math.abs(n))

export const money2 = (n: number): string => {
  const a = Math.abs(n)
  let w = Math.floor(a)
  let c = Math.round((a - w) * 100)
  if (c === 100) {
    w += 1
    c = 0
  }
  return (n < 0 ? '−$' : '$') + comma(w) + '.' + (c < 10 ? '0' : '') + c
}

export const kfmt = (n: number): string => (n / 1000).toFixed(1) + 'k'

export const pct = (a: number, b: number): number => (a / b - 1) * 100

export const signed = (v: number, d: number, suf = ''): string => {
  const s = Math.abs(v).toFixed(d) + suf
  return (v > 0.0001 ? '+' : v < -0.0001 ? '−' : '') + s
}

export const initials = (n: string): string => {
  const p = n.replace(/[()&]/g, ' ').trim().split(/\s+/)
  return (p[0][0] + (p.length > 1 ? p[p.length - 1][0] : '')).toUpperCase()
}

export const TINTS: [string, string][] = [
  ['var(--c-edebff)', 'var(--c-4b3fb5)'],
  ['var(--c-e2eefb)', 'var(--c-1d5fad)'],
  ['var(--c-e6f1e0)', 'var(--c-3a6b22)'],
  ['var(--c-f4ece2)', 'var(--c-7a4f1e)'],
  ['var(--c-eeeeee)', 'var(--c-3d3d3d)'],
  ['var(--c-e7f1f3)', 'var(--c-255c68)'],
]

/** Stable avatar colours from a name: [background, foreground]. */
export const tint = (n: string): [string, string] => {
  let h = 0
  for (let i = 0; i < n.length; i++) h = (h * 31 + n.charCodeAt(i)) % 997
  return TINTS[h % TINTS.length]
}

export const hhmm = (m: number): string => {
  const h = Math.floor(m / 60)
  const mm = m % 60
  return (h < 10 ? '0' : '') + h + ':' + (mm < 10 ? '0' : '') + mm
}

export const cap = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1)

/** "delta dg|dr|dn" chip class from a change value. flip=true when lower is better. */
export const dcls = (d: number, flip = false): string => {
  if (flip) d = -d
  return 'delta ' + (d > 0.05 ? 'dg' : d < -0.05 ? 'dr' : 'dn')
}

/** Resolve a public asset path against the deploy base, so it works from a sub-folder. */
export const asset = (p: string): string => import.meta.env.BASE_URL + p.replace(/^\//, '')
