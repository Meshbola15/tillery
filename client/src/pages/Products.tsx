import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Menu } from '../components/Menu'
import { PageShell } from '../components/PageShell'
import { ProductPeek } from '../components/ProductPeek'
import { ProductThumb } from '../components/ProductThumb'
import { Roll } from '../components/Roll'
import { AddProductModal } from '../components/AddProductModal'
import { productBySku } from '../data/catalog'
import { CATNOTE, CATS, P0, PER_PAGE, type ProductRow } from '../data/pages/products'
import { asset, comma, kfmt, MON, WD } from '../lib/format'
import { columnAt, useFlipRows, useProximity } from '../lib/interact'
import './Products.css'
import { scrollToEl } from '../lib/motion'

const coverOf = (p: ProductRow) => (p[7] ? p[8] / p[7] : null)
const isLow = (p: ProductRow) => {
  const c = coverOf(p)
  return c !== null && c < 14
}
const slugOf = (p: ProductRow) =>
  productBySku(p[0])?.slug ?? p[1].toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')

const coverInfo = (p: ProductRow): [string, string] => {
  if (p[12] === 'Draft') return ['Draft', 'chip c-g']
  const c = coverOf(p)
  const days = Math.floor(c as number)
  if (c === null) return ['No sales yet', 'chip c-g']
  if (c < 14) {
    const inbDay = p[9] ? parseInt(p[9].split(' on ')[1], 10) : 0
    const outDay = 13 + days
    if (inbDay && inbDay <= outDay) return [days + ' days, covered', 'chip c-g']
    return [days + ' days', days < 7 || inbDay ? 'chip c-p' : 'chip c-pl']
  }
  return [c >= 56 ? '8+ weeks' : Math.floor(c / 7) + ' weeks', '']
}

type SortKey = 'units' | 'net' | 'margin' | 'stock' | 'ret'
const keyOf: Record<SortKey, (p: ProductRow) => number> = {
  units: (p) => p[5],
  net: (p) => p[6],
  margin: (p) => 1 - p[4] / p[3],
  stock: (p) => p[8],
  ret: (p) => p[10],
}
const HEADS: [SortKey, string][] = [['units', 'Units'], ['net', 'Net sales'], ['margin', 'Margin'], ['stock', 'In stock'], ['ret', 'Returns']]
const TABS: [string, string][] = [['all', 'All'], ['low', 'Under 14 days'], ['draft', 'Drafts']]
const EMPTY30 = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]

const peekOf = (p: ProductRow) => {
  const img = productBySku(p[0])?.image
  return img ? asset(img) : undefined
}
/** Day `i` of the 30-day window, which starts on 13 November. */
const dayOf = (i: number) => {
  const d = new Date(2026, 10, 13 + i)
  return WD[d.getDay()] + ' ' + d.getDate() + ' ' + MON[d.getMonth()]
}
/** The photo drifts towards the cursor inside its tile. */
const drift = (e: PointerEvent<HTMLElement>) => {
  if (e.pointerType === 'touch') return
  const r = e.currentTarget.getBoundingClientRect()
  e.currentTarget.style.setProperty('--mx', ((e.clientX - r.left) / r.width - 0.5).toFixed(3))
  e.currentTarget.style.setProperty('--my', ((e.clientY - r.top) / r.height - 0.5).toFixed(3))
}

