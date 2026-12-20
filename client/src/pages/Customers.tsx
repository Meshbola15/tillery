import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { Link, useSearchParams } from 'react-router'
import { PageShell } from '../components/PageShell'
import { Roll } from '../components/Roll'
import { comma, money, money2, initials, tint, hhmm, MON } from '../lib/format'
import { C, COH, SEG, type Customer } from '../data/pages/customers'
import { productBySku } from '../data/catalog'
import { customerByListIndex, customerByNameCity, ordersOfCustomer } from '../data/people'
import type { Order } from '../data/types'
import { ProductThumb } from '../components/ProductThumb'
import { orderHref, productHrefFor } from '../lib/links'
import './Customers.css'
import { useFlipRows } from '../lib/interact'
import { scrollToEl } from '../lib/motion'

const PER_PAGE = 10
const USUAL = [12.7, 7.8, 6.6, 6.0, 6.9]

const segOf = (c: Customer): string => {
  if (c[5] < 0) return 'At risk'
  if (c[2] >= 7 && c[3] >= 350) return 'Champion'
  if (c[2] >= 3) return 'Loyal'
  if (c[2] === 2) return 'Promising'
  return 'New'
}
const segCls: Record<string, string> = { 'At risk': 'chip c-pl', Champion: 'chip c-g', Loyal: 'chip c-g', Promising: 'chip c-g', New: 'chip c-gr' }
const dayLabel = (day: number, min: number): string => {
  if (day === 13) return 'Today ' + hhmm(min)
  if (day === 12) return 'Yesterday'
  if (day > 0) return day + ' Dec'
  const d = new Date(2026, 11, 13 + day)
  return d.getDate() + ' ' + MON[d.getMonth()] + (d.getFullYear() === 2026 ? '' : ' ' + d.getFullYear())
}
/** "2026-12-13T14:18" → "Today 14:18", "Yesterday", "4 Dec", "18 May 2025" */
const isoLabel = (iso: string): string => {
  const [date, time] = iso.split('T')
  const [y, m, d] = date.split('-').map(Number)
  if (y === 2026 && m === 12 && d === 13) return 'Today ' + (time ?? '').slice(0, 5)
  if (y === 2026 && m === 12 && d === 12) return 'Yesterday'
  return d + ' ' + MON[m - 1] + (y === 2026 ? '' : ' ' + y)
}
const itemsLabel = (o: Order): string => {
  const first = o.lines[0]
  if (!first) return ''
  const name = productBySku(first.sku)?.name ?? first.sku
  return name + (first.qty > 1 ? ' × ' + first.qty : '') + (o.lines.length > 1 ? ' +' + (o.lines.length - 1) : '')
}
const RECENT_MAX = 6
type RecentRow = { id: string; when: string; item: string; total: string; lines?: { sku: string; qty: number }[] }
const linkStyle = { textDecoration: 'underline', textDecorationColor: 'var(--c-c9c9c9)', textUnderlineOffset: 4 } as const
const inTab = (c: Customer, t: string): boolean => {
  if (t === 'repeat') return c[2] >= 2 && c[5] >= 0
  if (t === 'new') return c[4].indexOf('Dec 2026') >= 0
  if (t === 'risk') return c[5] < 0
  return true
}
const TABS: [string, string][] = [['all', 'All'], ['repeat', 'Repeat'], ['new', 'New this month'], ['risk', 'At risk']]
const HEADS: [string, string][] = [['orders', 'Orders'], ['spent', 'Total spent'], ['aov', 'Avg. order']]
const KEY: Record<string, (c: Customer) => number> = {
  orders: (c) => c[2],
  spent: (c) => c[3],
  aov: (c) => c[3] / c[2],
}
const ACT: Record<string, [string, string]> = {
  Champion: ['Send early-access invite', 'Invite sent'],
  'At risk': ['Send win-back code', 'Win-back code sent'],
  New: ['Send care guide now', 'Care guide sent'],
  Loyal: ['Send thank-you note', 'Thank-you note sent'],
  Promising: ['Send free-shipping code', 'Code sent'],
}

