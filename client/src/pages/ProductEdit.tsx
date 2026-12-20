import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { Link, useParams } from 'react-router'
import { PageShell } from '../components/PageShell'
import { productBySku, productBySlug, products } from '../data/catalog'
import { ProductThumb } from '../components/ProductThumb'
import { customerOfOrder, orders } from '../data/people'
import { customerHref, orderHref, productEditHref } from '../lib/links'
import type { Product } from '../data/types'
import { ACT, INBOUND, INIT, PHOTO_CAPTIONS, RATE, UNITS30, VARS } from '../data/pages/productEdit'
import type { ProductForm } from '../data/pages/productEdit'
import { MON, asset, money, money2 } from '../lib/format'
import { reducedMotion } from '../lib/motion'
import './ProductEdit.css'

type VarRow = [string, number, string, number, string]
type ActRow = [string, string]

interface Seed {
  form: ProductForm
  vars: VarRow[]
  act: ActRow[]
  rate: number
  units30: number
  inbound: { qty: number; date: string } | null
  photos: { src: string; caption: string }[]
  costFrom: string
}

const linkStyle = { textDecoration: 'underline', textDecorationColor: 'var(--c-c9c9c9)', textUnderlineOffset: 4 } as const
const isoShort = (iso: string) => {
  const [d, t] = iso.split('T')
  const [y, m, day] = d.split('-').map(Number)
  if (y === 2026 && m === 12 && day === 13) return 'Today ' + (t ?? '').slice(0, 5)
  if (y === 2026 && m === 12 && day === 12) return 'Yesterday'
  return day + ' ' + MON[m - 1] + (y === 2026 ? '' : ' ' + y)
}
const clone = <T,>(o: T): T => JSON.parse(JSON.stringify(o))
const num = (s: string) => {
  const n = parseFloat(String(s).replace(/[^0-9.]/g, ''))
  return isNaN(n) ? null : n
}
const histWhen = (iso: string) => {
  const [d, t] = iso.split('T')
  const [, m, day] = d.split('-').map(Number)
  return day + ' ' + MON[m - 1] + ', ' + (t || '')
}

function seedFromProduct(p: Product): Seed {
  const sibs = p.colourwayGroup ? products.filter((x) => x.colourwayGroup === p.colourwayGroup) : []
  const vars: VarRow[] = (sibs.length ? sibs : [p]).map((x) => [
    x.colourway ?? x.name, x.price, x.sku, x.stock, x.sku === p.sku ? 'This one' : x.status,
  ])
  return {
    form: {
      title: p.name,
      desc: p.description,
      price: p.price.toFixed(2),
      compare: p.compareAt == null ? '' : p.compareAt.toFixed(2),
      cost: p.unitCost.toFixed(2),
      tax: p.chargeTax,
      sku: p.sku,
      barcode: p.barcode,
      stock: String(p.stock),
      track: p.trackStock,
      oversell: p.keepSelling,
      status: p.status,
      ch: { ...p.channels },
      cat: p.category,
      vendor: p.maker,
      weight: String(p.weightKg),
      tags: [...p.collections],
      handle: p.slug,
    },
    vars,
    act: p.history.map((h) => [histWhen(h.at), h.text] as ActRow),
    rate: p.perDay7,
    units30: p.units30,
    inbound: p.inbound,
    photos: p.photos,
    costFrom: p.maker.split(',')[0],
  }
}

const seedFallback = (): Seed => ({
  form: clone(INIT),
  vars: clone(VARS),
  act: clone(ACT),
  rate: RATE,
  units30: UNITS30,
  inbound: INBOUND,
  photos: PHOTO_CAPTIONS.map((caption) => ({ src: '', caption })),
  costFrom: 'Serra Weavers',
})

