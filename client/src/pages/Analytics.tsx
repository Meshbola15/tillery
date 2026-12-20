import { useRef, useState, type CSSProperties } from 'react'
import { Link } from 'react-router'
import { PageShell } from '../components/PageShell'
import { Roll } from '../components/Roll'
import { comma, kfmt } from '../lib/format'
import { useProximity } from '../lib/interact'
import { ProductThumb } from '../components/ProductThumb'
import { productHrefFor } from '../lib/links'
import { D, FUN, TB, TD, DAYS, DAYL } from '../data/pages/analytics'
import './Analytics.css'

const pct1 = (a: number, b: number) => ((a / b) * 100).toFixed(1) + '%'
const HATCH = 'repeating-linear-gradient(135deg,var(--c-dcdcdc) 0 2px,var(--c-f3f3f3) 2px 6px)'
const sv = (o: Record<string, string | number>) => o as CSSProperties
const two = (n: number) => (n < 10 ? '0' : '') + n

const KPIS = [
  { label: 'Orders', value: comma(D.ord30), post: '', chip: '+40.4%', cCls: 'delta dg', note: 'vs 3,567 in the 30 days before' },
  { label: 'Conversion', value: '3.45', post: '%', chip: '+0.13 pts', cCls: 'delta dg', note: '145,171 visits to the store' },
  { label: 'Median time to buy', value: '18', post: ' min', chip: '−3 min', cCls: 'delta dg', note: 'From first add to cart to payment' },
  { label: 'Carts not bought', value: '65.1', post: '%', chip: '412 won back', cCls: 'delta dn', note: 'Of 14,370 carts, by the cart emails' },
]
const DEVS: [string, string][] = [['all', 'All'], ['mob', 'Mobile'], ['desk', 'Desktop'], ['tab', 'Tablet']]
const SEGS: [string, string][] = [['all', 'All buyers'], ['newc', 'New'], ['ret', 'Returning']]
const STEPS = ['Added to cart', 'Started checkout', 'Entered delivery', 'Paid']
const TBANDS = [{ n: 5, label: 'Same visit' }, { n: 1, label: 'Same day' }, { n: 3, label: 'Came back later' }]

const PLink = ({ name }: { name: string }) => {
  const h = productHrefFor(name)
  return h ? <Link className="plink" to={h}>{name}</Link> : <>{name}</>
}

const ord = (n: number) => {
  const t = n % 100
  if (t >= 11 && t <= 13) return n + 'th'
  return n + (['th', 'st', 'nd', 'rd'][n % 10] || 'th')
}