const kpis = [
  { label: 'Customers', pre: '', value: '48,210', post: '', chip: '+7.4%', cCls: 'delta dg', note: '3,306 new in the last 30 days' },
  { label: 'Returning', pre: '', value: '34', post: '% of orders', chip: '+3 pts', cCls: 'delta dg', note: '31% over the previous quarter' },
  { label: 'Lifetime value', pre: '$', value: '96.40', post: '', chip: '+4.2%', cCls: 'delta dg', note: 'Average across all customers' },
  { label: 'Email subscribers', pre: '', value: '34,710', post: '', chip: '72%', cCls: 'delta dn', note: '1,140 joined in December' },
]

export default function Customers() {
  const [coh, setCoh] = useState(4)
  const [tab, setTab] = useState('all')
  const [q, setQ] = useState('')
  const [sort, setSort] = useState('spent')
  const [dir, setDir] = useState(-1)
  const [pageState, setPage] = useState(0)
  const [sel, setSel] = useState('Maya Okafor')
  const [aud, setAud] = useState<Record<string, boolean>>({ Champions: true })
  const [sent, setSent] = useState<Record<string, boolean>>({})
  const [showAll, setShowAll] = useState(false)
  const [params, setParams] = useSearchParams()
  const detailRef = useRef<HTMLElement>(null)
  const wanted = params.get('customer')

  // ?customer=<listIndex> selects that customer from outside (a link); clicks inside
  // the page set sel and the URL together, so this only acts when they disagree.
  const [seen, setSeen] = useState<string | null>(null)
  const [scrollKey, setScrollKey] = useState(0)
  if (wanted !== seen) {
    setSeen(wanted)
    const i = wanted === null ? NaN : Number(wanted)
    const target = Number.isInteger(i) ? C[i] : undefined
    if (target && target[0] !== sel) {
      const ordered = C.slice().sort((a, b) => (KEY[sort](a) - KEY[sort](b)) * dir)
      setSel(target[0]); setTab('all'); setQ(''); setShowAll(false)
      setPage(Math.floor(Math.max(0, ordered.indexOf(target)) / PER_PAGE))
      setScrollKey((k) => k + 1)
    }
  }
  useEffect(() => {
    if (scrollKey) scrollToEl(detailRef.current, 'center')
  }, [scrollKey])
  const pick = (name: string) => {
    setSel(name); setShowAll(false)
    const i = C.findIndex((c) => c[0] === name)
    if (i >= 0) setParams({ customer: String(i) }, { replace: true })
  }

  const cohorts = COH.map((c, i) => {
    const on = coh === i
    const cells = [0, 1, 2, 3, 4].map((m) => {
      const v = c[3][m]
      if (v === undefined) return { v: 'Not yet', fg: 'var(--c-767676)', fs: '14px', w: '0%', bar: 'transparent' }
      const w = Math.min(100, v / 15 * 100).toFixed(1) + '%'
      if (v < USUAL[m] * 0.65) return { v: v.toFixed(1) + '%', fg: 'var(--c-b8154f)', fs: '15px', w, bar: '#E05A87' }
      return { v: v.toFixed(1) + '%', fg: 'var(--c-141414)', fs: '15px', w, bar: '#4E8A76' }
    })
    return { name: c[0], size: comma(c[1]), cells, on, trCls: on ? 'on' : '', aria: c[0] + ' cohort, ' + comma(c[1]) + ' customers' }
  })
  const cc = COH[coh]
  const co = {
    name: cc[0], size: comma(cc[1]), aov: '$' + cc[2].toFixed(2), m1: cc[3].length ? cc[3][0].toFixed(1) + '%' : 'Too early',
    m1Color: cc[3].length && cc[3][0] < 9 ? 'var(--c-b8154f)' : 'var(--c-141414)', rpc: '$' + cc[4].toFixed(2), top: cc[5], why: cc[6],
  }
  const segs = SEG.map((s) => {
    const synced = !!aud[s[0]]
    return {
      name: s[0], rule: s[5], n: comma(s[1]), w: (s[2] / 31 * 100).toFixed(0) + '%', share: s[2] + '%', avg: s[3].toFixed(1),
      age: s[4] + ' days', ageCls: s[0] === 'At risk' ? 'chip c-pl' : 'tnum', next: s[6], synced,
    }
  })
  const tabs = TABS.map((t) => {
    const n = C.filter((c) => inTab(c, t[0])).length
    const on = tab === t[0]
    return { id: t[0], label: t[1], n, on, cls: on ? 'segb on' : 'segb', cntCls: t[0] === 'risk' && !on ? 'cnt warn' : 'cnt' }
  })
  const ql = q.toLowerCase().trim()
  const list = C.filter((c) => inTab(c, tab) && (!ql || (c[0] + ' ' + c[1]).toLowerCase().indexOf(ql) >= 0))
  list.sort((a, b) => (KEY[sort](a) - KEY[sort](b)) * dir)
  const heads = HEADS.map((h) => {
    const on = sort === h[0]
    return { id: h[0], label: h[1], on, cls: on ? 'thb on' : 'thb', caret: on ? (dir > 0 ? 'sc up' : 'sc') : 'sc' }
  })
  const pageCount = Math.max(1, Math.ceil(list.length / PER_PAGE))
  const page = Math.min(pageState, pageCount - 1)
  const rows = list.slice(page * PER_PAGE, page * PER_PAGE + PER_PAGE).map((c) => {
    const tn = tint(c[0])
    const on = c[0] === sel
    const sg = segOf(c)
    return {
      name: c[0], city: c[1], ini: initials(c[0]), avBg: tn[0], avFg: tn[1], on, trCls: on ? 'on' : '', orders: c[2],
      spent: money2(c[3]), aov: money2(c[3] / c[2]), first: c[4], last: dayLabel(c[5], c[6]), seg: sg, segCls: segCls[sg], opt: c[7] ? 'Subscribed' : 'No',
    }
  })
  const rowsRef = useRef<HTMLTableSectionElement>(null)
  useFlipRows(rowsRef, rows.map((c) => c.name).join(), !!q)
  const s = C.filter((c) => c[0] === sel)[0] || C[0]
  const sg = segOf(s)
  const tn = tint(s[0])
  const isSent = !!sent[s[0]]
  const since = s[5] < 0 ? -s[5] : 13 - s[5]
  const whyMap: Record<string, string> = {
    Champion: 'One of the 2,140 Champions, who bring in 31% of revenue. They get the Boxing Day early-access email on 23 December.',
    Loyal: 'Orders every couple of months. A third or later order makes a customer three times as likely to become a Champion within a year.',
    Promising: 'Second order this season. Customers who place a third order within 90 days usually stay, so the free-shipping nudge goes out on day 30.',
    New: 'First order. The welcome flow sends a care guide on day 3 and a 10% code on day 14' + (s[7] ? '.' : ', but this customer has not opted in to marketing emails.'),
    'At risk': 'Placed ' + s[2] + ' orders worth ' + money(s[3]) + ', then nothing for ' + since + ' days. The win-back flow sent a 15% code on day 120 and it was not opened.',
  }
  const act = ACT[sg]
  // Full history from the generated order data when we have it; the design's
  // two most recent orders otherwise.
  function recentOf(c: Customer): { rows: RecentRow[]; count: number } {
    const gen = customerByListIndex(C.indexOf(c)) ?? customerByNameCity(c[0], c[1])
    const hist = gen ? ordersOfCustomer(gen.id) : []
    if (hist.length) {
      const rows = (showAll ? hist : hist.slice(0, RECENT_MAX)).map((o) => ({ id: o.id, when: isoLabel(o.placedAt), item: itemsLabel(o), total: money2(o.total), lines: o.lines }))
      return { rows, count: hist.length }
    }
    const rows = c[8].map((r) => ({ id: '#' + r[0], when: dayLabel(r[1], r[2]), item: r[4], total: money2(r[3]) }))
    return { rows, count: rows.length }
  }
  const cu = {
    name: s[0], city: s[1], ini: initials(s[0]), avBg: tn[0], avFg: tn[1], seg: sg, segCls: segCls[sg], orders: String(s[2]), spent: money2(s[3]), aov: money2(s[3] / s[2]),
    first: s[4], last: dayLabel(s[5], s[6]), opt: s[7] ? 'Subscribed' : 'Not subscribed',
    ...(() => { const r = recentOf(s); return { recent: r.rows, histCount: r.count } })(),
    why: whyMap[sg], actLabel: isSent ? act[1] : act[0], actCls: isSent ? 'btn' : 'btn solid',
  }
  const showing = list.length ? 'Showing ' + (page * PER_PAGE + 1) + '–' + (page * PER_PAGE + rows.length) + ' of ' + list.length : ''
  const stepPage = (dl: number) => setPage(Math.max(0, Math.min(pageCount - 1, page + dl)))

  return (
    <PageShell scope="pg-customers" title="Customers">
      <section className="ph">
        <div style={{ minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 15, color: 'var(--c-6b6b6b)' }}><Link to="/" style={{ color: 'var(--c-6b6b6b)' }}>Hollow Pine Home</Link><span aria-hidden="true">/</span><span>Customers</span></div>
          <h1 style={{ margin: '8px 0 0', fontSize: 52, fontWeight: 400, letterSpacing: '-0.035em', lineHeight: 1.05 }}><span className="rw"><span>Customers</span></span></h1>
          <p style={{ margin: '8px 0 0', fontSize: 16, color: 'var(--c-3d3d3d)' }}>48,210 customers · 34% of orders in the last 30 days came from returning customers</p>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}><Link className="pillbox" to="/marketing">Go to campaigns</Link></div>
      </section>

      <section aria-label="Key figures" className="kgrid">
        {kpis.map((k) => (
          <div className="card kcard" key={k.label}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}><span style={{ fontSize: 16, whiteSpace: 'nowrap' }}>{k.label}</span><span className={k.cCls} style={{ marginLeft: 'auto' }}>{k.chip}</span></div>
            <div>
              <div className="big"><span className="cur">{k.pre}</span>{k.value}<span className="unit">{k.post}</span></div>
              <div style={{ marginTop: 12, fontSize: 13.5, color: 'var(--c-6b6b6b)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{k.note}</div>
            </div>
          </div>
        ))}
      </section>

      <section className="card">
        <div className="dhead" style={{ alignItems: 'flex-start' }}>
          <div>
            <h2 className="ctitle">Do new customers come back?</h2>
            <p className="csub">Share of each month's new customers who ordered again, by month after their first order. Pick a month for details.</p>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, paddingTop: 4 }}>
            <span className="lg"><span style={{ width: 18, height: 4, borderRadius: 999, background: '#4E8A76' }}></span>Came back</span>
            <span className="lg"><span style={{ width: 18, height: 4, borderRadius: 999, background: '#E05A87' }}></span>Under two-thirds of usual</span>
          </div>
        </div>
        <div className="scroll" style={{ marginTop: 14 }}>
          <table className="t pin" style={{ minWidth: 880 }}>
            <thead><tr><th scope="col" style={{ width: '18%' }}>First order</th><th scope="col" style={{ width: '12%', textAlign: 'right' }}>New customers</th>{[1, 2, 3, 4, 5].map((m) => <th key={m} scope="col" style={{ paddingLeft: 32 }}>Month {m}</th>)}</tr></thead>
            <tbody>
              {cohorts.map((c, i) => (
                <tr className={c.trCls} key={c.name}>
                  <td><button className="idb" onClick={() => setCoh(i)} aria-pressed={c.on} aria-label={c.aria}>{c.name}</button></td>
                  <td className="tnum" style={{ textAlign: 'right' }}>{c.size}</td>
                  {c.cells.map((x, j) => (
                    <td key={j} style={{ paddingLeft: 32 }}><span className="tnum" style={{ display: 'block', fontSize: x.fs, color: x.fg }}>{x.v}</span><span style={{ display: 'block', marginTop: 7, height: 4, borderRadius: 999, background: 'var(--c-f0f0f0)', overflow: 'hidden' }}><span className="ch-bar" style={{ '--d': Math.min(i * 3 + j * 2, 14), display: 'block', height: '100%', width: x.w, borderRadius: 999, background: x.bar } as CSSProperties}></span></span></td>
                  ))}
                </tr>
              ))}
            </tbody>
            <tfoot><tr><td style={{ fontWeight: 400, fontSize: 14.5, color: 'var(--c-3d3d3d)' }}>Usual rate</td><td></td>
              {USUAL.map((u, j) => <td key={j} className="tnum" style={{ paddingLeft: 32, fontWeight: 400, fontSize: 14.5, color: 'var(--c-3d3d3d)' }}>{u.toFixed(1) + '%'}</td>)}
            </tr></tfoot>
          </table>
        </div>
        <div className="facts" style={{ marginTop: 18 }}>
          <div className="fact"><span className="flab">Cohort</span><span className="fval"><Roll value={co.name} /></span></div>
          <div className="fact"><span className="flab">New customers</span><span className="fval"><Roll value={co.size} /></span></div>
          <div className="fact"><span className="flab">First-order value</span><span className="fval"><Roll value={co.aov} /></span></div>
          <div className="fact"><span className="flab">Came back in month 1</span><span className="fval" style={{ color: co.m1Color }}><Roll value={co.m1} /></span></div>
          <div className="fact"><span className="flab">Revenue per customer</span><span className="fval"><Roll value={co.rpc} /></span></div>
          <div className="fact"><span className="flab">Top first purchase</span><span className="fval"><Roll value={co.top} /></span></div>
        </div>
        <p className="why"><b>Why:</b> {co.why}</p>
      </section>

      <section className="card">
        <div>
          <h2 className="ctitle">Segments</h2>
          <p className="csub">Every customer sits in one segment, worked out each night from how often and how recently they buy.</p>
        </div>
        <div className="scroll" style={{ marginTop: 14 }}>
          <table className="t stk" style={{ minWidth: 1060 }}>
            <thead><tr><th scope="col" style={{ width: '22%' }}>Segment</th><th scope="col" style={{ width: '9%', textAlign: 'right' }}>Customers</th><th scope="col" style={{ width: '15%', paddingLeft: 24 }}>Share of revenue</th><th scope="col" style={{ width: '8%', textAlign: 'right' }}>Avg. orders</th><th scope="col" style={{ width: '10%', textAlign: 'right' }}>Since last</th><th scope="col" style={{ width: '23%', paddingLeft: 24 }}>Next step</th><th scope="col" style={{ width: '13%', textAlign: 'right' }}>Audience</th></tr></thead>
            <tbody>
              {segs.map((x, si) => (
                <tr key={x.name}>
                  <td data-m="a" style={{ whiteSpace: 'normal', lineHeight: 1.3 }}><span style={{ display: 'block' }}>{x.name}</span><span className="sub2" style={{ whiteSpace: 'normal' }}>{x.rule}</span></td>
                  <td data-m="z" className="tnum" style={{ textAlign: 'right' }}>{x.n}</td>
                  <td data-l="Share of revenue" style={{ paddingLeft: 24 }}><div style={{ display: 'flex', alignItems: 'center', gap: 10 }}><span className="share"><span style={{ '--i': si, width: x.w } as CSSProperties}></span></span><span className="tnum" style={{ width: 34, fontSize: 13.5, color: 'var(--c-3d3d3d)' }}>{x.share}</span></div></td>
                  <td data-l="Avg. orders" className="tnum" style={{ textAlign: 'right' }}>{x.avg}</td>
                  <td data-l="Since last" style={{ textAlign: 'right' }}><span className={x.ageCls}>{x.age}</span></td>
                  <td data-m="f" data-l="Next step" style={{ paddingLeft: 24, color: 'var(--c-3d3d3d)', whiteSpace: 'normal', lineHeight: 1.35, fontSize: 14.5 }}>{x.next}</td>
                  <td data-m="f" style={{ textAlign: 'right' }}>
                    {x.synced
                      ? <button className="chip c-gr" onClick={() => setAud((m) => ({ ...m, [x.name]: !m[x.name] }))} style={{ border: 0, cursor: 'pointer', fontFamily: 'inherit' }} title="Click to remove" aria-label={`${x.name} audience synced. Remove`}>Synced to Meta</button>
                      : <button className="btn" onClick={() => setAud((m) => ({ ...m, [x.name]: !m[x.name] }))} aria-label={`Sync ${x.name} as an audience`}>Sync audience</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card">
        <div className="dhead" style={{ alignItems: 'flex-start' }}>
          <div>
            <h2 className="ctitle">Customer list</h2>
            <p className="csub">Customers who ordered in the last two days, plus long-time customers who have gone quiet.</p>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10, minWidth: 0, maxWidth: '100%' }}>
            <div className="segl" role="tablist" aria-label="Customer filter">
              {tabs.map((t) => (
                <button key={t.id} className={t.cls} onClick={() => { setTab(t.id); setPage(0) }} role="tab" aria-selected={t.on}>{t.label}<span className={t.cntCls}>{t.n}</span></button>
              ))}
            </div>
            <div className="srch"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--c-6b6b6b)" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"></circle><path d="M16 16l4 4"></path></svg><input type="search" aria-label="Search customers" placeholder="Name or city" onChange={(e) => { setQ(e.target.value); setPage(0) }} /></div>
          </div>
        </div>
        <div className="scroll" style={{ marginTop: 14 }}>
          <table className="t stk" style={{ minWidth: 1000 }}>
            <thead><tr><th scope="col" style={{ width: '24%' }}>Customer</th>
              {heads.map((h) => (
                <th key={h.id} scope="col" style={{ textAlign: 'right' }}><button className={h.cls} onClick={() => { setSort(h.id); setDir(h.on ? -dir : -1); setPage(0) }} aria-label={`Sort by ${h.label}`}>{h.label}<span className={h.caret}></span></button></th>
              ))}
              <th scope="col" style={{ width: '13%', paddingLeft: 24 }}>First order</th><th scope="col" style={{ width: '12%' }}>Last order</th><th scope="col" style={{ width: '12%' }}>Segment</th><th scope="col" style={{ width: '9%' }}>Emails</th></tr></thead>
            <tbody ref={rowsRef}>
              {rows.map((c) => (
                <tr className={c.trCls} key={c.name} data-id={c.name}>
                  <td data-m="a"><div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}><span className="av" style={{ background: c.avBg, color: c.avFg }}>{c.ini}</span><span style={{ minWidth: 0, lineHeight: 1.25 }}><button className="idb" onClick={() => pick(c.name)} aria-pressed={c.on} style={{ display: 'block', maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis' }}>{c.name}</button><span className="sub2">{c.city}</span></span></div></td>
                  <td data-l="Orders" className="tnum" style={{ textAlign: 'right' }}>{c.orders}</td>
                  <td data-m="z" className="tnum" style={{ textAlign: 'right' }}>{c.spent}</td>
                  <td data-l="Avg. order" className="tnum" style={{ textAlign: 'right' }}>{c.aov}</td>
                  <td data-l="First order" className="tnum" style={{ paddingLeft: 24, color: 'var(--c-3d3d3d)' }}>{c.first}</td>
                  <td data-l="Last order" className="tnum" style={{ color: 'var(--c-3d3d3d)' }}>{c.last}</td>
                  <td data-l="Segment"><span className={c.segCls}>{c.seg}</span></td>
                  <td data-l="Emails" style={{ color: 'var(--c-3d3d3d)' }}>{c.opt}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length === 0 && <div className="empty"><span style={{ fontSize: 16 }}>No customers match</span><span style={{ fontSize: 14.5, color: 'var(--c-6b6b6b)' }}>Try a surname or a city such as Portland.</span></div>}
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginTop: 16 }}>
          <span className="tnum" style={{ fontSize: 14.5, color: 'var(--c-6b6b6b)' }}>{showing}</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button className="pg" onClick={() => stepPage(-1)} disabled={page === 0}><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"></path></svg>Prev</button>
            <span className="tnum" style={{ fontSize: 14.5 }}>{page + 1} of {pageCount}</span>
            <button className="pg" onClick={() => stepPage(1)} disabled={page >= pageCount - 1}>Next<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"></path></svg></button>
          </div>
        </div>
      </section>

      <section className="card" aria-live="polite" ref={detailRef} id="customer-detail">
        <div className="dhead">
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
            <span className="av" style={{ width: 48, height: 48, fontSize: 15, background: cu.avBg, color: cu.avFg }}>{cu.ini}</span>
            <div><h2 className="ctitle">{cu.name}</h2><p className="csub" style={{ marginTop: 2 }}>{cu.city}</p></div>
            <span className={cu.segCls}>{cu.seg}</span>
          </div>
          <button className={cu.actCls} onClick={() => setSent((m) => ({ ...m, [s[0]]: !m[s[0]] }))}>{cu.actLabel}</button>
        </div>
        <div className="facts" style={{ marginTop: 18 }}>
          <div className="fact"><span className="flab">Orders</span><span className="fval"><Roll value={cu.orders} /></span></div>
          <div className="fact"><span className="flab">Total spent</span><span className="fval"><Roll value={cu.spent} /></span></div>
          <div className="fact"><span className="flab">Avg. order</span><span className="fval"><Roll value={cu.aov} /></span></div>
          <div className="fact"><span className="flab">First order</span><span className="fval"><Roll value={cu.first} /></span></div>
          <div className="fact"><span className="flab">Last order</span><span className="fval"><Roll value={cu.last} /></span></div>
          <div className="fact"><span className="flab">Marketing emails</span><span className="fval"><Roll value={cu.opt} /></span></div>
        </div>
        {cu.recent.length > 0 && (
          <div className="scroll" style={{ marginTop: 8 }}>
            <table className="t sm stk" style={{ minWidth: 620 }}>
              <thead><tr><th scope="col" style={{ width: '16%' }}>Order</th><th scope="col" style={{ width: '20%' }}>Placed</th><th scope="col" style={{ width: '48%' }}>Items</th><th scope="col" style={{ width: '16%', textAlign: 'right' }}>Total</th></tr></thead>
              <tbody>
                {cu.recent.map((r, ri) => (
                  <tr key={r.id} className={ri >= RECENT_MAX ? 'xrow' : undefined} style={ri >= RECENT_MAX ? ({ '--x': Math.min(ri - RECENT_MAX, 12) } as CSSProperties) : undefined}><td data-m="a" className="tnum"><Link to={orderHref(r.id)} style={linkStyle}>{r.id}</Link></td><td data-m="s" className="tnum muted">{r.when}</td><td data-m="f" className="citems">{r.lines ? r.lines.map((l, k) => {
                    const href = productHrefFor(l.sku)
                    const nm = productBySku(l.sku)?.name ?? l.sku
                    const inner = <><ProductThumb sku={l.sku} size={26} radius={8} /><span>{nm}{l.qty > 1 ? ' × ' + l.qty : ''}</span></>
                    return href ? <Link key={k} to={href} className="citem" title={nm}>{inner}</Link> : <span key={k} className="citem">{inner}</span>
                  }) : r.item}</td><td data-m="z" className="tnum" style={{ textAlign: 'right' }}>{r.total}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {cu.histCount > RECENT_MAX && (
          <div style={{ marginTop: 10 }}><button className="btn" onClick={() => setShowAll((v) => !v)} aria-expanded={showAll}>{showAll ? 'Show recent orders only' : 'Show all ' + cu.histCount + ' orders'}</button></div>
        )}
        <p className="why"><b>Why:</b> {cu.why}</p>
      </section>
    </PageShell>
  )
}