export default function ProductEdit() {
  const { slug = '' } = useParams()
  const p = productBySlug(slug)
  const seed = p ? seedFromProduct(p) : slug === 'wool-throw-moss' ? seedFallback() : null
  if (!seed) {
    return (
      <PageShell scope="pg-product-edit" title="Product not found">
        <section className="ph">
          <div style={{ minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 15, color: 'var(--c-6b6b6b)' }}>
              <Link to="/" style={{ color: 'var(--c-6b6b6b)' }}>Hollow Pine Home</Link>
              <span aria-hidden="true">/</span>
              <Link to="/products" style={{ color: 'var(--c-6b6b6b)' }}>Products</Link>
            </div>
            <h1 style={{ margin: '8px 0 0', fontSize: 52, fontWeight: 400, letterSpacing: '-0.035em', lineHeight: 1.05 }}>Product not found</h1>
          </div>
        </section>
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14, alignItems: 'flex-start' }}>
          <span>There is no product with the address "{slug}".</span>
          <Link className="btn solid lg" to="/products">Back to products</Link>
        </div>
      </PageShell>
    )
  }
  return <Editor key={slug} seed={seed} />
}

/** Tweens an integer toward `target` (400ms ease-out); instant under reduced motion. */
function useTween(target: number) {
  const [v, setV] = useState(target)
  const cur = useRef(target)
  useEffect(() => {
    const from = cur.current
    if (from === target) return
    let raf = 0
    if (reducedMotion()) {
      cur.current = target
      raf = requestAnimationFrame(() => setV(target))
      return () => cancelAnimationFrame(raf)
    }
    const t0 = performance.now()
    const frame = (now: number) => {
      const p = Math.min(1, (now - t0) / 400)
      cur.current = p < 1 ? from + (target - from) * (1 - Math.pow(1 - p, 3)) : target
      setV(Math.round(cur.current))
      if (p < 1) raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [target])
  return v
}

function Photo({ src, caption, style }: { src: string; caption: string; style: React.CSSProperties }) {
  const [broken, setBroken] = useState(false)
  const [loaded, setLoaded] = useState(false)
  if (broken) return <div style={style}>{caption}</div>
  return (
    <img
      ref={(el) => { if (el && el.complete && el.naturalWidth) setLoaded(true) }}
      className={loaded ? 'ph-img ld' : 'ph-img'}
      src={asset(src)} alt={caption} onLoad={() => setLoaded(true)} onError={() => setBroken(true)}
      style={{ ...style, objectFit: "cover", display: "block" }}
    />
  )
}

function Editor({ seed }: { seed: Seed }) {
  const [f, setF] = useState<ProductForm>(() => clone(seed.form))
  const [saved, setSaved] = useState<ProductForm>(() => clone(seed.form))
  const [savedAt, setSavedAt] = useState('')
  const [tried, setTried] = useState(false)
  const [toast, setToast] = useState('')
  const [vars, setVars] = useState<VarRow[]>(() => clone(seed.vars))
  const [varName, setVarName] = useState('')
  const [varTried, setVarTried] = useState(false)
  const [tagQ, setTagQ] = useState('')
  const [act, setAct] = useState<ActRow[]>(() => clone(seed.act))
  const { rate: RATE_, units30, inbound, photos } = seed
  const mySku = seed.form.sku
  const { recent, together } = useMemo(() => {
    const mine = orders.filter((o) => o.lines.some((l) => l.sku === mySku)).sort((a, b) => b.placedAt.localeCompare(a.placedAt)).slice(0, 8)
    const co = new Map<string, number>()
    for (const o of orders) {
      if (!o.lines.some((l) => l.sku === mySku)) continue
      for (const l of o.lines) if (l.sku !== mySku) co.set(l.sku, (co.get(l.sku) ?? 0) + 1)
    }
    const together = [...co.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).flatMap(([sku, n]) => {
      const pr = productBySku(sku)
      return pr ? [{ sku, n, name: pr.name, slug: pr.slug }] : []
    })
    const recent = mine.map((o) => {
      const c = customerOfOrder(o.id)
      return { id: o.id, when: isoShort(o.placedAt), qty: o.lines.filter((l) => l.sku === mySku).reduce((a, l) => a + l.qty, 0), total: o.total, cust: c ? { name: c.name, ix: c.listIndex } : null }
    })
    return { recent, together }
  }, [mySku])
  const baseAct = seed.act.length

  const upd = <K extends keyof ProductForm>(k: K, v: ProductForm[K]) => setF((cur) => ({ ...cur, [k]: v }))
  const text = (k: 'title' | 'desc' | 'price' | 'compare' | 'cost' | 'sku' | 'barcode' | 'cat' | 'vendor' | 'weight' | 'handle') =>
    (e: { target: { value: string } }) => upd(k, e.target.value)
  const sw = (k: 'tax' | 'track' | 'oversell') => ({ on: f[k], cls: f[k] ? 'swt on' : 'swt', toggle: () => setF((c) => ({ ...c, [k]: !c[k] })) })

  const dirty = JSON.stringify(f) !== JSON.stringify(saved)
  const price = num(f.price), compare = num(f.compare), cost = num(f.cost)
  const stock = parseInt(f.stock || '0', 10) || 0
  const titleOk = f.title.trim().length > 0
  const priceOk = price !== null && price > 0
  const compareOk = compare === null || (priceOk && compare! > price!)
  const margin = priceOk && cost !== null ? (price! - cost) / price! : null
  const days = RATE_ > 0 ? Math.floor(stock / RATE_) : 9999
  const outD = new Date(2026, 11, 13 + Math.min(days, 3000))
  const outDay = days
  const outDate = outD.getDate() + ' ' + MON[outD.getMonth()]
  const inDays = inbound ? Math.round((new Date(inbound.date + 'T00:00').getTime() - new Date(2026, 11, 13).getTime()) / 86400000) : null
  const inD = inbound ? new Date(inbound.date + 'T00:00') : null
  const inLbl = inD ? inD.getDate() + ' ' + MON[inD.getMonth()] : ''
  const dayShown = useTween(days)
  const outShown = new Date(2026, 11, 13 + Math.min(dayShown, 3000))
  const outDateShown = outShown.getDate() + ' ' + MON[outShown.getMonth()]
  const warnOut = f.track && stock > 0 && (inDays !== null ? outDay < inDays : outDay < 14)
  let stockWhy: string
  if (!f.track) stockWhy = 'Stock is not being tracked, so the product never shows as sold out.'
  else if (stock === 0) stockWhy = inbound ? 'Sold out. ' + inbound.qty + ' are due on ' + inLbl + '.' : 'Sold out, and nothing is on order.'
  else if (inbound && inDays !== null && outDay < inDays) {
    const gap = inDays - outDay
    stockWhy = 'At ' + RATE_ + ' a day this runs out around ' + outDate + ', ' + gap + (gap === 1 ? ' day' : ' days') + ' before the ' + inbound.qty + ' inbound arrive.' +
      (f.oversell ? ' Keep selling is on, so those orders wait for the delivery.' : ' Turn on keep selling to take orders for the inbound stock.')
  } else if (inbound) stockWhy = 'Enough stock to last until the ' + inbound.qty + ' inbound arrive on ' + inLbl + '.'
  else if (RATE_ > 0) stockWhy = 'At ' + RATE_ + ' a day this runs out around ' + outDate + '. Nothing is on order.'
  else stockWhy = 'Nothing has sold in the last 7 days.'
  const errs = (titleOk ? 0 : 1) + (priceOk ? 0 : 1) + (compareOk ? 0 : 1)
  const nowLbl = '14:2' + (1 + Math.min(8, act.length - baseAct))
  const priceErr = !priceOk && (tried || f.price !== '')
  const title = f.title.trim() || 'Untitled product'
  const nChannels = Object.keys(f.ch).filter((k) => f.ch[k]).length
  const varNameBad = varName.trim().length < 2
  const varDup = vars.some((v) => v[0].toLowerCase() === varName.trim().toLowerCase())
  const varErr = varTried && (varNameBad || varDup)

  const save = () => {
    if (errs) { setTried(true); setToast('Fix ' + errs + (errs === 1 ? ' field' : ' fields') + ' before saving'); return }
    const changed = (Object.keys(f) as (keyof ProductForm)[]).filter((k) => JSON.stringify(f[k]) !== JSON.stringify(saved[k]))
    if (!changed.length) { setToast('Nothing to save'); return }
    const names: Record<keyof ProductForm, string> = { title: 'title', desc: 'description', price: 'price', compare: 'compare-at price', cost: 'unit cost', tax: 'tax', sku: 'SKU', barcode: 'barcode', stock: 'stock', track: 'stock tracking', oversell: 'selling when out of stock', status: 'status', ch: 'channels', cat: 'category', vendor: 'maker', weight: 'weight', tags: 'collections', handle: 'web address' }
    const what = changed.map((k) => names[k])
    const line = 'Jordan Reyes changed the ' + (what.length > 2 ? what.slice(0, 2).join(', ') + ' and ' + (what.length - 2) + ' more' : what.join(' and ')) + '.'
    setSaved(clone(f)); setSavedAt(nowLbl); setTried(false)
    setToast('Saved in this browser only')
    setAct((a) => [['Today, ' + nowLbl, line] as ActRow, ...a])
  }
  const discard = () => { setF(clone(saved)); setTried(false); setToast('Changes discarded') }
  const addVar = () => {
    const n = varName.trim()
    if (n.length < 2 || varDup) { setVarTried(true); return }
    const sku = f.sku.split('-')[0] + '-' + n.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 5) + '-01'
    setVars((v) => [...v, [n, price || seed.vars[0]?.[1] || 0, sku, 0, 'Draft'] as VarRow])
    setVarName(''); setVarTried(false)
    setToast(n + ' added as a draft colourway with no stock')
    setAct((a) => [['Today, ' + nowLbl, 'Jordan Reyes added the ' + n + ' colourway as a draft.'] as ActRow, ...a])
  }
  const addTag = () => {
    const t = tagQ.trim()
    if (!t) return
    setF((c) => (c.tags.includes(t) ? c : { ...c, tags: [...c.tags, t] }))
    setTagQ('')
  }
  const seoDesc = f.desc.length > 155 ? f.desc.slice(0, 152).trim() + '…' : f.desc
  const statusHint = f.status === 'Active' ? 'Live on every channel switched on below.' : f.status === 'Draft' ? 'Hidden from customers. Existing orders are not affected.' : 'Hidden and moved out of the product list. Sales history is kept.'
  const tax = sw('tax'), track = sw('track'), oversell = sw('oversell')

  const slotStyle = (i: number): React.CSSProperties => {
    const main = i === 0
    const base: React.CSSProperties = main
      ? { gridColumn: 'span 2', gridRow: 'span 2', width: '100%', height: 324, borderRadius: 20, background: 'var(--c-eef1ea)', color: 'var(--c-3f5c2f)', fontSize: 14 }
      : { width: '100%', height: 156, borderRadius: 16, background: 'var(--c-f3f3f3)', color: 'var(--c-6b6b6b)', fontSize: 13.5 }
    return { ...base, display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }
  }

  return (
    <PageShell scope="pg-product-edit" title={title}>
      <section className="ph">
        <div style={{ minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 15, color: 'var(--c-6b6b6b)' }}>
            <Link to="/" style={{ color: 'var(--c-6b6b6b)' }}>Hollow Pine Home</Link><span aria-hidden="true">/</span>
            <Link to="/products" style={{ color: 'var(--c-6b6b6b)' }}>Products</Link><span aria-hidden="true">/</span>
            <span>{title}</span>
          </div>
          <h1 style={{ margin: '8px 0 0', fontSize: 52, fontWeight: 400, letterSpacing: '-0.035em', lineHeight: 1.05 }}>{title}</h1>
          <p style={{ margin: '8px 0 0', fontSize: 16, color: 'var(--c-3d3d3d)' }}>{f.sku + ' · ' + f.cat + ' · ' + (f.status === 'Active' ? 'Live on ' + nChannels + ' channels' : f.status)}</p>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
          {dirty && <span className="tagy">Unsaved changes</span>}
          {!dirty && <span className="hint">{savedAt ? 'Saved at ' + savedAt : 'All changes saved'}</span>}
          <button className="btn lg" onClick={discard} disabled={!dirty}>Discard</button>
          <button className="btn solid lg" onClick={save}>Save</button>
        </div>
      </section>

      <section style={{ display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'flex-start' }}>
        <div style={{ flex: '999 1 640px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <h2 className="ctitle">Details</h2>
            <label className="fld"><span className="lab">Title</span><input className={tried && !titleOk ? 'inp bad' : 'inp'} value={f.title} onChange={text('title')} />{tried && !titleOk && <span className="err">A product needs a title.</span>}</label>
            <label className="fld"><span className="lab">Description</span><textarea className="inp" rows={5} value={f.desc} onChange={text('desc')} /><span className="hint tnum">{f.desc.length + ' characters · the first 155 show in search results'}</span></label>
          </div>

          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="dhead"><h2 className="ctitle">Photos</h2><span className="hint">Drop or paste a photo on any square. The first one is the main photo.</span></div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 12 }}>
              {[0, 1, 2, 3, 4].map((i) => {
                const ph = photos[i]
                const st = slotStyle(i)
                if (ph?.src) {
                  return <Photo key={i} src={ph.src} caption={ph.caption} style={st} />
                }
                return <div key={i} style={st}>{ph ? ph.caption : ''}</div>
              })}
            </div>
          </div>

          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <h2 className="ctitle">Pricing</h2>
            <div className="g2">
              <label className="fld"><span className="lab">Price</span><span className="pre"><span>$</span><input className={priceErr ? 'inp bad tnum' : 'inp tnum'} inputMode="decimal" value={f.price} onChange={text('price')} /></span>{priceErr && <span className="err">Enter a price above $0.</span>}</label>
              <label className="fld"><span className="lab">Compare-at price</span><span className="pre"><span>$</span><input className={compareOk ? 'inp tnum' : 'inp bad tnum'} inputMode="decimal" value={f.compare} onChange={text('compare')} placeholder="Optional" /></span><span className={compareOk ? 'hint' : 'err'}>{!compareOk ? 'Must be higher than the price to show a saving.' : compare ? 'Shows as ' + Math.round((1 - price! / compare) * 100) + '% off on the product page.' : 'Leave empty unless the product is on sale.'}</span></label>
              <label className="fld"><span className="lab">Unit cost</span><span className="pre"><span>$</span><input className="inp tnum" inputMode="decimal" value={f.cost} onChange={text('cost')} /></span><span className="hint">{'Landed cost from ' + seed.costFrom + ', with freight.'}</span></label>
            </div>
            <div className="facts">
              <div className="fact"><span className="flab">Margin</span><span className="fval" style={{ color: margin !== null && margin < 0.5 ? 'var(--c-b8154f)' : 'var(--c-141414)' }}>{margin === null ? '—' : (margin * 100).toFixed(1) + '%'}</span></div>
              <div className="fact"><span className="flab">Profit per unit</span><span className="fval">{margin === null ? '—' : money2(price! - cost!)}</span></div>
              <div className="fact"><span className="flab">Profit, last 30 days</span><span className="fval">{margin === null ? '—' : money(units30 * (price! - cost!)) + ' on ' + units30 + ' sold'}</span></div>
            </div>
            <div className="row-sw"><span><span style={{ display: 'block', fontSize: 15 }}>Charge sales tax</span><span className="hint">Tax is worked out at checkout from the delivery address.</span></span><button className={tax.cls} role="switch" aria-checked={tax.on} aria-label="Charge sales tax" onClick={tax.toggle} /></div>
          </div>

          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <h2 className="ctitle">Inventory</h2>
            <div className="g2">
              <label className="fld"><span className="lab">SKU</span><input className={f.sku.trim() ? 'inp tnum' : 'inp bad tnum'} value={f.sku} onChange={text('sku')} /></label>
              <label className="fld"><span className="lab">Barcode</span><input className="inp tnum" inputMode="numeric" value={f.barcode} onChange={text('barcode')} /></label>
              <div className="fld"><span className="lab">In stock</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <input className="inp tnum" inputMode="numeric" aria-label="Units in stock" value={f.stock} onChange={(e) => upd('stock', e.target.value.replace(/[^0-9]/g, ''))} style={{ flex: 1 }} />
                  <span className="qty">
                    <button onClick={() => setF((c) => ({ ...c, stock: String(Math.max(0, (parseInt(c.stock || '0', 10) || 0) - 1)) }))} aria-label="One fewer in stock">−</button>
                    <button onClick={() => setF((c) => ({ ...c, stock: String((parseInt(c.stock || '0', 10) || 0) + 1) }))} aria-label="One more in stock">+</button>
                  </span>
                </div>
              </div>
            </div>
            <div className="facts">
              <div className="fact"><span className="flab">Sells per day</span><span className="fval">{RATE_ + ' (last 7 days)'}</span></div>
              <div className="fact"><span className="flab">Runs out</span><span className="fval" style={{ color: warnOut ? 'var(--c-b8154f)' : 'var(--c-141414)' }}>{!f.track ? 'Not tracked' : stock === 0 ? 'Sold out' : RATE_ > 0 ? 'In ' + dayShown + ' days, ' + outDateShown : 'No recent sales'}</span></div>
              <div className="fact"><span className="flab">Inbound</span><span className="fval">{inbound ? inbound.qty + ' on ' + inLbl : 'None'}</span></div>
            </div>
            <p className="why" style={{ marginTop: -6 }}><b>Why:</b> {stockWhy}</p>
            <div>
              <div className="row-sw"><span><span style={{ display: 'block', fontSize: 15 }}>Track stock</span><span className="hint">Counts down with every order and return.</span></span><button className={track.cls} role="switch" aria-checked={track.on} aria-label="Track stock" onClick={track.toggle} /></div>
              <div className="row-sw"><span><span style={{ display: 'block', fontSize: 15 }}>Keep selling when out of stock</span><span className="hint">Orders wait until the inbound stock arrives.</span></span><button className={oversell.cls} role="switch" aria-checked={oversell.on} aria-label="Keep selling when out of stock" onClick={oversell.toggle} /></div>
            </div>
          </div>

          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="dhead"><div><h2 className="ctitle">Colourways</h2><p className="csub">Each colourway has its own SKU and stock.</p></div></div>
            <div className="scroll">
              <table className="t sm stk" style={{ minWidth: 560 }}>
                <thead><tr><th scope="col" style={{ width: '26%' }}>Colourway</th><th scope="col" style={{ width: '16%', textAlign: 'right' }}>Price</th><th scope="col" style={{ width: '24%', paddingLeft: 24 }}>SKU</th><th scope="col" style={{ width: '14%', textAlign: 'right' }}>In stock</th><th scope="col" style={{ width: '20%', paddingLeft: 24 }}>Status</th></tr></thead>
                <tbody>
                  {vars.map((v, i) => {
                    const me = v[4] === 'This one'
                    return (
                      <tr key={i} className="stg" style={{ '--i': i } as CSSProperties}>
                        <td data-m="a">{(() => { const vp = productBySku(v[2]); return vp && !me ? <Link to={productEditHref(vp.slug)} style={linkStyle}>{v[0]}</Link> : v[0] })()}</td>
                        <td data-l="Price" className="tnum" style={{ textAlign: 'right' }}>{money2(me && priceOk ? price! : v[1])}</td>
                        <td data-l="SKU" className="tnum" style={{ paddingLeft: 24, color: 'var(--c-3d3d3d)' }}>{me ? f.sku : v[2]}</td>
                        <td data-l="In stock" className="tnum" style={{ textAlign: 'right' }}>{me ? stock : v[3]}</td>
                        <td data-m="z" style={{ paddingLeft: 24 }}><span className={me ? 'tagy' : v[4] === 'Active' ? 'chip c-gr' : 'chip c-g'}>{v[4]}</span></td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'flex-start' }}>
              <label className="fld" style={{ flex: '1 1 260px' }}><span className="hint">New colourway</span><input className={varTried && varNameBad ? 'inp bad' : 'inp'} value={varName} onChange={(e) => setVarName(e.target.value)} placeholder="e.g. Charcoal" /></label>
              <button className="btn lg" onClick={addVar} style={{ marginTop: 27 }}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>Add colourway</button>
            </div>
            {varErr && <span className="err">{varNameBad ? 'Name the colourway first.' : 'That colourway already exists.'}</span>}
          </div>

          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="dhead"><div><h2 className="ctitle">Recent orders</h2><p className="csub">The latest orders that include this product.</p></div></div>
            {recent.length === 0
              ? <span className="hint">No orders include this product yet.</span>
              : <div className="scroll">
                <table className="t sm stk" style={{ minWidth: 520 }}>
                  <thead><tr><th scope="col" style={{ width: '18%' }}>Order</th><th scope="col" style={{ width: '32%' }}>Customer</th><th scope="col" style={{ width: '20%' }}>Placed</th><th scope="col" style={{ width: '10%', textAlign: 'right' }}>Qty</th><th scope="col" style={{ width: '20%', textAlign: 'right' }}>Order total</th></tr></thead>
                  <tbody>
                    {recent.map((r) => (
                      <tr key={r.id}>
                        <td data-m="a" className="tnum"><Link to={orderHref(r.id)} style={linkStyle}>{r.id}</Link></td>
                        <td data-m="s">{r.cust ? (r.cust.ix !== undefined ? <Link to={customerHref(r.cust.ix)} style={linkStyle}>{r.cust.name}</Link> : r.cust.name) : '—'}</td>
                        <td data-m="e" className="tnum" style={{ color: 'var(--c-3d3d3d)' }}>{r.when}</td>
                        <td data-l="Qty" className="tnum" style={{ textAlign: 'right' }}>{r.qty}</td>
                        <td data-m="z" className="tnum" style={{ textAlign: 'right' }}>{money2(r.total)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>}
          </div>

          {together.length > 0 && (
            <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div><h2 className="ctitle">Frequently bought with</h2><p className="csub">Products that turn up in the same orders.</p></div>
              <div className="bw">
                {together.map((t) => (
                  <Link key={t.sku} to={productEditHref(t.slug)} className="bw-i">
                    <ProductThumb sku={t.sku} size={44} radius={12} />
                    <span className="bw-n"><span>{t.name}</span><span className="hint">{t.sku}</span></span>
                    <span className="hint tnum">{t.n} {t.n === 1 ? 'order' : 'orders'}</span>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>

        <div style={{ flex: '1 1 340px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <h2 className="ctitle">Status</h2>
            <div className="segl" role="group" aria-label="Status">
              {['Active', 'Draft', 'Archived'].map((o) => (
                <button key={o} className={f.status === o ? 'segb on' : 'segb'} onClick={() => upd('status', o)} aria-pressed={f.status === o}>{o}</button>
              ))}
            </div>
            <span className="hint">{statusHint}</span>
            <div>
              <span className="lab">Sell on</span>
              {Object.keys(f.ch).map((k) => (
                <div className="row-sw" key={k}><span style={{ fontSize: 15 }}>{k}</span><button className={f.ch[k] ? 'swt on' : 'swt'} role="switch" aria-checked={!!f.ch[k]} aria-label={'Sell on ' + k} onClick={() => setF((c) => ({ ...c, ch: { ...c.ch, [k]: !c.ch[k] } }))} /></div>
              ))}
            </div>
          </div>

          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <h2 className="ctitle">Organisation</h2>
            <label className="fld"><span className="lab">Category</span><span className="selw"><select className="inp" value={f.cat} onChange={text('cat')}><option>Textiles</option><option>Candles</option><option>Kitchen &amp; dining</option><option>Ceramics &amp; vases</option><option>Decor</option><option>Gift sets</option></select></span></label>
            <label className="fld"><span className="lab">Maker</span><input className="inp" value={f.vendor} onChange={text('vendor')} /></label>
            <label className="fld"><span className="lab">Shipping weight</span><span style={{ position: 'relative', display: 'block' }}><input className="inp tnum" inputMode="decimal" value={f.weight} onChange={text('weight')} style={{ paddingRight: 44 }} /><span style={{ position: 'absolute', right: 16, top: '50%', transform: 'translateY(-50%)', color: 'var(--c-6b6b6b)' }}>kg</span></span></label>
            <div className="fld"><span className="lab">Collections</span>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {f.tags.map((t) => (
                  <span className="tagc" key={t}>{t}<button onClick={() => setF((c) => ({ ...c, tags: c.tags.filter((x) => x !== t) }))} aria-label={'Remove from ' + t}><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg></button></span>
                ))}
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <input className="inp" aria-label="Add to a collection" value={tagQ} onChange={(e) => setTagQ(e.target.value)} placeholder="Add to a collection" style={{ flex: 1 }} />
                <button className="btn lg" onClick={addTag} disabled={!tagQ.trim()}>Add</button>
              </div>
            </div>
          </div>

          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <h2 className="ctitle">Search preview</h2>
            <div style={{ padding: '16px 18px', borderRadius: 18, background: 'var(--c-fafafa)', display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0 }}>
              <span className="hint tnum" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>hollowpinehome.com › products › {f.handle}</span>
              <span style={{ fontSize: 17, color: 'var(--c-141414)', textDecoration: 'underline', textDecorationColor: 'var(--c-c9c9c9)', textUnderlineOffset: 4 }}>{title + ' – Hollow Pine Home'}</span>
              <span style={{ fontSize: 14, color: 'var(--c-3d3d3d)', lineHeight: 1.45 }}>{seoDesc}</span>
            </div>
            <label className="fld"><span className="lab">Web address</span><input className="inp" value={f.handle} onChange={text('handle')} /><span className="hint">Changing it adds a redirect from the old address.</span></label>
          </div>

          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <h2 className="ctitle" style={{ marginBottom: 8 }}>History</h2>
            {act.map((a, i) => (
              <div key={i} className="stg" style={{ '--i': i, display: 'grid', gridTemplateColumns: '14px minmax(0, 1fr)', gap: 12, padding: '8px 0' } as CSSProperties}>
                <span className={i === 0 ? 'dt y' : 'dt o'} style={{ marginTop: 6 }} />
                <span style={{ lineHeight: 1.4 }}><span style={{ display: 'block', fontSize: 14.5 }}>{a[1]}</span><span className="hint tnum">{a[0]}</span></span>
              </div>
            ))}
          </div>
        </div>
      </section>
      {toast && <div className="toast" role="status">{toast}<button onClick={() => setToast('')}>Dismiss</button></div>}
    </PageShell>
  )
}
