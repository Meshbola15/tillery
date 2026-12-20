import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { Link, useSearchParams } from 'react-router'
import { PageShell } from '../components/PageShell'
import { CreateOrderModal, type NewOrder } from '../components/CreateOrderModal'
import { ProductThumb } from '../components/ProductThumb'
import { CH, O0, P, TODAY, addLiveOrder, isFreshOrder, nextOrderId, useLiveOrders, type OrderTuple } from '../data/pages/orders'
import { customerByNameCity, customerOfOrder } from '../data/people'
import { customerHref, productHrefFor } from '../lib/links'
import { hhmm, initials, money2, tint } from '../lib/format'
import './Orders.css'
import { useFlipRows } from '../lib/interact'
import { scrollToEl } from '../lib/motion'

const PER_PAGE = 10
const placedLabel = (o: OrderTuple) => (o[9] === 13 ? hhmm(o[10]) : o[9] === 12 ? 'Yday ' + hhmm(o[10]) : o[9] + ' Dec')

const TABS: [string, string][] = [['ship', 'To ship'], ['late', 'Late'], ['shipped', 'Shipped'], ['returns', 'Returns'], ['all', 'All']]
/** Listed customer behind an order (the link target), if any. */
const listIndexOf = (o: OrderTuple) => (customerOfOrder(o[0]) ?? customerByNameCity(o[1], o[2]))?.listIndex
const WAVES: [number, string, boolean][] = [[9, '09:00 wave', true], [11, '11:00 wave', true], [13, '13:00 wave', true], [15, '15:00 wave', false], [17, '17:00 courier', false]]