export default function Products() {
  const [cat, setCat] = useState<string | null>(null)
  const [tab, setTab] = useState('all')
  const [q, setQ] = useState('')
  const [sort, setSort] = useState<SortKey>('net')
  const [dir, setDir] = useState(-1)
  const [pageRaw, setPage] = useState(0)
  const [sel, setSel] = useState('WT-MOSS-01')
  const [po, setPo] = useState<Record<string, boolean>>({})
  const [added, setAdded] = useState<ProductRow[]>([])
  const [modal, setModal] = useState(false)
  const [toast, setToast] = useState('')
  const [params, setParams] = useSearchParams()
  const detailRef = useRef<HTMLElement>(null)
  const [view, setView] = useState<'photos' | 'list'>('photos')
  // What the cursor is over. A hover previews; a click keeps.
  const [hoverCat, setHoverCat] = useState<string | null>(null)
  const [hoverDay, setHoverDay] = useState<number | null>(null)
  const listRef = useRef<HTMLTableSectionElement>(null)
  const tilesRef = useRef<HTMLDivElement>(null)
  const daysRef = useRef<HTMLDivElement>(null)
  useProximity(daysRef, '.db', 130, 'x')
  const wanted = params.get('sku')

  const P = P0.concat(added)
  const active = P.filter((p) => p[12] === 'Active')
  const totNet = active.reduce((a, p) => a + p[6], 0)
  const totUnits = active.reduce((a, p) => a + p[5], 0)
  const totCogs = active.reduce((a, p) => a + p[5] * p[4], 0)
  const stockCost = P.reduce((a, p) => a + p[8] * p[4], 0)
  const low = active.filter(isLow)
  const storeKpis = [
    { label: 'Net sales', pre: '$', value: kfmt(totNet), post: '', chip: '+41.1%', cCls: 'delta dg', note: 'vs $142.9k in the 30 days before' },
    { label: 'Units sold', pre: '', value: comma(totUnits), post: '', chip: (totUnits / 5009).toFixed(2) + ' / order', cCls: 'delta dn', note: 'Across 5,009 orders' },
    { label: 'Gross margin', pre: '', value: ((1 - totCogs / totNet) * 100).toFixed(1), post: '%', chip: '−2.4 pts', cCls: 'delta dr', note: 'Black Friday discounts pulled it down' },
    { label: 'Stock at cost', pre: '$', value: kfmt(stockCost), post: '', chip: low.length + ' under 14 days', cCls: 'delta dr', note: 'Lasts ' + Math.round(stockCost / (totCogs / 30)) + ' days at the current sales rate' },
  ]
  const catStats = CATS.map((c) => {
    const ps = active.filter((p) => p[2] === c)
    const net = ps.reduce((a, p) => a + p[6], 0)
    const units = ps.reduce((a, p) => a + p[5], 0)
    const cogs = ps.reduce((a, p) => a + p[5] * p[4], 0)
    const best = ps.slice().sort((a, b) => b[6] - a[6])[0]
    return { name: c, net, units, margin: 1 - cogs / net, best, stock: P.filter((p) => p[2] === c).reduce((a, p) => a + p[8] * p[4], 0) }
  })
  const maxNet = Math.max(...catStats.map((c) => c.net))
  const csel = catStats.filter((c) => c.name === (hoverCat ?? cat))[0]
  // With a category under the cursor, or picked, the headlines show that category.
  const storeMargin = 1 - totCogs / totNet
  const pts = csel ? (csel.margin - storeMargin) * 100 : 0
  const kpis = csel
    ? [
        { label: 'Net sales', pre: '$', value: kfmt(csel.net), post: '', chip: ((csel.net / totNet) * 100).toFixed(0) + '% of store', cCls: 'delta dn', note: csel.name },
        { label: 'Units sold', pre: '', value: comma(csel.units), post: '', chip: ((csel.units / totUnits) * 100).toFixed(0) + '% of store', cCls: 'delta dn', note: csel.name },
        { label: 'Gross margin', pre: '', value: (csel.margin * 100).toFixed(1), post: '%', chip: (pts < 0 ? '−' : '+') + Math.abs(pts).toFixed(1) + ' pts', cCls: pts < -0.05 ? 'delta dr' : pts > 0.05 ? 'delta dg' : 'delta dn', note: csel.name + ', against the store' },
        { label: 'Stock at cost', pre: '$', value: kfmt(csel.stock), post: '', chip: ((csel.stock / stockCost) * 100).toFixed(0) + '% of store', cCls: 'delta dn', note: csel.name + ' · lasts ' + Math.round(csel.stock / ((csel.net * (1 - csel.margin)) / 30)) + ' days' },
      ]
    : storeKpis
  const cs = csel
    ? { name: csel.name, units: comma(csel.units), avg: '$' + (csel.net / csel.units).toFixed(2), stock: '$' + kfmt(csel.stock), best: csel.best[1] + ' · $' + kfmt(csel.best[6]), why: CATNOTE[csel.name] }
    : {
        name: 'All categories', units: comma(totUnits), avg: '$' + (totNet / totUnits).toFixed(2), stock: '$' + kfmt(stockCost),
        best: 'Soy candle, cedar & fig · $' + kfmt(P.filter((p) => p[0] === 'SC-CEDAR-8')[0][6]),
        why: 'Candles and textiles bring in half of sales. ' + low.length + ' products have under two weeks of stock, and all of them are gift lines that peak before 22 December.',
      }

  const inTab = (p: ProductRow, t: string) => {
    if (t === 'low') return p[12] === 'Active' && isLow(p)
    if (t === 'draft') return p[12] === 'Draft'
    return true
  }
  const ql = q.toLowerCase().trim()
  const list = P.filter((p) => inTab(p, tab) && (!cat || p[2] === cat) && (!ql || (p[1] + ' ' + p[0]).toLowerCase().indexOf(ql) >= 0))
  list.sort((a, b) => (keyOf[sort](a) - keyOf[sort](b)) * dir)
  const pageCount = Math.max(1, Math.ceil(list.length / PER_PAGE))
  const page = Math.min(pageRaw, pageCount - 1)
  const pageRows = list.slice(page * PER_PAGE, page * PER_PAGE + PER_PAGE)

  const rowsKey = pageRows.map((p) => p[0]).join()
  useFlipRows(listRef, rowsKey, !!q)
  useFlipRows(tilesRef, rowsKey, !!q)

  // ?sku= selects a product from outside (a link); clicks set sel and the URL together.
  const [seen, setSeen] = useState<string | null>(null)
  const [scrollKey, setScrollKey] = useState(0)
  if (wanted !== seen) {
    setSeen(wanted)
    const t = wanted && wanted !== sel ? P.find((p) => p[0] === wanted) : undefined
    if (t) {
      const ordered = P.slice().sort((a, b) => (keyOf[sort](a) - keyOf[sort](b)) * dir)
      setSel(t[0]); setTab('all'); setCat(null); setQ('')
      setPage(Math.floor(Math.max(0, ordered.indexOf(t)) / PER_PAGE))
      setScrollKey((k) => k + 1)
    }
  }
  useEffect(() => {
    if (scrollKey) scrollToEl(detailRef.current, 'center')
  }, [scrollKey])
  const pick = (sku: string) => { setSel(sku); setParams({ sku }, { replace: true }) }

  const s = P.filter((p) => p[0] === sel)[0]
  const ci = coverInfo(s)
  const mx = Math.max(...s[11]) || 1
  const cov = coverOf(s)
  const ordered = !!po[s[0]]
  const gen =
    s[12] === 'Draft'
      ? ''
      : !s[7]
        ? 'No sales yet, so cover and returns start counting from the first order. ' + s[8] + ' units on the shelf.'
        : 'Sells about ' + s[7] + ' a day, so stock lasts until about ' + (() => { const d = new Date(2026, 11, 13 + Math.floor(cov as number)); return d.getDate() + ' ' + MON[d.getMonth()] })() + '. ' + (s[10] > 3.5 ? 'Returns are above the 2.1% store average.' : 'Returns are in line with the store average.')
  const canOrder = s[12] === 'Active' && isLow(s) && !(s[9] && parseInt(s[9].split(' on ')[1], 10) <= 13 + Math.floor(cov as number))

  const onDone = (r: { name: string; cat: string; sku: string; price: number; cost: number; stock: number; status: string }) => {
    const row: ProductRow = [r.sku, r.name, r.cat, r.price, r.cost, 0, 0, 0, r.stock, '', 0, EMPTY30.slice(), r.status, 'Added today by Jordan Reyes. No sales yet, so cover and returns start counting from the first order. Add photos and a description in the editor.']
    setAdded((a) => a.concat([row]))
    setModal(false)
    setSel(r.sku)
    setQ(r.sku)
    setCat(null)
    setTab('all')
    setPage(0)
    setToast(r.name + ' added as ' + (r.status === 'Active' ? 'an active' : 'a draft') + ' product')
  }

  return (
    <PageShell scope="pg-products" title="Products">
      <section className="ph">
        <div style={{ minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 15, color: 'var(--c-6b6b6b)' }}><Link to="/" style={{ color: 'var(--c-6b6b6b)' }}>Hollow Pine Home</Link><span aria-hidden="true">/</span><span>Products</span></div>
          <h1 style={{ margin: '8px 0 0', fontSize: 52, fontWeight: 400, letterSpacing: '-0.035em', lineHeight: 1.05 }}><span className="rw"><span>Products</span></span></h1>
          <p style={{ margin: '8px 0 0', fontSize: 16, color: 'var(--c-3d3d3d)' }}>31 products in 6 categories · sales are for the last 30 days, 13 Nov – 12 Dec</p>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
          <Link className="pillbox" to="/">Back to overview</Link>
          <button className="pillbox" style={{ background: 'var(--c-141414)', color: 'var(--c-ffffff)' }} onClick={() => setModal(true)}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>Add product
          </button>
        </div>
      </section>

      <section aria-label="Key figures" className="kgrid">
        {kpis.map((k) => (
          <div className="card kcard" key={k.label}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}><span style={{ fontSize: 16, whiteSpace: 'nowrap' }}>{k.label}</span><span className={k.cCls} style={{ marginLeft: 'auto' }}>{k.chip}</span></div>
            <div>
              <div className="big"><span className="cur">{k.pre}</span><Roll value={k.value} /><span className="unit">{k.post}</span></div>
              <div style={{ marginTop: 12, fontSize: 13.5, color: 'var(--c-6b6b6b)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{k.note}</div>
            </div>
          </div>
        ))}
      </section>

      <section className="card">
        <div className="dhead" style={{ alignItems: 'flex-start' }}>
          <div>
            <h2 className="ctitle">Sales by category</h2>
            <p className="csub">Move over a category to see its figures. Pick one to filter the products below.</p>
          </div>
          <button className="btn" onClick={() => { setCat(null); setPage(0) }} disabled={!cat}>Show all categories</button>
        </div>
        <div className="scroll" style={{ marginTop: 18 }}>
          <div className="cats" style={{ minWidth: 640 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }} role="group" aria-label="Categories" onPointerLeave={() => setHoverCat(null)}>
              {catStats.map((c, ci) => {
                const on = cat === c.name
                return (
                  <button key={c.name} className={hoverCat === c.name ? 'catrow hov' : 'catrow'} onPointerEnter={(e) => { if (e.pointerType !== 'touch') setHoverCat(c.name) }} onClick={() => { setCat(on ? null : c.name); setPage(0) }} aria-pressed={on} style={{ display: 'grid', gridTemplateColumns: '170px minmax(0, 1fr) 90px 70px 90px', alignItems: 'center', gap: 18, height: 52, padding: '0 14px', border: 0, borderRadius: 16, background: on ? 'var(--accent-wash)' : 'var(--c-fafafa)', cursor: 'pointer', font: 'inherit', color: 'var(--c-141414)', textAlign: 'left' }}>
                    <span style={{ fontSize: 15.5, fontWeight: on ? '500' : '400', whiteSpace: 'nowrap' }}>{c.name}</span>
                    <span style={{ height: 26, display: 'flex', alignItems: 'center' }}><span className="catbar" style={{ '--i': ci, height: 26, width: ((c.net / maxNet) * 100).toFixed(1) + '%', borderRadius: 999, background: on || hoverCat === c.name ? 'var(--c-141414)' : 'repeating-linear-gradient(135deg,var(--c-d9d9d9) 0 2px,var(--c-f2f2f2) 2px 6px)' } as CSSProperties} /></span>
                    <span className="tnum" style={{ textAlign: 'right', fontSize: 15 }}>{'$' + kfmt(c.net)}</span>
                    <span className="tnum" style={{ textAlign: 'right', fontSize: 14, color: 'var(--c-3d3d3d)' }}>{((c.net / totNet) * 100).toFixed(0) + '%'}</span>
                    <span className="tnum" style={{ textAlign: 'right', fontSize: 14, color: 'var(--c-3d3d3d)' }}>{(c.margin * 100).toFixed(1) + '%'}</span>
                  </button>
                )
              })}
            </div>
            <div className="catkey" style={{ display: 'grid', gridTemplateColumns: '170px minmax(0, 1fr) 90px 70px 90px', gap: 18, padding: '6px 14px 0', fontSize: 12.5, color: 'var(--c-6b6b6b)' }} aria-hidden="true"><span></span><span></span><span style={{ textAlign: 'right' }}>Net sales</span><span style={{ textAlign: 'right' }}>Share</span><span style={{ textAlign: 'right' }}>Margin</span></div>
          </div>
        </div>
        <div className="facts" style={{ marginTop: 18 }}>
          <div className="fact"><span className="flab">Showing</span><span className="fval">{cs.name}</span></div>
          <div className="fact"><span className="flab">Units sold</span><span className="fval"><Roll value={cs.units} /></span></div>
          <div className="fact"><span className="flab">Avg. price paid</span><span className="fval"><Roll value={cs.avg} /></span></div>
          <div className="fact"><span className="flab">Stock at cost</span><span className="fval"><Roll value={cs.stock} /></span></div>
          <div className="fact" style={{ gridColumn: 'span 2' }}><span className="flab">Best seller</span><span className="fval">{cs.best}</span></div>
        </div>
        <p className="why cwhy"><b>Why:</b> {cs.why}</p>
      </section>

      <section className="card">
        <div className="dhead" style={{ alignItems: 'flex-start' }}>
          <div>
            <h2 className="ctitle">{cat ? cat : 'All products'}</h2>
            <p className="csub">Cover is how long stock lasts at the last 7 days' sales rate. Only cover under two weeks is flagged.</p>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10, minWidth: 0, maxWidth: '100%' }}>
            <div className="segl" role="group" aria-label="View">
              <button className={view === 'photos' ? 'segb on' : 'segb'} aria-pressed={view === 'photos'} onClick={() => setView('photos')}>Photos</button>
              <button className={view === 'list' ? 'segb on' : 'segb'} aria-pressed={view === 'list'} onClick={() => setView('list')}>List</button>
            </div>
            {view === 'photos' && (
              <Menu
                className="btn sortb"
                label={'Sort by ' + HEADS.find((h) => h[0] === sort)?.[1]}
                note="Highest first"
                items={HEADS.map((h) => ({ label: h[1], checked: sort === h[0], onSelect: () => { setSort(h[0]); setDir(-1); setPage(0) } }))}
              >{HEADS.find((h) => h[0] === sort)?.[1]}<span className={dir > 0 ? 'sc up' : 'sc'}></span></Menu>
            )}
            <div className="segl" role="tablist" aria-label="Product filter">
              {TABS.map((t) => {
                const n = P.filter((p) => inTab(p, t[0]) && (!cat || p[2] === cat)).length
                const on = tab === t[0]
                return (
                  <button key={t[0]} className={on ? 'segb on' : 'segb'} onClick={() => { setTab(t[0]); setPage(0) }} role="tab" aria-selected={on}>{t[1]}<span className={t[0] === 'low' && n && !on ? 'cnt warn' : 'cnt'}>{n}</span></button>
                )
              })}
            </div>
            <div className="srch">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--c-6b6b6b)" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5" /><path d="M16 16l4 4" /></svg>
              <input type="search" aria-label="Search products" placeholder="Product name or SKU" value={q} onChange={(e) => { setQ(e.target.value); setPage(0) }} />
            </div>
          </div>
        </div>
        {view === 'photos' && (
          <div className="tiles" ref={tilesRef}>
            {pageRows.map((p) => {
              const on = p[0] === sel
              const c = coverInfo(p)
              const hi = Math.max(...p[11]) || 1
              return (
                <button key={p[0]} data-id={p[0]} className={on ? 'tile on' : 'tile'} aria-pressed={on} onPointerMove={drift} onClick={() => { pick(p[0]); scrollToEl(detailRef.current, 'center') }}>
                  <span className="tile-ph">
                    <ProductThumb sku={p[0]} name={p[1]} style={{ width: '100%', height: '100%', borderRadius: 0, fontSize: 34 }} />
                    {c[1] && <span className={c[1] + ' tile-chip'}>{c[0]}</span>}
                    <span className="tile-spark" aria-hidden="true">
                      {p[11].map((u, i) => <span key={i} style={{ height: ((u / hi) * 100).toFixed(0) + '%', '--i': i } as CSSProperties}></span>)}
                    </span>
                  </span>
                  <span className="tile-t"><span className="tile-n">{p[1]}</span><span className="tnum">{'$' + p[3]}</span></span>
                  <span className="tile-s tnum">{p[5] ? comma(p[5]) + ' sold · $' + comma(p[6]) : 'No sales yet'}</span>
                </button>
              )
            })}
          </div>
        )}
        {view === 'photos' && pageRows.length === 0 && (
          <div className="empty"><span style={{ fontSize: 16 }}>No products match</span><span style={{ fontSize: 14.5, color: 'var(--c-6b6b6b)' }}>Try a shorter name or a SKU such as WT-MOSS-01.</span></div>
        )}
        {view === 'list' && <div className="scroll" style={{ marginTop: 14 }}>
          <table className="t stk" style={{ minWidth: 1080 }}>
            <thead>
              <tr>
                <th scope="col" style={{ width: '25%' }}>Product</th>
                <th scope="col" style={{ width: '8%', textAlign: 'right' }}>Price</th>
                {HEADS.map((h) => {
                  const on = sort === h[0]
                  return (
                    <th key={h[0]} scope="col" style={{ textAlign: 'right' }}>
                      <button className={on ? 'thb on' : 'thb'} onClick={() => { setSort(h[0]); setDir(on ? -dir : -1); setPage(0) }} aria-label={'Sort by ' + h[1]}>{h[1]}<span className={on ? (dir > 0 ? 'sc up' : 'sc') : 'sc'}></span></button>
                    </th>
                  )
                })}
                <th scope="col" style={{ width: '12%', paddingLeft: 24 }}>Cover</th>
                <th scope="col" style={{ width: '13%', paddingLeft: 20 }}>Daily units, 30 days</th>
              </tr>
            </thead>
            <tbody ref={listRef}>
              {pageRows.map((p, ri) => {
                const on = p[0] === sel
                const m = Math.max(...p[11]) || 1
                const c = coverInfo(p)
                return (
                  <tr key={p[0]} data-id={p[0]} className={on ? 'on' : ''}>
                    <td data-m="a" data-peek={peekOf(p)}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                        <ProductThumb sku={p[0]} name={p[1]} size={38} radius={12} />
                        <span style={{ minWidth: 0, lineHeight: 1.25 }}>
                          <button className="idb" onClick={() => pick(p[0])} aria-pressed={on} style={{ display: 'block', maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p[1]}</button>
                          <span className="sub2">{p[0]} · {p[2]}</span>
                        </span>
                      </div>
                    </td>
                    <td data-l="Price" className="tnum" style={{ textAlign: 'right' }}>{'$' + p[3]}</td>
                    <td data-l="Units" className="tnum" style={{ textAlign: 'right' }}>{comma(p[5])}</td>
                    <td data-l="Net sales" className="tnum" style={{ textAlign: 'right' }}>{p[6] ? '$' + comma(p[6]) : '—'}</td>
                    <td data-l="Margin" className="tnum" style={{ textAlign: 'right' }}>{((1 - p[4] / p[3]) * 100).toFixed(0) + '%'}</td>
                    <td data-l="In stock" className="tnum" style={{ textAlign: 'right' }}>{comma(p[8])}</td>
                    <td data-l="Returns" className="tnum" style={{ textAlign: 'right' }}>{p[5] ? p[10].toFixed(1) + '%' : '—'}</td>
                    <td data-m="z" style={{ paddingLeft: 24 }}><span className={c[1] || 'tnum'}>{c[0]}</span></td>
                    <td data-m="f" style={{ paddingLeft: 20 }}>
                      <div className="spark" style={{ '--i': ri } as CSSProperties} role="img" aria-label={comma(p[5]) + ' units over 30 days'}>
                        {p[11].map((u, i) => <span key={i} className={i === p[11].length - 1 ? 'l' : ''} style={{ height: ((u / m) * 100).toFixed(0) + '%' }}></span>)}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          {pageRows.length === 0 && (
            <div className="empty"><span style={{ fontSize: 16 }}>No products match</span><span style={{ fontSize: 14.5, color: 'var(--c-6b6b6b)' }}>Try a shorter name or a SKU such as WT-MOSS-01.</span></div>
          )}
        </div>}
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginTop: 16 }}>
          <span className="tnum" style={{ fontSize: 14.5, color: 'var(--c-6b6b6b)' }}>{list.length ? 'Showing ' + (page * PER_PAGE + 1) + '–' + (page * PER_PAGE + pageRows.length) + ' of ' + list.length : ''}</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button className="pg" onClick={() => setPage(Math.max(0, Math.min(pageCount - 1, page - 1)))} disabled={page === 0}><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6" /></svg>Prev</button>
            <span className="tnum" style={{ fontSize: 14.5 }}>{page + 1} of {pageCount}</span>
            <button className="pg" onClick={() => setPage(Math.max(0, Math.min(pageCount - 1, page + 1)))} disabled={page >= pageCount - 1}>Next<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg></button>
          </div>
        </div>
      </section>

      <section className="card" aria-live="polite" ref={detailRef}>
        <div className="dhead">
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
            <div><h2 className="ctitle">{s[1]}</h2><p className="csub" style={{ marginTop: 2 }}>{s[0]} · {s[2]}</p></div>
            <span className={ci[1] || 'chip c-g'}>{s[12] === 'Draft' ? 'Draft' : cov === null ? 'No sales yet' : 'Cover ' + ci[0]}</span>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {canOrder && <button className="btn solid" onClick={() => setPo((m) => ({ ...m, [s[0]]: !m[s[0]] }))}>{ordered ? 'Purchase order drafted' : 'Draft a reorder'}</button>}
            <Link className="btn" to={'/products/' + slugOf(s)}>Edit product</Link>
          </div>
        </div>
        <div className="pdetail">
        <span className="dphoto"><ProductThumb key={s[0]} sku={s[0]} name={s[1]} size={168} radius={0} style={{ fontSize: 34 }} /></span>
        <div className="facts">
          <div className="fact"><span className="flab">Price</span><span className="fval"><Roll value={'$' + s[3].toFixed(2)} /></span></div>
          <div className="fact"><span className="flab">Unit cost</span><span className="fval"><Roll value={'$' + s[4].toFixed(2)} /></span></div>
          <div className="fact"><span className="flab">Margin</span><span className="fval"><Roll value={((1 - s[4] / s[3]) * 100).toFixed(1) + '%'} /></span></div>
          <div className="fact"><span className="flab">Units, 30 days</span><span className="fval"><Roll value={comma(s[5])} /></span></div>
          <div className="fact"><span className="flab">Net sales, 30 days</span><span className="fval"><Roll value={s[6] ? '$' + comma(s[6]) : '—'} /></span></div>
          <div className="fact"><span className="flab">Returns</span><span className="fval" style={{ color: s[10] > 3.5 ? 'var(--c-b8154f)' : 'var(--c-141414)' }}><Roll value={s[5] ? s[10].toFixed(1) + '%' : '—'} /></span></div>
          <div className="fact"><span className="flab">In stock</span><span className="fval"><Roll value={comma(s[8]) + ' units'} /></span></div>
          <div className="fact"><span className="flab">Inbound</span><span className="fval">{s[9] || 'None booked'}</span></div>
        </div>
        </div>
        <div style={{ marginTop: 22 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13.5, color: 'var(--c-6b6b6b)', marginBottom: 10 }}><span>Units sold per day</span>
            <span className="tnum" aria-hidden="true">{hoverDay === null ? <>Peak <Roll value={Math.max(...s[11])} /> units</> : <>{dayOf(hoverDay)} · <Roll value={s[11][hoverDay]} /> units</>}</span></div>
          <div
            ref={daysRef}
            className="dbars"
            onPointerMove={(e) => setHoverDay(columnAt(e, s[11].length))}
            onPointerLeave={() => setHoverDay(null)}
            style={{ display: 'flex', alignItems: 'flex-end', gap: 6, height: 120 }}
            role="img" aria-label={'Units sold per day over 30 days, peak ' + mx}>
            {s[11].map((u, i) => (
              <span key={i} className={hoverDay === i ? 'db hov' : 'db'} style={{ '--i': i, flex: 1, minWidth: 3, height: Math.max(3, (u / mx) * 100).toFixed(0) + '%', borderRadius: 6, background: i === s[11].length - 1 ? 'var(--c-141414)' : i === 14 ? 'var(--c-8e8e8e)' : 'var(--c-d4d4d4)' } as CSSProperties}></span>
            ))}
          </div>
          <div className="tnum" style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8, fontSize: 12.5, color: 'var(--c-6b6b6b)' }}><span>13 Nov</span><span>27 Nov, Black Friday</span><span>12 Dec</span></div>
        </div>
        <p className="why"><b>Why:</b> {s[13] || gen}</p>
      </section>

      <ProductPeek />
      {modal && <AddProductModal skus={P.map((p) => p[0])} onDone={onDone} onClose={() => setModal(false)} />}
      {toast && <div className="toast" role="status">{toast}<button onClick={() => setToast('')}>Dismiss</button></div>}
    </PageShell>
  )
}
