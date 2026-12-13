import { useState, type CSSProperties } from 'react'
import { CATEGORY_TINT, productByName, productBySku } from '../data/catalog'
import { asset } from '../lib/format'

const ini2 = (n: string) => {
  const w = n.replace(/[(),&0-9]/g, ' ').trim().split(/\s+/)
  return (w[0][0] + (w[1] ? w[1][0] : '')).toUpperCase()
}

interface Props {
  /** Product name or SKU */
  name?: string
  sku?: string
  size?: number
  radius?: number
  style?: CSSProperties
}

/**
 * The design's initials tile (".sku"), upgraded to show the product photo when
 * the catalog has one. Falls back to the tile if the image is missing.
 */
export function ProductThumb({ name, sku, size = 38, radius = 12, style }: Props) {
  const p = (sku && productBySku(sku)) || (name && productByName(name)) || undefined
  const [broken, setBroken] = useState(false)
  const label = p?.name ?? name ?? sku ?? ''
  const [bg, fg] = p ? CATEGORY_TINT[p.category] : ['var(--c-eeeeee)', 'var(--c-3d3d3d)']
  const box: CSSProperties = { width: size, height: size, borderRadius: radius, ...style }
  if (p?.image && !broken) {
    return <img className="pimg" src={asset(p.image)} alt="" loading="lazy" style={box} onError={() => setBroken(true)} />
  }
  return (
    <span className="sku" aria-hidden="true" style={{ ...box, background: bg, color: fg }}>
      {label ? ini2(label) : ''}
    </span>
  )
}