export default function Analytics() {
  const barsRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<HTMLDivElement>(null)
  const heatRef = useRef<HTMLDivElement>(null)
  useProximity(barsRef, '.tb-bar', 170, 'x')
  useProximity(mapRef, '.us-tile', 120)
  useProximity(heatRef, '.hm-dot', 96)
  const [dev, setDev] = useState('all')
  const [seg, setSeg] = useState('all')
  const [bucket, setBucket] = useState(1)
  const [st, setSt] = useState('CA')

  // funnel
  const F = FUN[dev]
  const drops = F.f.slice(1).map((v, i) => 1 - v / F.f[i])
  const worst = drops.indexOf(Math.max(...drops))
  const funnel = STEPS.map((label, i) => {
    const last = i === 3
    const n = F.f[i]
    const w = n / F.f[0]
    return {
      label, sub: i === 0 ? pct1(n, F.s) + ' of visits' : pct1(n, F.f[0]) + ' of carts', n: comma(n),
      w: (w * 100).toFixed(1) + '%', pct: Math.round(w * 100) + '%',
      bg: last ? 'var(--c-141414)' : HATCH, fg: last ? 'var(--c-ffffff)' : 'var(--c-141414)',
      hasDrop: i < 3, drop: '−' + comma(n - F.f[i + 1]) + ' dropped here, ' + Math.round(drops[i] * 100) + '%',
      dropCls: i === worst ? 'chip c-pl' : 'chip c-g',
    }
  })
  const fx = {
    sessions: comma(F.s), atc: pct1(F.f[0], F.s), conv: ((F.f[3] / F.s) * 100).toFixed(2) + '%',
    share: Math.round((F.f[3] / 5009) * 100) + '% of orders',
    rec: dev === 'all' ? '412 orders · $17.9k' : dev === 'mob' ? '251 orders' : dev === 'desk' ? '148 orders' : '13 orders',
    why: F.why,
  }

  // time
  const T = TD[seg]
  const mx = Math.max(...T.d)
  const b = Math.min(bucket, 8)
  const tbars = T.d.map((v, i) => {
    const on = i === b
    const hP = (v / mx) * 100
    return {
      label: TB[i], on, h: Math.max(2, hP).toFixed(1) + '%', bg: on ? 'var(--c-141414)' : HATCH,
      tip: v + '% · ' + comma(Math.round((v / 100) * (seg === 'all' ? 5009 : seg === 'newc' ? 3306 : 1703))) + ' orders',
      tipTop: (100 - hP).toFixed(1) + '%', xc: on ? 'var(--c-141414)' : 'var(--c-6b6b6b)', aria: TB[i] + ', ' + v + ' percent of orders',
    }
  })
  const same = T.d[0] + T.d[1] + T.d[2] + T.d[3] + T.d[4]
  const tx = { median: T.median, same: same + '%', day: T.d[6] + T.d[7] + T.d[8] + '%', first: T.first[0] + '%', many: T.first[3] + '%', why: T.why }

  // where
  const R = D.rows
  const us = R.filter((r) => r[3] < 9)
  const cn = R.filter((r) => r[3] === 9)
  const maxO = Math.max(...us.map((r) => r[4]))
  const tile = (r: (typeof R)[number]) => {
    const on = r[0] === st
    const t = Math.sqrt(r[4] / maxO)
    return {
      code: r[0], col: r[2] + 1, row: r[3] + 1, on,
      bg: on ? 'var(--accent)' : 'color-mix(in srgb, var(--c-141414) ' + Math.round(t * 100) + '%, var(--c-e6e6e6))',
      fg: on ? 'var(--c-141414)' : t > 0.45 ? 'var(--c-ffffff)' : 'var(--c-141414)',
      ring: r[6] > 6 ? 'inset 0 0 0 2px #F0357A' : 'none',
      aria: r[1] + ', ' + comma(r[4]) + ' orders',
    }
  }
  const ranked = us.slice().sort((a, c) => c[4] - a[4])
  const top = ranked.slice(0, 10).map((r) => ({
    code: r[0], name: r[1], on: r[0] === st, orders: comma(r[4]), rev: '$' + kfmt(r[5]), days: r[6].toFixed(1) + ' days',
  }))
  const s = R.filter((r) => r[0] === st)[0]
  const isCa = s[3] === 9
  const rank = isCa ? 0 : ranked.indexOf(s) + 1
  const why = isCa
    ? s[1] + ' is part of Canada, ' + comma(cn.reduce((a, r) => a + r[4], 0)) + ' orders in all. Duties are paid at checkout, so there are no surprise fees on delivery, but parcels take ' + s[6].toFixed(1) + ' days.'
    : s[1] + ' is ' + ord(rank) + ' by orders, with ' + Math.round((s[4] / D.ord30) * 1000) / 10 + '% of the total. Parcels leave the Portland studio and take ' + s[6].toFixed(1) + ' days on average.' +
      (s[6] > 6 ? ' That is slower than the 5-day promise, so checkout suggests express delivery here.' : s[6] < 2.5 ? ' Close to the studio, so most arrive within two days.' : '')
  const sx = { name: s[1], orders: comma(s[4]), rev: '$' + comma(s[5]), aov: '$' + (s[5] / s[4]).toFixed(2), days: s[6].toFixed(1) + ' days', dColor: s[6] > 6 ? 'var(--c-b8154f)' : 'var(--c-141414)', top: s[7], why }

  // buy
  const buy = D.buy.map((x) => ({ name: x[0], cat: x[1], orders: comma(x[2]), w: ((x[2] / D.buy[0][2]) * 100).toFixed(0) + '%', share: pct1(x[2], D.ord30), q: x[3].toFixed(2), newp: x[4] + '%', net: '$' + comma(x[5]) }))
  const pairs = D.pairs.map((p, i) => {
    const live = i < 2
    return { a: p[0], b: p[1], n: comma(p[2]), lift: p[3].toFixed(1) + '×', status: live ? 'In cart' : 'Not set up', cls: live ? 'chip c-gr' : p[3] >= 4 ? 'chip c-pl' : 'chip c-g' }
  })
  const bk = { one: D.basket[0] + '%', two: D.basket[1] + '%', three: D.basket[2] + '%', ipo: '1.21', aov: '$' + (D.rev30 / D.ord30).toFixed(2) }

  // when
  const H = D.heat
  let hmax = 0
  let peak = [0, 0]
  H.forEach((r, i) => r.forEach((v, h) => { if (v > hmax) { hmax = v; peak = [i, h] } }))
  const dayTot = H.map((r) => r.reduce((a, v) => a + v, 0))
  const hours: string[] = []
  for (let h = 0; h < 24; h++) hours.push(h % 3 === 0 ? two(h) : '·')
  const heat = H.map((r, i) => ({
    day: DAYS[i],
    cells: r.map((v, hh) => {
      const t = v / hmax
      return { s: Math.max(4, Math.round(6 + t * 18)) + 'px', bg: 'color-mix(in srgb, var(--c-141414) ' + Math.round(t * 100) + '%, var(--c-e2e2e2))', t: DAYL[i] + ' ' + two(hh) + ':00 · ' + v + ' orders in 30 days' }
    }),
  }))
  const allT = dayTot.reduce((a, v) => a + v, 0)
  let eve = 0
  H.forEach((r) => { for (let x = 18; x < 23; x++) eve += r[x] })
  const di = dayTot.indexOf(Math.max(...dayTot))
  const qi = dayTot.indexOf(Math.min(...dayTot))
  const wx = {
    peak: DAYL[peak[0]] + ', ' + two(peak[1]) + ':00', day: DAYL[di] + ' · ' + comma(dayTot[di]), quiet: DAYL[qi] + ' · ' + comma(dayTot[qi]),
    evening: Math.round((eve / allT) * 100) + '% of orders',
    why: 'Most buying happens in the evening, with ' + Math.round((eve / allT) * 100) + '% of orders between 18:00 and 23:00. Friday and Saturday look biggest because Black Friday weekend falls in this window; without it, Saturday still leads and Tuesday is quietest. Emails go out at 07:00 but are opened most at 20:00, so try a 19:00 send for the Last order dates email on 15 Dec.',
  }

  const tileStyle = (t: ReturnType<typeof tile>) => ({
    border: 0, borderRadius: 12, background: t.bg, color: t.fg, boxShadow: t.ring, font: 'inherit', fontSize: 12.5, fontWeight: 500, cursor: 'pointer', padding: 0,
  })

  return (
    <PageShell scope="pg-analytics" title="Order analytics">
      <section className="ph">
        <div style={{ minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 15, color: 'var(--c-6b6b6b)' }}>
            <Link to="/" style={{ color: 'var(--c-6b6b6b)' }}>Hollow Pine Home</Link><span aria-hidden="true">/</span>
            <Link to="/orders" style={{ color: 'var(--c-6b6b6b)' }}>Orders</Link><span aria-hidden="true">/</span><span>Analytics</span>
          </div>
          <h1 style={{ margin: '8px 0 0', fontSize: 52, fontWeight: 400, letterSpacing: '-0.035em', lineHeight: 1.05 }}><span className="rw"><span>Order</span></span> <span className="rw"><span style={{ '--i': 1 } as CSSProperties}>analytics</span></span></h1>
          <p style={{ margin: '8px 0 0', fontSize: 16, color: 'var(--c-3d3d3d)' }}>Who buys, where from, what they buy and how long they take to decide</p>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
          <div className="seg" role="group" aria-label="Orders views">
            <Link className="segb" to="/orders" style={{ display: 'inline-flex', alignItems: 'center' }}>Orders</Link>
            <Link className="segb on" to="/orders/analytics" aria-current="page" style={{ display: 'inline-flex', alignItems: 'center' }}>Analytics</Link>
          </div>
          <div className="pillbox" style={{ cursor: 'default' }}><span className="tnum">Last 30 days · 13 Nov – 12 Dec</span></div>
        </div>
      </section>

      <section aria-label="Key figures" className="kgrid">
        {KPIS.map((k) => (
          <div className="card kcard" key={k.label}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}><span style={{ fontSize: 16, whiteSpace: 'nowrap' }}>{k.label}</span><span className={k.cCls} style={{ marginLeft: 'auto' }}>{k.chip}</span></div>
            <div><div className="big">{k.value}<span className="unit">{k.post}</span></div>
              <div style={{ marginTop: 12, fontSize: 13.5, color: 'var(--c-6b6b6b)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{k.note}</div></div>
          </div>
        ))}
      </section>

      <section className="card">
        <div className="dhead" style={{ alignItems: 'flex-start' }}>
          <div><h2 className="ctitle">From cart to paid</h2><p className="csub">Every add to cart in the last 30 days and how far it got. Only the biggest drop is flagged.</p></div>
          <div className="segl" role="group" aria-label="Device">
            {DEVS.map((o) => <button key={o[0]} className={dev === o[0] ? 'segb on' : 'segb'} onClick={() => setDev(o[0])} aria-pressed={dev === o[0]}>{o[1]}</button>)}
          </div>
        </div>
        <div className="scroll" style={{ marginTop: 22 }}><div className="funnel" style={{ minWidth: 640, display: 'flex', flexDirection: 'column', gap: 6 }}>
          {funnel.map((f, fi) => (
            <div key={f.label} style={{ display: 'contents' }}>
              <div className="fn-row" style={{ display: 'grid', gridTemplateColumns: '190px minmax(0, 1fr) 110px', alignItems: 'center', gap: 18, minHeight: 52 }}>
                <span style={{ lineHeight: 1.3 }}><span style={{ display: 'block', fontSize: 15.5 }}>{f.label}</span><span className="hint">{f.sub}</span></span>
                <span style={{ height: 40, display: 'flex', alignItems: 'center' }}><span className="tnum fn-bar" style={{ '--i': fi, height: 40, width: f.w, borderRadius: 14, background: f.bg, display: 'flex', alignItems: 'center', padding: '0 14px', color: f.fg, fontSize: 14, whiteSpace: 'nowrap' } as CSSProperties}>{f.pct}</span></span>
                <span className="tnum" style={{ textAlign: 'right', fontSize: 16 }}>{f.n}</span>
              </div>
              {f.hasDrop && <div className="fn-drop" style={{ paddingLeft: 208, margin: '-2px 0 2px' }}><span key={dev + f.drop} className={f.dropCls + ' xfade'}>{f.drop}</span></div>}
            </div>
          ))}
        </div></div>
        <div className="facts" style={{ marginTop: 18 }}>
          <div className="fact"><span className="flab">Sessions</span><span className="fval"><Roll value={fx.sessions} /></span></div>
          <div className="fact"><span className="flab">Added to cart</span><span className="fval"><Roll value={fx.atc} /></span></div>
          <div className="fact"><span className="flab">Conversion</span><span className="fval"><Roll value={fx.conv} /></span></div>
          <div className="fact"><span className="flab">Share of orders</span><span className="fval"><Roll value={fx.share} /></span></div>
          <div className="fact"><span className="flab">Won back by cart emails</span><span className="fval"><Roll value={fx.rec} /></span></div>
        </div>
        <p className="why"><b>Why:</b> {fx.why}</p>
      </section>

      <section className="card">
        <div className="dhead" style={{ alignItems: 'flex-start' }}>
          <div><h2 className="ctitle">How long they take to buy</h2><p className="csub">Time from the first add to cart to payment. Pick a bar for the exact count.</p></div>
          <div className="segl" role="group" aria-label="Customer type">
            {SEGS.map((o) => <button key={o[0]} className={seg === o[0] ? 'segb on' : 'segb'} onClick={() => setSeg(o[0])} aria-pressed={seg === o[0]}>{o[1]}</button>)}
          </div>
        </div>
        <div ref={barsRef} style={{ position: 'relative', display: 'flex', alignItems: 'flex-end', gap: 12, height: 250, paddingTop: 46, marginTop: 18 }}>
          {tbars.map((x, i) => (
            <button key={x.label} onClick={() => setBucket(i)} aria-pressed={x.on} aria-label={x.aria} style={{ position: 'relative', flex: 1, minWidth: 0, height: '100%', border: 0, padding: 0, background: 'transparent', cursor: 'pointer', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', alignItems: 'center' }}>
              <span className="tb-bar" style={{ '--i': i, width: '100%', maxWidth: 92, height: x.h, borderRadius: 16, background: x.bg } as CSSProperties}></span>
            </button>
          ))}
          <span className="tip tt" style={sv({ '--p': parseFloat(tbars[b].tipTop), '--k': b, '--n': tbars.length })}>{tbars[b].tip}</span>
        </div>
        <div style={{ display: 'flex', gap: 12, marginTop: 10 }} aria-hidden="true">
          {tbars.map((x) => <span key={x.label} className="tb-x" style={{ flex: 1, minWidth: 0, textAlign: 'center', fontSize: 13, color: x.xc, whiteSpace: 'nowrap' }}>{x.label}</span>)}
        </div>
        <div style={{ display: 'flex', gap: 12, marginTop: 4 }} aria-hidden="true">
          {TBANDS.map((t) => <span key={t.label} style={{ flex: t.n, borderTop: '1.5px solid var(--c-e3e3e3)', paddingTop: 6, textAlign: 'center', fontSize: 12.5, color: 'var(--c-6b6b6b)' }}>{t.label}</span>)}
        </div>
        <div className="facts" style={{ marginTop: 18 }}>
          <div className="fact"><span className="flab">Median time</span><span className="fval"><Roll value={tx.median} /></span></div>
          <div className="fact"><span className="flab">Paid in the same visit</span><span className="fval"><Roll value={tx.same} /></span></div>
          <div className="fact"><span className="flab">Took over a day</span><span className="fval"><Roll value={tx.day} /></span></div>
          <div className="fact"><span className="flab">Bought on the first visit</span><span className="fval"><Roll value={tx.first} /></span></div>
          <div className="fact"><span className="flab">Visits before buying, 4+</span><span className="fval"><Roll value={tx.many} /></span></div>
        </div>
        <p className="why"><b>Why:</b> {tx.why}</p>
      </section>

      <section className="card">
        <div className="dhead" style={{ alignItems: 'flex-start' }}>
          <div><h2 className="ctitle">Where buyers are</h2><p className="csub">Orders by delivery state. Darker means more orders. Pick a state on the map or in the list.</p></div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, paddingTop: 4 }}>
            <span className="lg"><span className="sw" style={{ background: 'var(--c-141414)' }}></span>Most orders</span>
            <span className="lg"><span className="sw" style={{ background: 'var(--c-e6e6e6)' }}></span>Fewest</span>
            <span className="lg"><span className="sw" style={{ background: 'var(--c-ffffff)', boxShadow: 'inset 0 0 0 2px #F0357A' }}></span>Delivery over 6 days</span>
          </div>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 28, marginTop: 20, alignItems: 'flex-start' }}>
          <div style={{ flex: '1 1 560px', minWidth: 0 }}>
            <div className="scroll"><div style={{ minWidth: 520 }}>
              <div ref={mapRef} style={{ display: 'grid', gridTemplateColumns: 'repeat(11, minmax(0, 1fr))', gridTemplateRows: 'repeat(8, auto)', gap: 6 }} role="group" aria-label="US states">
                {us.map(tile).map((t) => (
                  <button key={t.code} onClick={() => setSt(t.code)} aria-pressed={t.on} aria-label={t.aria} title={t.aria} className="us-tile" style={{ '--d': Math.min(t.col + t.row, 18), gridColumn: t.col, gridRow: t.row, aspectRatio: '1 / 1', ...tileStyle(t) } as CSSProperties}>{t.code}</button>
                ))}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 16 }}>
                <span className="hint" style={{ width: 70 }}>Canada</span>
                {cn.map(tile).map((t) => (
                  <button key={t.code} onClick={() => setSt(t.code)} aria-pressed={t.on} aria-label={t.aria} title={t.aria} className="us-tile" style={{ '--d': 12, width: 48, height: 48, ...tileStyle(t) } as CSSProperties}>{t.code}</button>
                ))}
              </div>
            </div></div>
          </div>
          <div style={{ flex: '1 1 440px', minWidth: 0 }}>
            <div className="scroll">
              <table className="t sm fit" style={{ minWidth: 420 }}>
                <thead><tr><th scope="col" style={{ width: '40%' }}>Top 10 states</th><th scope="col" style={{ width: '18%', textAlign: 'right' }}>Orders</th><th scope="col" style={{ width: '22%', textAlign: 'right' }}>Revenue</th><th scope="col" style={{ width: '20%', textAlign: 'right' }}>Delivery</th></tr></thead>
                <tbody>
                  {top.map((r) => (
                    <tr key={r.code} className={r.on ? 'on' : ''}><td><button className="idb" onClick={() => setSt(r.code)} aria-pressed={r.on}>{r.name}</button></td><td className="tnum" style={{ textAlign: 'right' }}>{r.orders}</td><td className="tnum" style={{ textAlign: 'right' }}>{r.rev}</td><td className="tnum" style={{ textAlign: 'right' }}>{r.days}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
        <div className="facts" style={{ marginTop: 20 }}>
          <div className="fact"><span className="flab">State</span><span className="fval"><Roll value={sx.name} /></span></div>
          <div className="fact"><span className="flab">Orders</span><span className="fval"><Roll value={sx.orders} /></span></div>
          <div className="fact"><span className="flab">Revenue</span><span className="fval"><Roll value={sx.rev} /></span></div>
          <div className="fact"><span className="flab">Avg. order</span><span className="fval"><Roll value={sx.aov} /></span></div>
          <div className="fact"><span className="flab">Delivery time</span><span className="fval" style={{ color: sx.dColor }}><Roll value={sx.days} /></span></div>
          <div className="fact"><span className="flab">Best seller</span><span className="fval"><PLink name={sx.top} /></span></div>
        </div>
        <p className="why"><b>Why:</b> {sx.why}</p>
      </section>

      <section className="card">
        <div><h2 className="ctitle">What they buy</h2><p className="csub">Products that appear in the most orders, and the pairs people buy together.</p></div>
        <div className="facts" style={{ marginTop: 18 }}>
          <div className="fact"><span className="flab">1 item</span><span className="fval"><Roll value={bk.one} /> of orders</span></div>
          <div className="fact"><span className="flab">2 items</span><span className="fval"><Roll value={bk.two} /> of orders</span></div>
          <div className="fact"><span className="flab">3 or more</span><span className="fval"><Roll value={bk.three} /> of orders</span></div>
          <div className="fact"><span className="flab">Items per order</span><span className="fval"><Roll value={bk.ipo} /></span></div>
          <div className="fact"><span className="flab">Avg. order</span><span className="fval"><Roll value={bk.aov} /></span></div>
        </div>
        <div className="scroll" style={{ marginTop: 10 }}>
          <table className="t stk" style={{ minWidth: 900 }}>
            <thead><tr><th scope="col" style={{ width: '30%' }}>Product</th><th scope="col" style={{ width: '12%', textAlign: 'right' }}>Orders with it</th><th scope="col" style={{ width: '24%', paddingLeft: 24 }}>Share of all orders</th><th scope="col" style={{ width: '10%', textAlign: 'right' }}>Avg. qty</th><th scope="col" style={{ width: '12%', textAlign: 'right' }}>New buyers</th><th scope="col" style={{ width: '12%', textAlign: 'right' }}>Net sales</th></tr></thead>
            <tbody>
              {buy.map((x, bi) => (
                <tr key={x.name}><td data-m="a"><div className="pcell"><ProductThumb name={x.name} size={32} radius={10} /><div style={{ minWidth: 0 }}><span style={{ display: 'block' }}><PLink name={x.name} /></span><span className="sub2">{x.cat}</span></div></div></td><td data-m="h" data-l="Orders with it" className="tnum" style={{ textAlign: 'right' }}>{x.orders}</td>
                  <td data-m="h" data-l="Share" style={{ paddingLeft: 24 }}><div style={{ display: 'flex', alignItems: 'center', gap: 10 }}><span className="share"><span style={{ '--i': bi, width: x.w } as CSSProperties}></span></span><span className="tnum" style={{ width: 40, fontSize: 13.5, color: 'var(--c-3d3d3d)' }}>{x.share}</span></div></td>
                  <td data-m="h" data-l="Avg. qty" className="tnum" style={{ textAlign: 'right' }}>{x.q}</td><td data-m="h" data-l="New buyers" className="tnum" style={{ textAlign: 'right' }}>{x.newp}</td><td data-m="z" className="tnum" style={{ textAlign: 'right' }}>{x.net}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
        <h3 style={{ margin: '26px 0 0', fontSize: 17, fontWeight: 500 }}>Bought together</h3>
        <p className="csub">Lift is how much more often the pair appears than chance would predict.</p>
        <div className="scroll" style={{ marginTop: 8 }}>
          <table className="t sm stk" style={{ minWidth: 760 }}>
            <thead><tr><th scope="col" style={{ width: '58%' }}>Pair</th><th scope="col" style={{ width: '14%', textAlign: 'right' }}>Orders</th><th scope="col" style={{ width: '12%', textAlign: 'right' }}>Lift</th><th scope="col" style={{ width: '16%', textAlign: 'right' }}>Cross-sell</th></tr></thead>
            <tbody>
              {pairs.map((p) => (
                <tr key={p.a + p.b}><td data-m="f"><div className="pcell"><span className="pair"><ProductThumb name={p.a} size={28} radius={9} /><ProductThumb name={p.b} size={28} radius={9} style={{ marginLeft: -10, boxShadow: '0 0 0 2px var(--surface)' }} /></span><span><PLink name={p.a} /> <span className="muted">+</span> <PLink name={p.b} /></span></div></td><td data-l="Orders" className="tnum" style={{ textAlign: 'right' }}>{p.n}</td><td data-l="Lift" className="tnum" style={{ textAlign: 'right' }}>{p.lift}</td><td data-l="Cross-sell" style={{ textAlign: 'right' }}><span className={p.cls}>{p.status}</span></td></tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="why"><b>Why:</b> Linen napkins and the tablecloth have the strongest pull at 4.1×, but they are not cross-sold anywhere yet. Adding the tablecloth to the napkins' "Goes well with" row is the easiest win on this page.</p>
      </section>

      <section className="card">
        <div className="dhead" style={{ alignItems: 'flex-start' }}>
          <div><h2 className="ctitle">When they buy</h2><p className="csub">Orders by weekday and hour over the last 30 days. Bigger, darker dots mean more orders. Times are the store's time zone.</p></div>
          <span className="lg"><span className="dt" style={{ background: 'var(--c-141414)' }}></span>Busiest</span>
        </div>
        <div className="scroll" style={{ marginTop: 18 }}>
          <div style={{ minWidth: 880 }}>
            <div ref={heatRef} style={{ display: 'grid', gridTemplateColumns: '52px repeat(24, minmax(0, 1fr))', gap: 4, alignItems: 'center' }}>
              <span></span>
              {hours.map((h, i) => <span key={i} className="tnum" style={{ textAlign: 'center', fontSize: 11.5, color: 'var(--c-6b6b6b)' }}>{h}</span>)}
              {heat.map((r, ri) => (
                <div key={r.day} style={{ display: 'contents' }}>
                  <span style={{ fontSize: 13.5, color: 'var(--c-3d3d3d)', height: 30, display: 'flex', alignItems: 'center' }}>{r.day}</span>
                  {r.cells.map((c, i) => (
                    <span key={i} title={c.t} style={{ height: 30, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><span className="hm-dot" style={{ '--r': ri, '--c': i, width: c.s, height: c.s, borderRadius: '50%', background: c.bg } as CSSProperties}></span></span>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="facts" style={{ marginTop: 18 }}>
          <div className="fact"><span className="flab">Busiest hour</span><span className="fval"><Roll value={wx.peak} /></span></div>
          <div className="fact"><span className="flab">Busiest day</span><span className="fval"><Roll value={wx.day} /></span></div>
          <div className="fact"><span className="flab">Quietest day</span><span className="fval"><Roll value={wx.quiet} /></span></div>
          <div className="fact"><span className="flab">Ordered 18:00–23:00</span><span className="fval"><Roll value={wx.evening} /></span></div>
        </div>
        <p className="why"><b>Why:</b> {wx.why}</p>
      </section>
    </PageShell>
  )
}