export default function Orders() {
  const [tab, setTab] = useState('ship')
  const [q, setQ] = useState('')
  const [pageRaw, setPage] = useState(0)
  const [selId, setSelId] = useState(24187)
  const [ov, setOv] = useState<Record<number, string>>({})
  const [slips, setSlips] = useState<Record<number, boolean>>({})
  const live = useLiveOrders()
  const NOW = live.nowMin
  const [params, setParams] = useSearchParams()
  const handled = useRef<string | null>(null)
  const detailRef = useRef<HTMLElement>(null)
  const [scrollTick, setScrollTick] = useState(0)
  const [modal, setModal] = useState(false)
  const [toast, setToast] = useState('')

  const O = live.orders.concat(O0)
  const stOf = (o: OrderTuple) => ov[o[0]] || o[8]
  const setO = (id: number, v: string | null) => {
    const m = { ...ov }
    if (v) m[id] = v
    else delete m[id]
    setOv(m)
  }
  const inTab = (o: OrderTuple, t: string) => {
    const s = stOf(o)
    if (t === 'ship') return s === 'open' || s === 'late' || s === 'unpaid'
    if (t === 'late') return s === 'late'
    if (t === 'shipped') return s === 'shipped'
    if (t === 'returns') return s === 'return' || s === 'refunded'
    return true
  }
  const label = (o: OrderTuple) => {
    const l = o[3][0]
    const p = P[l[0]]
    return p[0] + (l[1] > 1 ? ' × ' + l[1] : '')
  }
  const statusOf = (o: OrderTuple): [string, string] => {
    const s = stOf(o)
    const ch = !!ov[o[0]]
    if (s === 'open') return ['Unfulfilled', 'chip c-g']
    if (s === 'unpaid') return ['Awaiting payment', 'chip c-pl']
    if (s === 'late') return ['Late · ' + (13 - o[9]) + ' days', 'chip c-p']
    if (s === 'shipped') return [ch ? 'Shipped just now' : 'Shipped', 'chip c-gr']
    if (s === 'return') return ['Return: ' + o[13], 'chip c-pl']
    return ['Refunded', 'chip c-g']
  }

  // KPIs and fulfilment
  const cnt = (f: (o: OrderTuple) => boolean) => O.filter(f).length
  const waiting = cnt((o) => o[9] === 13 && stOf(o) === 'open')
  const blocked = cnt((o) => stOf(o) === 'late')
  const shippedToday = cnt((o) => (o[15].indexOf('13 Dec') === 0 && stOf(o) === 'shipped') || ov[o[0]] === 'shipped')
  const returnsOpen = cnt((o) => stOf(o) === 'return')
  const toShip = waiting + blocked + cnt((o) => o[9] !== 13 && stOf(o) === 'open')
  const curH = Math.floor(NOW / 60)
  const hourly = Array.from({ length: Math.max(TODAY.length, curH + 1) }, (_, h) => TODAY[h] ?? 0)
  live.orders.forEach((o) => { if (o[9] === 13) hourly[Math.floor(o[10] / 60)] += 1 })
  const mx = Math.max(...hourly)
  const kpis = [
    {
      label: 'Placed today', value: String(cnt((o) => o[9] === 13)), chip: '−2.2%', cCls: 'delta dn', note: '89 by this time last Sunday', hasWave: true,
      wave: hourly.map((v, i) => ({ h: (8 + (v / mx) * 92).toFixed(0) + '%', cls: i === hourly.length - 1 ? 'last' : '' })),
    },
    { label: 'To ship', value: String(toShip), chip: blocked + ' blocked', cCls: blocked ? 'delta dr' : 'delta dg', note: 'Oldest placed 9 Dec', hasWave: false, wave: [] as { h: string; cls: string }[] },
    { label: 'Shipped today', value: String(shippedToday), chip: 'On time', cCls: 'delta dg', note: 'Waves at 09:00, 11:00 and 13:00', hasWave: false, wave: [] },
    { label: 'Open returns', value: String(returnsOpen), chip: '2.1% rate', cCls: 'delta dn', note: 'Return rate over the last 30 days', hasWave: false, wave: [] },
  ]
  const pickMin = Math.ceil((waiting / 24) * 60)
  const doneAt = 15 * 60 + pickMin
  const ful = {
    shippedLabel: shippedToday + ' shipped',
    waitingLabel: waiting + ' waiting',
    doneBy: waiting ? hhmm(doneAt) : 'Nothing waiting',
    aria: shippedToday + ' shipped, ' + waiting + ' waiting for the 15:00 wave, ' + blocked + ' blocked',
    why: blocked
      ? blocked + ' orders are blocked and will not go in the 15:00 wave: one payment under review, one address that needs an apartment number, and one engraving request we cannot do. Each is open in the Late tab.'
      : 'Nothing is blocked. Every waiting order goes in the 15:00 wave.',
  }
  const R0 = 8 * 60
  const R1 = 18 * 60
  const pos = (m: number) => (((Math.min(R1, Math.max(R0, m)) - R0) / (R1 - R0)) * 100).toFixed(2) + '%'
  const ruler = WAVES.map((r) => ({
    left: pos(r[0] * 60), label: r[1], color: r[2] ? 'var(--c-6b6b6b)' : 'var(--c-141414)',
    dot: r[2] ? 'dt o' : r[0] === 17 ? 'dt p' : 'dt e',
  }))

  // table
  const ql = q.toLowerCase().trim()
  const list = O.filter((o) => {
    if (!inTab(o, tab)) return false
    if (!ql) return true
    const hay = ('#' + o[0] + ' ' + o[1] + ' ' + o[2] + ' ' + CH[o[4]] + ' ' + o[3].map((l) => P[l[0]][0]).join(' ')).toLowerCase()
    return hay.indexOf(ql) >= 0
  })
  const pageCount = Math.max(1, Math.ceil(list.length / PER_PAGE))
  const page = Math.min(pageRaw, pageCount - 1)
  const rows = list.slice(page * PER_PAGE, page * PER_PAGE + PER_PAGE)
  const rowsRef = useRef<HTMLTableSectionElement>(null)
  useFlipRows(rowsRef, rows.map((o) => o[0]).join(), !!q)

  // detail
  const so = O.filter((o) => o[0] === selId)[0] || O[0]
  const ss = stOf(so)
  const sstt = statusOf(so)
  const nth = so[14] === 1 ? 'First order' : so[14] === 2 ? 'Second order' : so[14] + (so[14] % 10 === 3 && so[14] !== 13 ? 'rd' : 'th') + ' order'
  let why: string
  if (ss === 'late') why = so[13]
  else if (ss === 'return') why = 'Customer reports the item ' + so[13] + '. Approving refunds ' + money2(so[5] - so[6]) + ' to ' + so[11] + ' and emails a prepaid return label.'
  else if (ss === 'refunded') why = 'Refunded ' + money2(so[5] - so[6]) + ' to ' + so[11] + '. A prepaid return label was emailed to the customer.'
  else if (so[4] === 4) why = so[13] + ' ' + (ss === 'unpaid' ? 'It ships once the invoice is paid.' : ss === 'open' ? 'Paid, so it goes in the 15:00 wave.' : 'Shipped from the studio.')
  else if (ss === 'open') why = nth + ' from this customer. ' + (so[12] ? 'Express delivery, so pick it first in the 15:00 wave.' : 'Goes in the 15:00 wave with the other ' + (waiting - 1) + ' waiting orders.')
  else why = nth + ' from this customer. ' + (so[4] === 2 ? 'Wholesale order on 30-day invoice terms.' : 'Tracking was emailed when the label printed.')
  const soCust = customerOfOrder(so[0]) ?? customerByNameCity(so[1], so[2])
  const soLi = soCust?.listIndex
  const soCount = soCust?.orders ?? so[14]
  const lines = so[3].map((l) => {
    const p = P[l[0]]
    const price = so[4] === 2 ? p[2] / 2 : p[2]
    return { name: p[0], sku: p[1], href: productHrefFor(p[1]), q: l[1], price: money2(price), total: money2(price * l[1]) }
  })
  const foot = [{ label: 'Subtotal', v: money2(so[5]) }]
  if (so[6]) foot.push({ label: 'Discount, ' + (so[16] || 'HOLIDAY15'), v: '−' + money2(so[6]) })
  foot.push({ label: so[12] ? 'Shipping, express' : 'Shipping', v: so[7] ? money2(so[7]) : 'Free' })
  foot.push({ label: 'Total', v: money2(so[5] - so[6] + so[7]) })
  const slipped = !!slips[so[0]]
  const nItems = so[3].reduce((a, l) => a + l[1], 0)
  const sel = {
    delivery: so[17] ? 'Studio pickup' : so[12] ? 'Express, 1–2 days' : so[4] === 2 ? 'Freight, 3–5 days' : 'Standard, 3–5 days',
    shipLab: ss === 'shipped' ? 'Shipped' : 'Ships',
    shipVal:
      ss === 'shipped'
        ? ov[so[0]] ? 'Today, ' + hhmm(NOW) : so[15]
        : ss === 'open' ? (so[17] ? 'Pickup from 10:00 tomorrow' : 'Today, 15:00 wave') : ss === 'unpaid' ? 'After payment' : 'On hold',
    sub: 'Placed ' + (so[9] === 13 ? 'today at ' + hhmm(so[10]) : so[9] + ' December at ' + hhmm(so[10])) + ' · ' + nItems + (nItems === 1 ? ' item' : ' items'),
    canShip: ss === 'open' || ss === 'late',
    canRefund: ss === 'return',
  }
  const nextId = nextOrderId()

  // Selecting an order mirrors it into the URL (replace, so Back is unaffected).
  const pick = (id: number) => {
    handled.current = String(id)
    setSelId(id)
    setParams({ order: String(id) }, { replace: true })
  }

  // ?order=<id>: select it, show a tab and page that contain it, scroll to the detail card.
  const wanted = params.get('order')
  const wantedOrder = wanted ? O.find((o) => String(o[0]) === wanted.replace(/^#/, '')) : undefined
  useEffect(() => {
    if (!wanted || handled.current === wanted || !wantedOrder) return
    handled.current = wanted
    const t = inTab(wantedOrder, tab) ? tab : (TABS.find((x) => inTab(wantedOrder, x[0])) ?? TABS[4])[0]
    const idx = O.filter((o) => inTab(o, t)).findIndex((o) => o[0] === wantedOrder[0])
    setSelId(wantedOrder[0])
    setTab(t)
    setQ('')
    setPage(Math.max(0, Math.floor(idx / PER_PAGE)))
    setScrollTick((x) => x + 1)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wanted, !!wantedOrder])
  useEffect(() => {
    if (!scrollTick) return
    scrollToEl(detailRef.current, 'start')
  }, [scrollTick])

  const onCreate = (o: NewOrder) => {
    const arr: OrderTuple = [
      o.id, o.name, o.city, o.lines, 4, o.sub, o.disc, o.ship, o.pay.indexOf('Invoice') === 0 ? 'unpaid' : 'open', 13, NOW, o.pay, o.exp ? 1 : 0,
      'Created by Jordan Reyes at ' + hhmm(NOW) + ' as a phone order.', o.orders, '', o.code, o.pickup ? 1 : 0,
    ]
    addLiveOrder(arr)
    pick(o.id)
    setModal(false)
    setTab('ship')
    setPage(0)
    setQ('')
    setToast('Order #' + o.id + ' created for ' + o.name)
  }

  return (
    <PageShell scope="pg-orders" title="Orders">
      <section className="ph">
        <div style={{ minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 15, color: 'var(--c-6b6b6b)' }}>
            <Link to="/" style={{ color: 'var(--c-6b6b6b)' }}>Hollow Pine Home</Link>
            <span aria-hidden="true">/</span>
            <span>Orders</span>
          </div>
          <h1 style={{ margin: '8px 0 0', fontSize: 52, fontWeight: 400, letterSpacing: '-0.035em', lineHeight: 1.05 }}><span className="rw"><span>Orders</span></span></h1>
          <p style={{ margin: '8px 0 0', fontSize: 16, color: 'var(--c-3d3d3d)' }}>Sunday 13 December · next pick wave 15:00, courier collects at 17:00<span className="upd" role="status"> · {live.updated}</span></p>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
          <div className="seg" role="group" aria-label="Orders views">
            <Link className="segb on" to="/orders" aria-current="page" style={{ display: 'inline-flex', alignItems: 'center' }}>Orders</Link>
            <Link className="segb" to="/orders/analytics" style={{ display: 'inline-flex', alignItems: 'center' }}>Analytics</Link>
          </div>
          <div className="pillbox" style={{ cursor: 'default', gap: 12, padding: '0 20px 0 8px' }}>
            <span className="circ dark" style={{ width: 36, height: 36 }} aria-hidden="true">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="4" y="5" width="16" height="15" rx="3"></rect>
                <path d="M4 10h16M9 3v4M15 3v4"></path>
              </svg>
            </span>
            <span className="tnum">12 Dec – 13 Dec</span>
          </div>
          <button className="pillbox" style={{ background: 'var(--c-141414)', color: 'var(--c-ffffff)' }} onClick={() => setModal(true)}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
              <path d="M12 5v14M5 12h14"></path>
            </svg>
            Create order
          </button>
        </div>
      </section>

      <section aria-label="Key figures" className="kgrid">
        {kpis.map((k) => (
          <div className="card kcard" key={k.label}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <span style={{ fontSize: 16, whiteSpace: 'nowrap' }}>{k.label}</span>
              <span className={k.cCls} style={{ marginLeft: 'auto' }}>{k.chip}</span>
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12 }}>
                <div className="big">{k.value}</div>
                {k.hasWave && (
                  <div className="wave" role="img" aria-label="Orders per hour today">
                    {k.wave.map((w, i) => <span key={i} className={w.cls} style={{ height: w.h, '--i': i } as CSSProperties}></span>)}
                  </div>
                )}
              </div>
              <div style={{ marginTop: 12, fontSize: 13.5, color: 'var(--c-6b6b6b)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{k.note}</div>
            </div>
          </div>
        ))}
      </section>

      <section className="card">
        <div className="dhead" style={{ alignItems: 'flex-start' }}>
          <div>
            <h2 className="ctitle">Fulfilment today</h2>
            <p className="csub">Orders leave in pick waves. Anything placed before 15:00 makes today's courier.</p>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, paddingTop: 4 }}>
            <span className="lg"><span className="sw" style={{ background: 'var(--c-141414)' }}></span>Shipped</span>
            <span className="lg"><span className="sw" style={{ background: 'repeating-linear-gradient(135deg,var(--c-d6d6d6) 0 2px,var(--c-f3f3f3) 2px 5px)' }}></span>Waiting for 15:00 wave</span>
            <span className="lg"><span className="sw" style={{ background: '#F0357A' }}></span>Blocked</span>
          </div>
        </div>
        <div className="fulbar" style={{ display: 'flex', height: 56, gap: 4, marginTop: 22 }} role="img" aria-label={ful.aria}>
          <div className="tnum fseg" style={{ '--i': 0, flex: `${shippedToday} 1 0`, minWidth: 40, borderRadius: 16, background: 'var(--c-141414)', color: 'var(--c-ffffff)', display: 'flex', alignItems: 'center', padding: '0 16px', fontSize: 15, whiteSpace: 'nowrap' } as CSSProperties}>{ful.shippedLabel}</div>
          <div className="tnum fseg" style={{ '--i': 1, flex: `${waiting} 1 0`, minWidth: 40, borderRadius: 16, background: 'repeating-linear-gradient(135deg,var(--c-e3e3e3) 0 2px,var(--c-f5f5f5) 2px 6px)', display: 'flex', alignItems: 'center', padding: '0 14px', fontSize: 15, whiteSpace: 'nowrap', overflow: 'hidden' } as CSSProperties}>{waiting}<span className="wide-only">&nbsp;waiting</span></div>
          <div className="tnum fseg" style={{ '--i': 2, flex: `${blocked} 1 0`, minWidth: 40, borderRadius: 16, background: '#F0357A', color: 'var(--c-ffffff)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 15, whiteSpace: 'nowrap' } as CSSProperties}>{blocked}</div>
        </div>
        <div className="ruler" style={{ position: 'relative', height: 64, margin: '18px 6px 0' }} aria-hidden="true">
          <div style={{ position: 'absolute', left: 0, right: 0, top: 4, borderTop: '1.5px solid var(--c-e3e3e3)' }}></div>
          {ruler.map((r) => (
            <div key={r.label} style={{ position: 'absolute', left: r.left, top: 0, transform: 'translateX(-50%)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
              <span className={r.dot}></span>
              <span className="tnum" style={{ fontSize: 12.5, color: r.color, whiteSpace: 'nowrap' }}>{r.label.split(' ')[0]}<span className="rw"> {r.label.split(' ')[1]}</span></span>
            </div>
          ))}
          <div className="nowline" style={{ position: 'absolute', left: pos(NOW), top: -4, bottom: 26, width: 2, background: 'var(--accent-strong)', borderRadius: 1 }}></div>
          <div className="nowtag" style={{ position: 'absolute', left: pos(NOW), top: -18, transform: 'translateX(-50%)' }}><span className="ht now">Now {hhmm(NOW)}</span></div>
        </div>
        <div className="facts" style={{ marginTop: 8 }}>
          <div className="fact"><span className="flab">Next wave</span><span className="fval">15:00 · {waiting} orders</span></div>
          <div className="fact"><span className="flab">Packers on shift</span><span className="fval">3 until 18:00</span></div>
          <div className="fact"><span className="flab">Pick rate today</span><span className="fval">24 orders / hour</span></div>
          <div className="fact"><span className="flab">Waiting done by</span><span className="fval">{ful.doneBy}</span></div>
          <div className="fact"><span className="flab">Courier cut-off</span><span className="fval">17:00 · UPS Ground</span></div>
        </div>
        <p className="why"><b>Why:</b> {ful.why}</p>
      </section>

      <section className="card">
        <div className="dhead" style={{ alignItems: 'flex-start' }}>
          <div>
            <h2 className="ctitle">All orders</h2>
            <p className="csub">Yesterday and today, plus anything late or being returned. Select an order to see it in full.</p>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10, minWidth: 0, maxWidth: '100%' }}>
            <div className="segl" role="tablist" aria-label="Order filter">
              {TABS.map((t) => {
                const n = cnt((o) => inTab(o, t[0]))
                const on = tab === t[0]
                return (
                  <button key={t[0]} className={on ? 'segb on' : 'segb'} onClick={() => { setTab(t[0]); setPage(0) }} role="tab" aria-selected={on}>
                    {t[1]}
                    <span className={t[0] === 'late' && n > 0 && !on ? 'cnt warn' : 'cnt'}>{n}</span>
                  </button>
                )
              })}
            </div>
            <div className="srch">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--c-6b6b6b)" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <circle cx="11" cy="11" r="6.5"></circle>
                <path d="M16 16l4 4"></path>
              </svg>
              <input type="search" aria-label="Search orders" placeholder="Order, customer, product or city" value={q} onChange={(e) => { setQ(e.target.value); setPage(0) }} />
            </div>
          </div>
        </div>
        <div className="scroll" style={{ marginTop: 14 }}>
          <table className="t stk" style={{ minWidth: 1040 }}>
            <thead>
              <tr>
                <th scope="col" style={{ width: '9%' }}>Order</th>
                <th scope="col" style={{ width: '9%' }}>Placed</th>
                <th scope="col" style={{ width: '18%' }}>Customer</th>
                <th scope="col" style={{ width: '20%' }}>Items</th>
                <th scope="col" style={{ width: '11%' }}>Channel</th>
                <th scope="col" style={{ width: '9%', textAlign: 'right' }}>Total</th>
                <th scope="col" style={{ width: '15%', paddingLeft: 24 }}>Status</th>
                <th scope="col" style={{ width: '9%', textAlign: 'right' }}>Action</th>
              </tr>
            </thead>
            <tbody ref={rowsRef}>
              {rows.map((o) => {
                const s = stOf(o)
                const stt = statusOf(o)
                const tn = tint(o[1])
                const li = listIndexOf(o)
                const on = o[0] === selId
                return (
                  <tr key={o[0]} data-id={o[0]} className={(on ? 'on' : '') + (isFreshOrder(o[0]) ? ' fresh' : '')}>
                    <td data-m="a"><button className="idb tnum" onClick={() => pick(o[0])} aria-label={'Show order #' + o[0]} aria-pressed={on}>{'#' + o[0]}</button></td>
                    <td data-m="e" className="tnum" style={{ color: 'var(--c-3d3d3d)' }}>{placedLabel(o)}</td>
                    <td data-m="s">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                        <span className="av" style={{ background: tn[0], color: tn[1] }}>{initials(o[1])}</span>
                        <span style={{ minWidth: 0, lineHeight: 1.25 }}>
                          <span style={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {li !== undefined ? <Link className="lk" to={customerHref(li)}>{o[1]}</Link> : o[1]}
                          </span>
                          <span className="sub2">{o[2]}</span>
                        </span>
                      </div>
                    </td>
                    <td data-m="f">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                        <ProductThumb sku={P[o[3][0][0]][1]} name={P[o[3][0][0]][0]} size={30} radius={9} style={{ flex: 'none' }} />
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{label(o)}</span>
                        {o[3].length > 1 && <span className="chip c-g" style={{ height: 24, padding: '0 8px', fontSize: 12.5, flex: 'none' }}>{'+' + (o[3].length - 1)}</span>}
                      </div>
                    </td>
                    <td data-m="x" style={{ color: 'var(--c-3d3d3d)' }}>{CH[o[4]]}</td>
                    <td data-m="z" className="tnum" style={{ textAlign: 'right' }}>{money2(o[5] - o[6] + o[7])}</td>
                    <td data-m="h" style={{ paddingLeft: 24 }}><span className={stt[1] + ' chipx'}><span key={stt[0]} className={ov[o[0]] ? 'chipt sw' : 'chipt'}>{stt[0]}</span></span></td>
                    <td data-m="hr" style={{ textAlign: 'right' }}>
                      {(s === 'open' || s === 'late') && <button className="btn" onClick={() => setO(o[0], 'shipped')} aria-label={'Mark order #' + o[0] + ' as shipped'}>Ship</button>}
                      {s === 'return' && <button className="btn" onClick={() => setO(o[0], 'refunded')} aria-label={'Approve return for order #' + o[0]}>Approve</button>}
                      {s === 'unpaid' && <button className="btn" onClick={() => setO(o[0], 'open')} aria-label={'Mark order #' + o[0] + ' as paid'}>Mark paid</button>}
                      {!!ov[o[0]] && <button className="lnk" onClick={() => setO(o[0], null)} aria-label={'Undo the change to order #' + o[0]}>Undo</button>}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          {rows.length === 0 && (
            <div className="empty">
              <span style={{ fontSize: 16 }}>{q ? 'No orders match “' + q + '”' : 'Nothing here right now'}</span>
              <span style={{ fontSize: 14.5, color: 'var(--c-6b6b6b)' }}>Try an order number, a surname, a product or a city.</span>
            </div>
          )}
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginTop: 16 }}>
          <span className="tnum" style={{ fontSize: 14.5, color: 'var(--c-6b6b6b)' }}>
            {list.length ? 'Showing ' + (page * PER_PAGE + 1) + '–' + (page * PER_PAGE + rows.length) + ' of ' + list.length : ''}
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button className="pg" onClick={() => setPage(Math.max(0, page - 1))} disabled={page === 0}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"></path></svg>
              Prev
            </button>
            <span className="tnum" style={{ fontSize: 14.5 }}>{page + 1} of {pageCount}</span>
            <button className="pg" onClick={() => setPage(Math.min(pageCount - 1, page + 1))} disabled={page >= pageCount - 1}>
              Next
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"></path></svg>
            </button>
          </div>
        </div>
      </section>

      <section className="card" aria-live="polite" ref={detailRef} style={{ scrollMarginTop: 90 }}>
        <div className="dhead">
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
            <h2 className="ctitle">Order #{so[0]}</h2>
            <span className={sstt[1]}>{sstt[0]}</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {sel.canShip && <button className="btn solid" onClick={() => setO(so[0], 'shipped')}>Mark as shipped</button>}
            {sel.canRefund && <button className="btn solid" onClick={() => setO(so[0], 'refunded')}>Approve return and refund</button>}
            <button className="btn" onClick={() => setSlips({ ...slips, [so[0]]: !slips[so[0]] })}>{slipped ? 'Packing slip printed' : 'Print packing slip'}</button>
          </div>
        </div>
        <p className="csub" style={{ marginTop: 6 }}>{sel.sub}</p>
        <div className="facts" style={{ marginTop: 18 }}>
          <div className="fact"><span className="flab">Customer</span><span className="fval">{soLi !== undefined ? <Link className="lk" to={customerHref(soLi)}>{so[1]}</Link> : so[1]}</span></div>
          <div className="fact">
            <span className="flab">Customer orders</span>
            <span className="fval" style={{ whiteSpace: 'normal' }}>
              {soCount + (soCount === 1 ? ' order' : ' orders')}
              {soLi !== undefined && <> · <Link className="lk" to={customerHref(soLi)}>View customer</Link></>}
            </span>
          </div>
          <div className="fact"><span className="flab">Ship to</span><span className="fval">{so[2]}</span></div>
          <div className="fact"><span className="flab">Delivery</span><span className="fval">{sel.delivery}</span></div>
          <div className="fact"><span className="flab">Payment</span><span className="fval">{so[11]}</span></div>
          <div className="fact"><span className="flab">Channel</span><span className="fval">{CH[so[4]]}</span></div>
          <div className="fact"><span className="flab">{sel.shipLab}</span><span className="fval">{sel.shipVal}</span></div>
        </div>
        <div className="scroll" style={{ marginTop: 8 }}>
          <table className="t sm stk" style={{ minWidth: 640 }}>
            <thead>
              <tr>
                <th scope="col" style={{ width: '44%' }}>Item</th>
                <th scope="col" style={{ width: '18%' }}>SKU</th>
                <th scope="col" style={{ width: '10%', textAlign: 'right' }}>Qty</th>
                <th scope="col" style={{ width: '13%', textAlign: 'right' }}>Price</th>
                <th scope="col" style={{ width: '15%', textAlign: 'right' }}>Line total</th>
              </tr>
            </thead>
            <tbody>
              {lines.map((l) => (
                <tr key={l.sku}>
                  <td data-m="a">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                      <ProductThumb sku={l.sku} name={l.name} size={40} radius={12} style={{ flex: 'none' }} />
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{l.href ? <Link className="lk" to={l.href}>{l.name}</Link> : l.name}</span>
                    </div>
                  </td>
                  <td data-l="SKU" className="tnum muted">{l.href ? <Link className="lk" to={l.href}>{l.sku}</Link> : l.sku}</td>
                  <td data-l="Qty" className="tnum" style={{ textAlign: 'right' }}>{l.q}</td>
                  <td data-l="Price" className="tnum" style={{ textAlign: 'right' }}>{l.price}</td>
                  <td data-m="z" className="tnum" style={{ textAlign: 'right' }}>{l.total}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              {foot.map((f) => (
                <tr key={f.label}>
                  <td>{f.label}</td>
                  <td><br /></td>
                  <td><br /></td>
                  <td><br /></td>
                  <td className="tnum" style={{ textAlign: 'right' }}>{f.v}</td>
                </tr>
              ))}
            </tfoot>
          </table>
        </div>
        <p className="why"><b>Note:</b> {why}</p>
      </section>

      {modal && <CreateOrderModal nextId={nextId} onClose={() => setModal(false)} onCreate={onCreate} />}
      {toast && (
        <div className="toast" role="status">
          {toast}
          <button onClick={() => setToast('')}>Dismiss</button>
        </div>
      )}
    </PageShell>
  )
}
