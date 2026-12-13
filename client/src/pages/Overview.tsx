import { useState, type CSSProperties, type ReactNode } from 'react'
import { Link } from 'react-router'
import { PageShell } from '../components/PageShell'
import { ProductThumb } from '../components/ProductThumb'
import { customerByNameCity, customerOfOrder, customers } from '../data/people'
import { CH, P, isFreshOrder, useLiveOrders } from '../data/pages/orders'
import { customerHref, orderHref, productHrefFor } from '../lib/links'
import { MON, WD, comma, hhmm, initials, kfmt, money, pct, signed, tint } from '../lib/format'
import {
  BASE,
  D,
  DAILY_TARGET,
  GOAL,
  HAOV,
  HTOP,
  ORDERS as ORDERS0,
  PER_PAGE,
  PROMO,
  SHARE_NOW,
  SHARE_PREV,
  STOCK,
  TODAY as TODAY0,
  type DayRow,
  type OverviewOrder,
} from '../data/pages/overview'
import './Overview.css'

const dateOf = (md: string) => {
  const p = md.split('-')
  return new Date(2026, parseInt(p[0], 10) - 1, parseInt(p[1], 10))
}
const dayLong = (md: string) => {
  const d = dateOf(md)
  return WD[d.getDay()] + ' ' + d.getDate() + ' ' + MON[d.getMonth()]
}
const dayShort = (md: string) => {
  const d = dateOf(md)
  return d.getDate() + ' ' + MON[d.getMonth()]
}
const sum = (a: DayRow[], i: 1 | 2 | 3) => {
  let s = 0
  a.forEach((x) => (s += x[i]))
  return s
}
const hh = (h: number) => (h < 10 ? '0' : '') + h + ':00'
const up1 = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
/** Stagger index for CSS (`--i`) and hour-column index (`--c`). */
const vi = (i: number, k: '--i' | '--c' = '--i') => ({ [k]: i }) as CSSProperties
const dcl = (d: number) => 'delta ' + (d > 0.05 ? 'dg' : d < -0.05 ? 'dr' : 'dn')

/** Customers whose name is unique in the generated list (for orders that carry no city). */
const byUniqueName = new Map<string, number | undefined>()
for (const c of customers) byUniqueName.set(c.name, byUniqueName.has(c.name) ? undefined : c.listIndex)
const listIndexOf = (o: OverviewOrder) =>
  (customerOfOrder(o.id) ?? (o.city ? customerByNameCity(o.name, o.city) : undefined))?.listIndex ?? byUniqueName.get(o.name)

type OrderSt = 'open' | 'late' | 'return' | 'shipped' | 'refunded'
type Tab = 'fulfil' | 'late' | 'returns' | 'all'

const KPI_ICONS: Record<string, ReactNode> = {
  rev: <path d="M5 19V10M12 19V5M19 19v-6" />,
  ord: (
    <>
      <path d="M4 7.5L12 4l8 3.5v9L12 20l-8-3.5z" />
      <path d="M4 7.5l8 3.5 8-3.5M12 11v9" />
    </>
  ),
  aov: (
    <>
      <path d="M5 8h14l-1.2 11H6.2z" />
      <path d="M9 8V6.5a3 3 0 016 0V8" />
    </>
  ),
  conv: <path d="M4 5h16l-6 7.5V19l-4-2v-4.5z" />,
}

export default function Overview() {
  const live = useLiveOrders()
  const NOW_H = Math.floor(live.nowMin / 60)
  const NOW_M = live.nowMin % 60
  // Orders that arrived since load (or were created on the Orders page) join the seed.
  const liveToday = live.orders.filter((o) => o[9] === 13)
  const ORDERS: OverviewOrder[] = [
    ...liveToday.map((o): OverviewOrder => {
      const l = o[3][0]
      const p = P[l[0]]
      return {
        id: '#' + o[0], name: o[1], city: o[2], item: p[0] + (l[1] > 1 ? ' × ' + l[1] : ''), more: o[3].length - 1, channel: CH[o[4]],
        total: o[5] - o[6] + o[7], st: 'open', placed: hhmm(o[10]),
      }
    }),
    ...ORDERS0,
  ]
  const TODAY = TODAY0.slice()
  const liveRevH: number[] = TODAY0.map(() => 0)
  liveToday.forEach((o) => {
    const h = Math.floor(o[10] / 60)
    TODAY[h] += 1
    liveRevH[h] += o[5] - o[6] + o[7]
  })
  const hourRev = (h: number) => TODAY0[h] * (HAOV[h] ?? 42) + liveRevH[h]
  const [n, setPer] = useState(7)
  const [selDay, setSelDay] = useState('12-12')
  const [selHour, setSelHour] = useState(10)
  const [tab, setTab] = useState<Tab>('fulfil')
  const [q, setQ] = useState('')
  const [pageSt, setPage] = useState(0)
  const [orderSt, setOrderSt] = useState<Record<string, OrderSt>>({})
  const [po, setPo] = useState<Record<string, boolean>>({})
  // Dots that were added by a live order get a small pop (kept, so they never replay).
  const [popped, setPopped] = useState<string[]>([])

  const cur = D.slice(-n)
  const prev = D.slice(-2 * n, -n)
  const rev = sum(cur, 1), ord = sum(cur, 2), ses = sum(cur, 3)
  const pRev = sum(prev, 1), pOrd = sum(prev, 2), pSes = sum(prev, 3)
  const aov = rev / ord, pAov = pRev / pOrd, conv = (ord / ses) * 100, pConv = (pOrd / pSes) * 100
  const word = n === 7 ? '7 days' : n === 14 ? '14 days' : '30 days'

  const waveOf = (fn: (x: DayRow) => number) => {
    const vals = cur.map(fn)
    const mx = Math.max(...vals), mn = Math.min(...vals)
    return vals.map((v, i) => ({
      h: (18 + ((v - mn) / (mx - mn || 1)) * 82).toFixed(0) + '%',
      cls: i === vals.length - 1 ? 'last' : '',
    }))
  }
  const kpis = [
    { kind: 'rev', label: 'Net revenue', pre: '$', value: kfmt(rev), post: '', d: pct(rev, pRev), delta: signed(pct(rev, pRev), 1, '%'), compare: 'vs $' + kfmt(pRev) + ' in the ' + word + ' before', wave: waveOf((x) => x[1]), waveAria: 'Daily revenue over the last ' + word + ', last day highlighted' },
    { kind: 'ord', label: 'Orders', pre: '', value: comma(ord), post: '', d: pct(ord, pOrd), delta: signed(pct(ord, pOrd), 1, '%'), compare: 'vs ' + comma(pOrd) + ' in the ' + word + ' before', wave: waveOf((x) => x[2]), waveAria: 'Daily orders over the last ' + word },
    { kind: 'aov', label: 'Average order', pre: '$', value: aov.toFixed(2), post: '', d: pct(aov, pAov), delta: signed(pct(aov, pAov), 1, '%'), compare: 'vs $' + pAov.toFixed(2) + ' in the ' + word + ' before', wave: waveOf((x) => x[1] / x[2]), waveAria: 'Daily average order value over the last ' + word },
    { kind: 'conv', label: 'Conversion', pre: '', value: conv.toFixed(2), post: '%', d: (conv - pConv) * 10, delta: signed(conv - pConv, 2, ' pts'), compare: comma(ses) + ' sessions · was ' + pConv.toFixed(2) + '%', wave: waveOf((x) => x[2] / x[3]), waveAria: 'Daily conversion rate over the last ' + word },
  ]
  const periods: [number, string][] = [[7, '7D'], [14, '14D'], [30, '30D']]

  const mx = Math.max(...cur.map((x) => x[1]))
  const step = mx > 12000 ? 4000 : 2000
  const axis = Math.ceil(mx / step) * step
  const yTicks: { top: string; label: string }[] = []
  for (let v = axis; v >= 0; v -= step)
    yTicks.push({ top: ((1 - v / axis) * 100).toFixed(2) + '%', label: v === 0 ? '0' : '$' + v / 1000 + 'k' })
  const sel = cur.some((x) => x[0] === selDay) ? selDay : cur[cur.length - 1][0]
  const every = n === 7 ? 1 : n === 14 ? 2 : 5
  const selIdx = cur.map((x) => x[0]).indexOf(sel)
  const anyLow = cur.some((x) => x[0].indexOf('12-') === 0 && x[1] < DAILY_TARGET)
  const bars = cur.map((x, i) => {
    const on = x[0] === sel
    const dec = x[0].indexOf('12-') === 0
    const hP = (x[1] / axis) * 100
    const lbl = n === 7 ? WD[dateOf(x[0]).getDay()] + ' ' + dateOf(x[0]).getDate() : dayShort(x[0])
    const showX = (cur.length - 1 - i) % every === 0 && (every === 1 || Math.abs(i - selIdx) >= (n === 30 ? 2 : 1))
    return {
      date: x[0],
      on,
      h: hP.toFixed(1) + '%',
      hv: hP / 100,
      cls: 'bar' + (on ? ' sel' : dec && x[1] < DAILY_TARGET ? ' low' : ''),
      tipCls: i >= cur.length - 2 && n > 7 ? 'tip r' : i <= 1 && n > 7 ? 'tip l' : 'tip',
      tip: money(x[1]),
      tipTop: (100 - hP).toFixed(1) + '%',
      x: showX || on ? lbl : '',
      xCls: on ? 'xl on' : 'xl',
      aria: dayLong(x[0]) + ', revenue ' + money(x[1]) + (PROMO[x[0]] ? ', ' + PROMO[x[0]] : ''),
    }
  })
  const di = D.map((x) => x[0]).indexOf(sel)
  const dd = D[di], wk = D[di - 7]
  const wow = pct(dd[1], wk[1])
  const day = {
    date: dayLong(sel), rev: money(dd[1]), orders: comma(dd[2]),
    aov: '$' + (dd[1] / dd[2]).toFixed(2), conv: ((dd[2] / dd[3]) * 100).toFixed(2) + '%',
    wow: signed(wow, 1, '%'), wowColor: wow >= 0 ? 'var(--c-137a45)' : 'var(--c-b8154f)',
  }
  const promoPrev = prev.filter((x) => PROMO[x[0]])
  const promoCur = cur.filter((x) => PROMO[x[0]])
  const best = cur.reduce((a, b) => (b[1] > a[1] ? b : a))
  const names = (a: DayRow[]) => a.map((x) => PROMO[x[0]]).filter((v, i, arr) => arr.indexOf(v) === i).join(' and ')
  let why: string
  if (promoPrev.length && !promoCur.length) {
    const exP = prev.filter((x) => !PROMO[x[0]])
    const lift = pct(rev / cur.length, sum(exP, 1) / exP.length)
    why = 'the ' + word + ' before included ' + names(promoPrev) + '. Leaving ' + (promoPrev.length > 1 ? 'those days' : 'that day') + ' out, revenue per day is ' + (lift >= 0 ? 'up ' : 'down ') + Math.abs(lift).toFixed(1) + '%.'
  } else if (promoCur.length) {
    const exC = cur.filter((x) => !PROMO[x[0]])
    const exP2 = prev.filter((x) => !PROMO[x[0]])
    why = names(promoCur) + ' brought in ' + money(sum(promoCur, 1)) + '. On ordinary days revenue averaged ' + money(sum(exC, 1) / exC.length) + ', against ' + money(sum(exP2, 1) / exP2.length) + ' a day in the ' + word + ' before.'
  } else {
    why = 'best day was ' + dayLong(best[0]) + ' at ' + money(best[1]) + '.'
  }
  why = up1(why)

  // Today, by hour
  let todayOrd = 0, todayRev = 0
  for (let h = 0; h <= NOW_H; h++) {
    todayOrd += TODAY[h]
    todayRev += hourRev(h)
  }
  let restBase = Math.round((BASE[NOW_H] * (60 - NOW_M)) / 60)
  for (let h3 = NOW_H + 1; h3 < 24; h3++) restBase += BASE[h3]
  const paceOrd = todayOrd + restBase
  let baseDay = 0
  BASE.forEach((b) => (baseDay += b))
  const newest = liveToday[0]
  if (newest && isFreshOrder(newest[0])) {
    const pk = Math.floor(newest[10] / 60) + '-' + (TODAY[Math.floor(newest[10] / 60)] - 1)
    if (!popped.includes(pk)) setPopped([...popped, pk])
  }
  const hours = TODAY.map((t, hIdx) => {
    const b = BASE[hIdx], past = hIdx < NOW_H, now = hIdx === NOW_H, miss = past && b - t >= 3
    const dots: string[] = []
    for (let r = 0; r < 10; r++)
      for (let c = 0; c < 2; c++) {
        const k = (9 - r) * 2 + c
        let cls = 'dt'
        if (past) {
          if (k < t) cls += ' o'
          else if (miss && k < b) cls += ' p'
        } else if (now) {
          if (k < t) cls += ' y'
          else if (k < b) cls += ' e'
        } else if (k < b) cls += ' e'
        if (popped.includes(hIdx + '-' + k)) cls += ' pop'
        dots.push(cls)
      }
    const on = hIdx === selHour
    const spoken = past || now ? t + ' orders' + (now ? ' so far' : '') + ', last Sunday ' + b : 'last Sunday ' + b + ' orders, still to come'
    return {
      idx: hIdx, cls: on ? 'hcol on' : 'hcol', on, dots, isNow: now, isMiss: miss, missLabel: '−' + (b - t),
      label: hIdx % 3 === 0 || on || now ? hh(hIdx).slice(0, 2) : '·',
      tip: hh(hIdx) + ' · ' + spoken, aria: hh(hIdx) + ', ' + spoken,
    }
  })
  const sh = selHour, shT = TODAY[sh], shB = BASE[sh]
  let hr: { span: string; orders: string; rev: string; base: string; diff: string; diffColor: string; top: string; why: string }
  if (sh <= NOW_H) {
    const diff = shT - shB
    hr = {
      span: hh(sh) + '–' + hh((sh + 1) % 24), orders: shT + (sh === NOW_H ? ' so far' : ''), rev: money(hourRev(sh)),
      base: shB + ' orders', diff: shT === 0 && shB === 0 ? '0' : signed(diff, 0, ' orders'),
      diffColor: diff >= 0 ? 'var(--c-137a45)' : diff <= -3 ? 'var(--c-b8154f)' : 'var(--c-3d3d3d)', top: HTOP[sh] ?? 'None yet', why: '',
    }
    if (sh === 10) hr.why = 'card payments timed out from 10:12 to 10:41. 38 shoppers reached checkout and did not pay, so expect about 8 lost orders. The payment provider has confirmed it is fixed.'
    if (sh === NOW_H) {
      const projH = Math.round((shT * 60) / Math.max(1, NOW_M))
      hr.diff = 'Heading for ~' + projH
      hr.diffColor = projH >= shB ? 'var(--c-137a45)' : 'var(--c-3d3d3d)'
    }
    if (sh === 10) {
      /* keep the outage explanation */
    } else if (sh === NOW_H) hr.why = NOW_M + ' minutes in, ' + shT + ' orders against ' + shB + ' for the whole hour last Sunday, so on course for about ' + Math.round((shT * 60) / Math.max(1, NOW_M)) + '.'
    else hr.why = diff >= 0 ? 'a normal hour, at or above last Sunday.' : 'within the usual hour-to-hour swing against last Sunday.'
  } else {
    hr = {
      span: hh(sh) + '–' + hh((sh + 1) % 24), orders: 'Still to come', rev: 'Still to come', base: shB + ' orders', diff: 'None yet', diffColor: 'var(--c-3d3d3d)', top: 'None yet',
      why: 'this hour has not started. The ringed dots show last Sunday, which is the forecast for today.',
    }
  }
  hr.why = up1(hr.why)

  // December target
  const dec = D.filter((x) => x[0].indexOf('12-') === 0)
  const decRev = sum(dec, 1), mtd = decRev + todayRev
  const daysLeft = 31 - 12
  const need = (GOAL - decRev) / daysLeft
  const pace = sum(D.slice(-7), 1) / 7
  const proj = decRev + pace * daysLeft
  const parVal = (GOAL * (12 + (NOW_H + NOW_M / 60) / 24)) / 31
  const ahead = mtd - parVal
  const frac = mtd / GOAL, parFrac = parVal / GOAL
  const TN = 41, parI = Math.round(parFrac * (TN - 1))
  const ticks: { i: number; deg: string; cls: string }[] = []
  for (let ti = 0; ti < TN; ti++) {
    const f = ti / (TN - 1)
    ticks.push({ i: ti, deg: (-90 + f * 180).toFixed(2) + 'deg', cls: 'tk' + (ti === parI ? ' par' : f <= frac ? ' on' : '') })
  }
  const tgt = {
    mtd: kfmt(mtd), goal: '$' + GOAL / 1000 + 'k', pct: Math.round(frac * 100) + '%',
    need: '$' + kfmt(need), pace: '$' + kfmt(pace), proj: '$' + kfmt(proj),
    status: ahead >= 0 ? 'Ahead by $' + kfmt(ahead) : 'Behind by $' + kfmt(-ahead),
    aria: '$' + kfmt(mtd) + ' of $' + GOAL / 1000 + 'k December target, ' + Math.round(frac * 100) + ' percent. Par for today is ' + Math.round(parFrac * 100) + ' percent.',
    why: up1('the last 7 days averaged $' + kfmt(pace) + ' a day, against $' + kfmt(need) + ' needed. Sales usually fall after the last delivery date on 22 December, so treat the projection as a ceiling.'),
  }

  // Orders table
  const stOf = (o: OverviewOrder): OrderSt => orderSt[o.id] || o.st
  const inTab = (o: OverviewOrder, t: Tab) => {
    const s = stOf(o)
    if (t === 'fulfil') return s === 'open' || s === 'late'
    if (t === 'late') return s === 'late'
    if (t === 'returns') return s === 'return' || s === 'refunded'
    return true
  }
  const otabs: [Tab, string][] = [['fulfil', 'To ship'], ['late', 'Late'], ['returns', 'Returns'], ['all', 'Recent']]
  const query = q.toLowerCase()
  const list = ORDERS.filter((o) => {
    if (!inTab(o, tab)) return false
    if (!query) return true
    return (o.id + ' ' + o.name + ' ' + o.item + ' ' + o.channel).toLowerCase().indexOf(query) >= 0
  })
  const setO = (id: string, v: OrderSt | null) =>
    setOrderSt((prevM) => {
      const m = { ...prevM }
      if (v) m[id] = v
      else delete m[id]
      return m
    })
  const pageCount = Math.max(1, Math.ceil(list.length / PER_PAGE))
  const page = Math.min(pageSt, pageCount - 1)
  const rows = list.slice(page * PER_PAGE, page * PER_PAGE + PER_PAGE).map((o) => {
    const s = stOf(o), changed = !!orderSt[o.id], tn = tint(o.name)
    let status = { open: 'Ready to ship', late: 'Late · ' + o.late + ' days', return: 'Return: ' + (o.reason || ''), shipped: 'Shipped', refunded: 'Refunded' }[s]
    const stCls = { open: 'chip c-g', late: 'chip c-p', return: 'chip c-pl', shipped: 'chip c-gr', refunded: 'chip c-g' }[s]
    if (changed && s === 'shipped') status = 'Shipped just now'
    return { o, s, changed, tn, status, stCls }
  })
  const lateLeft = ORDERS.filter((o) => stOf(o) === 'late').length
  const emptyTitle = query ? 'No orders match “' + q + '”' : tab === 'late' ? 'No late orders' : tab === 'returns' ? 'No open returns' : 'Everything is shipped'
  const emptyText = query ? 'Try an order number, a surname or a product.' : 'New orders will show here as they come in.'
  const showing = list.length
    ? 'Showing ' + (page * PER_PAGE + 1) + '–' + (page * PER_PAGE + rows.length) + ' of ' + list.length + (lateLeft ? ' · ' + lateLeft + ' late' : '')
    : ''
  const stepPage = (dlt: number) => setPage(Math.max(0, Math.min(pageCount - 1, page + dlt)))

  // Stock at risk
  const stock = STOCK.map((s) => {
    const days = s.stock / s.rate, outDay = 13 + Math.floor(days)
    const gap = s.inbDay && s.inbDay > outDay
    const covered = !!(s.inbDay && s.inbDay <= outDay)
    const ordered = !!po[s.id]
    return {
      s, covered, ordered, canOrder: !covered && !ordered,
      out: 'In ' + Math.floor(days) + ' days',
      cls: covered ? 'chip c-g' : days < 7 || gap ? 'chip c-p' : 'chip c-pl',
      outDate: 'Runs out about ' + outDay + ' December',
    }
  })
  const risky = STOCK.filter((s) => {
    const od = 13 + Math.floor(s.stock / s.rate)
    return !(s.inbDay && s.inbDay <= od) && !po[s.id]
  }).length
  const riskCount = risky ? risky + ' need action' : 'All covered'

  const channels = SHARE_NOW.map((c, i) => {
    const r = rev * c[1], pr = pRev * SHARE_PREV[i][1], d = pct(r, pr)
    const sh2 = (c[1] * 100).toFixed(0) + '%'
    return { name: c[0], rev: '$' + kfmt(r), share: sh2, delta: signed(d, 1, '%'), dCls: dcl(d) }
  })

  const rangeLabel = dayShort(cur[0][0]) + ' – ' + dayShort(cur[cur.length - 1][0])
  const nowLabel = hhmm(live.nowMin)

  return (
    <PageShell scope="pg-overview" title="Overview">
      <section style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: 'space-between', gap: 20, marginTop: 18 }}>
        <div style={{ minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 15, color: 'var(--c-6b6b6b)' }}>
            <span>Hollow Pine Home</span>
            <span aria-hidden="true">/</span>
            <span>Overview</span>
          </div>
          <h1 style={{ margin: '8px 0 0', fontSize: 52, fontWeight: 400, letterSpacing: '-0.035em', lineHeight: 1.05 }}>Store overview</h1>
          <p style={{ margin: '8px 0 0', fontSize: 16, color: 'var(--c-3d3d3d)' }}>Sunday 13 December · holiday peak, 9 days to the last guaranteed delivery (22 Dec)</p>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
          <span style={{ fontSize: 15, color: 'var(--c-6b6b6b)', marginRight: 2 }}>Showing last</span>
          <div className="seg" role="group" aria-label="Reporting period">
            {periods.map(([v, label]) => (
              <button key={v} className={n === v ? 'segb on' : 'segb'} onClick={() => { setPer(v); setPage(0) }} aria-pressed={n === v}>
                {label}
              </button>
            ))}
          </div>
          <div className="pillbox" style={{ cursor: 'default', gap: 12, padding: '0 8px 0 8px' }}>
            <span className="circ dark" style={{ width: 36, height: 36 }} aria-hidden="true">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="4" y="5" width="16" height="15" rx="3" />
                <path d="M4 10h16M9 3v4M15 3v4" />
              </svg>
            </span>
            <span className="tnum" style={{ paddingRight: 12 }}>{rangeLabel}</span>
          </div>
          <button className="pillbox">All channels<span className="caret"></span></button>
        </div>
      </section>

      <section aria-label="Key figures" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(270px, 1fr))', gap: 16 }}>
        {kpis.map((k) => (
          <div key={k.kind} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 20, padding: '22px 24px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <span className="ico" aria-hidden="true">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  {KPI_ICONS[k.kind]}
                </svg>
              </span>
              <span style={{ fontSize: 16, whiteSpace: 'nowrap' }}>{k.label}</span>
              <span className={dcl(k.d)} style={{ marginLeft: 'auto' }}>{k.delta}</span>
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12 }}>
                <div className="big"><span className="cur">{k.pre}</span>{k.value}<span className="unit">{k.post}</span></div>
                <div className={n === 30 ? 'wave dense' : 'wave'} role="img" aria-label={k.waveAria}>
                  {k.wave.map((w, i) => <span key={i} className={w.cls} style={{ height: w.h, ...vi(i) }}></span>)}
                </div>
              </div>
              <div style={{ marginTop: 12, fontSize: 13.5, color: 'var(--c-6b6b6b)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{k.compare}</div>
            </div>
          </div>
        ))}
      </section>

      <section style={{ display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'stretch' }}>
        <div className="card" style={{ flex: '999 1 640px', display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
            <div>
              <h2 className="ctitle">Revenue by day</h2>
              <p className="csub">Net of refunds. Pick a day to see how it was made.</p>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 16, paddingTop: 4 }}>
              <span className="lg"><span className="sw" style={{ background: 'repeating-linear-gradient(135deg,var(--c-d6d6d6) 0 2px,var(--c-f3f3f3) 2px 5px)' }}></span>Revenue</span>
              {anyLow && <span className="lg"><span className="sw" style={{ background: 'repeating-linear-gradient(135deg,var(--c-f3a2bf) 0 2px,var(--c-fff0f5) 2px 5px)' }}></span>December day under target</span>}
              <span className="lg tnum"><span style={{ width: 18, borderTop: '1.5px dashed var(--c-9a9a9a)' }}></span>Daily target {'$' + kfmt(DAILY_TARGET)}</span>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 12, marginTop: 18 }}>
            <div style={{ position: 'relative', width: 40, flex: 'none', height: 250, paddingTop: 44 }} aria-hidden="true">
              <div style={{ position: 'relative', height: '100%' }}>
                {yTicks.map((y, i) => (
                  <span key={i} className="tnum" style={{ position: 'absolute', right: 0, top: y.top, transform: 'translateY(-50%)', fontSize: 12.5, color: 'var(--c-6b6b6b)' }}>{y.label}</span>
                ))}
              </div>
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ position: 'relative' }}>
                <div style={{ position: 'absolute', left: 0, right: 0, top: 44, bottom: 0, pointerEvents: 'none' }}>
                  {yTicks.map((y, i) => <div key={i} className="grid" style={{ top: y.top }}></div>)}
                  <div className="target" style={{ top: ((1 - DAILY_TARGET / axis) * 100).toFixed(2) + '%' }}></div>
                </div>
                <div className={n === 30 ? 'bars dense' : 'bars'}>
                  {bars.map((b, i) => (
                    <button key={b.date} className="barcol" onClick={() => setSelDay(b.date)} aria-label={b.aria} aria-pressed={b.on}>
                      <span className={b.cls} style={{ height: b.h, ...vi(i) }}></span>
                    </button>
                  ))}
                  <span
                    className={bars[selIdx].tipCls}
                    aria-hidden="true"
                    style={{
                      left: `calc((100% - ${(n - 1) * (n === 30 ? 3 : 8)}px) / ${n} * ${selIdx + 0.5} + ${selIdx * (n === 30 ? 3 : 8)}px)`,
                      top: `calc(44px + (100% - 44px) * ${(1 - bars[selIdx].hv).toFixed(4)})`,
                    }}
                  >{bars[selIdx].tip}</span>
                </div>
              </div>
              <div className={n === 30 ? 'xrow dense' : 'xrow'} aria-hidden="true">
                {bars.map((b) => <span key={b.date} className={b.xCls}>{b.x}</span>)}
              </div>
            </div>
          </div>
          <div style={{ marginTop: 22 }}>
            <div className="facts">
              <div className="fact"><span className="flab">Day</span><span className="fval">{day.date}</span></div>
              <div className="fact"><span className="flab">Revenue</span><span className="fval">{day.rev}</span></div>
              <div className="fact"><span className="flab">Orders</span><span className="fval">{day.orders}</span></div>
              <div className="fact"><span className="flab">Avg. order</span><span className="fval">{day.aov}</span></div>
              <div className="fact"><span className="flab">Conversion</span><span className="fval">{day.conv}</span></div>
              <div className="fact"><span className="flab">Week on week</span><span className="fval" style={{ color: day.wowColor }}>{day.wow}</span></div>
            </div>
            <p className="why"><b>Why:</b> {why}</p>
          </div>
        </div>

        <div className="card target-card" style={{ flex: '1 1 380px', display: 'flex', flexDirection: 'column', background: 'var(--c-141414)', color: 'var(--c-ffffff)' }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
            <div>
              <h2 className="ctitle" style={{ color: 'var(--c-ffffff)' }}>December target</h2>
              <p className="csub" style={{ color: 'var(--c-a8a8a8)' }}>Revenue so far, with today</p>
            </div>
            <span className="chip c-gr" style={{ background: 'var(--c-1f3a2a)', color: 'var(--c-8fe0b0)' }}>{tgt.status}</span>
          </div>
          <div className="gauge" style={{ marginTop: 26 }} role="img" aria-label={tgt.aria}>
            {ticks.map((t, i) => <span key={i} className={t.cls} style={{ transform: `rotate(${t.deg})`, ...vi(i) }}><i></i></span>)}
            <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, textAlign: 'center' }}>
              <div className="big" style={{ color: 'var(--c-ffffff)', fontSize: 48 }}><span className="cur" style={{ color: 'var(--c-a8a8a8)' }}>$</span>{tgt.mtd}</div>
              <div style={{ marginTop: 8, fontSize: 14, color: 'var(--c-a8a8a8)' }}>{tgt.pct} of {tgt.goal}</div>
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 18, marginTop: 18 }}>
            <span className="lg" style={{ color: 'var(--c-cfcfcf)' }}><span style={{ width: 4, height: 14, borderRadius: 2, background: 'var(--accent)' }}></span>Earned</span>
            <span className="lg" style={{ color: 'var(--c-cfcfcf)' }}><span style={{ width: 4, height: 14, borderRadius: 2, background: 'var(--c-ffffff)' }}></span>Where we should be today</span>
          </div>
          <div style={{ marginTop: 'auto', paddingTop: 24 }}>
            <div className="dfacts">
              <div className="dfact"><span className="dlab">Need / day</span><span className="dval">{tgt.need}</span></div>
              <div className="dfact"><span className="dlab">7-day pace</span><span className="dval">{tgt.pace}</span></div>
              <div className="dfact"><span className="dlab">Projected</span><span className="dval">{tgt.proj}</span></div>
            </div>
            <p className="why" style={{ color: 'var(--c-cfcfcf)' }}><b style={{ color: 'var(--c-ffffff)' }}>Why:</b> {tgt.why}</p>
          </div>
        </div>
      </section>

      <section className="card">
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16 }}>
          <div>
            <h2 className="ctitle">Today, hour by hour</h2>
            <p className="csub">Each dot is one order. Missed orders are shown only where an hour fell well short of last Sunday.</p>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', gap: '16px 28px' }}>
            <div>
              <div className="big" style={{ fontSize: 40 }}>{todayOrd}<span className="unit">orders</span></div>
              <div style={{ marginTop: 8, fontSize: 13.5, color: 'var(--c-6b6b6b)', whiteSpace: 'nowrap' }}>so far, by {nowLabel}</div>
            </div>
            <div>
              <div className="big" style={{ fontSize: 40 }}><span className="cur">$</span>{comma(todayRev)}</div>
              <div style={{ marginTop: 8, fontSize: 13.5, color: 'var(--c-6b6b6b)', whiteSpace: 'nowrap' }}>{'on pace for ~' + paceOrd + ' orders · last Sunday ' + baseDay}</div>
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 18, marginTop: 18 }}>
          <span className="lg"><span className="dt o"></span>Orders</span>
          <span className="lg"><span className="dt y"></span>This hour, so far</span>
          <span className="lg"><span className="dt e"></span>Last Sunday, still to come</span>
          <span className="lg"><span className="dt p"></span>Missed against last Sunday</span>
        </div>
        <div className="scroll" style={{ marginTop: 14, marginLeft: -8, marginRight: -8 }}>
          <div className="hm" role="group" aria-label="Orders by hour today">
            {hours.map((h) => (
              <button key={h.idx} className={h.cls} style={vi(h.idx, '--c')} onClick={() => setSelHour(h.idx)} aria-label={h.aria} title={h.tip} aria-pressed={h.on}>
                <span className="htag">
                  {h.isNow && <span className="ht now">Now</span>}
                  {h.isMiss && <span className="ht miss">{h.missLabel}</span>}
                </span>
                <span className="dots" aria-hidden="true">
                  {h.dots.map((d, i) => <span key={i} className={d}></span>)}
                </span>
                <span className="hlab">{h.label}</span>
              </button>
            ))}
          </div>
        </div>
        <div style={{ marginTop: 18 }}>
          <div className="facts">
            <div className="fact"><span className="flab">Hour</span><span className="fval">{hr.span}</span></div>
            <div className="fact"><span className="flab">Orders</span><span className="fval">{hr.orders}</span></div>
            <div className="fact"><span className="flab">Revenue</span><span className="fval">{hr.rev}</span></div>
            <div className="fact"><span className="flab">Last Sunday</span><span className="fval">{hr.base}</span></div>
            <div className="fact"><span className="flab">Difference</span><span className="fval" style={{ color: hr.diffColor }}>{hr.diff}</span></div>
            <div className="fact" style={{ gridColumn: 'span 2' }}><span className="flab">Best seller this hour</span><span className="fval">{hr.top}</span></div>
          </div>
          <p className="why"><b>Why:</b> {hr.why}</p>
        </div>
      </section>

      <section className="card">
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16 }}>
          <div>
            <h2 className="ctitle">Orders</h2>
            <p className="csub">Anything placed before 15:00 makes today's 17:00 courier. <Link to="/orders" style={{ textDecoration: 'underline', textUnderlineOffset: 3 }}>Open all orders</Link> · {live.updated}</p>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10, minWidth: 0, maxWidth: '100%' }}>
            <div className="segl" role="tablist" aria-label="Order filter">
              {otabs.map(([key, label]) => {
                let cnt = ORDERS.filter((o) => inTab(o, key) && stOf(o) !== 'refunded').length
                if (key === 'all') cnt = ORDERS.length
                const on = tab === key
                return (
                  <button key={key} className={on ? 'segb on' : 'segb'} onClick={() => { setTab(key); setPage(0) }} role="tab" aria-selected={on}>
                    {label}
                    <span className={key === 'late' && cnt > 0 && !on ? 'cnt warn' : 'cnt'}>{cnt}</span>
                  </button>
                )
              })}
            </div>
            <div className="srch">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--c-6b6b6b)" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5" /><path d="M16 16l4 4" /></svg>
              <input type="search" aria-label="Search orders" placeholder="Order, customer or product" onInput={(e) => { setQ(e.currentTarget.value || ''); setPage(0) }} />
            </div>
          </div>
        </div>
        <div className="scroll" style={{ marginTop: 14 }}>
          <table className="t" style={{ minWidth: 980 }}>
            <thead>
              <tr>
                <th scope="col" style={{ width: '11%' }}>Order<span className="sc"></span></th>
                <th scope="col" style={{ width: '15%' }}>Customer</th>
                <th scope="col" style={{ width: '21%' }}>Items</th>
                <th scope="col" style={{ width: '11%' }}>Channel</th>
                <th scope="col" style={{ width: '9%', textAlign: 'right' }}>Total<span className="sc"></span></th>
                <th scope="col" style={{ width: '16%', paddingLeft: 24 }}>Status</th>
                <th scope="col" style={{ width: '8%' }}>Placed<span className="sc"></span></th>
                <th scope="col" style={{ width: '9%', textAlign: 'right' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ o, s, changed, tn, status, stCls }) => (
                <tr key={o.id} className={isFreshOrder(Number(o.id.slice(1))) ? 'fresh' : ''}>
                  <td className="tnum"><Link className="lk" to={orderHref(o.id)}>{o.id}</Link></td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                      <span className="av" style={{ background: tn[0], color: tn[1] }}>{initials(o.name)}</span>
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{(() => { const li = listIndexOf(o); return li !== undefined ? <Link className="lk" to={customerHref(li)}>{o.name}</Link> : o.name })()}</span>
                    </div>
                  </td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                      <ProductThumb name={o.item} size={30} radius={9} style={{ flex: 'none' }} />
                      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{o.item}</span>
                      {o.more > 0 && <span className="chip c-g" style={{ height: 24, padding: '0 8px', fontSize: 12.5 }}>{'+' + o.more}</span>}
                    </div>
                  </td>
                  <td style={{ color: 'var(--c-3d3d3d)' }}>{o.channel}</td>
                  <td className="tnum" style={{ textAlign: 'right' }}>{'$' + o.total.toFixed(2)}</td>
                  <td style={{ paddingLeft: 24 }}><span className={stCls}>{status}</span></td>
                  <td className="tnum" style={{ color: 'var(--c-3d3d3d)' }}>{o.placed}</td>
                  <td style={{ textAlign: 'right' }}>
                    {(s === 'open' || s === 'late') && <button className="btn" onClick={() => setO(o.id, 'shipped')} aria-label={`Mark order ${o.id} as shipped`}>Ship</button>}
                    {s === 'return' && <button className="btn" onClick={() => setO(o.id, 'refunded')} aria-label={`Approve return for order ${o.id}`}>Approve</button>}
                    {changed && <button className="lnk" onClick={() => setO(o.id, null)} aria-label={`Undo the change to order ${o.id}`}>Undo</button>}
                    {!changed && (s === 'shipped' || s === 'refunded') && (
                      <button className="act" aria-label={`More actions for order ${o.id}`}>
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="1.8" /><circle cx="12" cy="12" r="1.8" /><circle cx="19" cy="12" r="1.8" /></svg>
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length === 0 && (
            <div style={{ height: 240, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 6, textAlign: 'center' }}>
              <span style={{ fontSize: 16 }}>{emptyTitle}</span>
              <span style={{ fontSize: 14.5, color: 'var(--c-6b6b6b)' }}>{emptyText}</span>
            </div>
          )}
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginTop: 16 }}>
          <span className="tnum" style={{ fontSize: 14.5, color: 'var(--c-6b6b6b)' }}>{showing}</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button className="pg" onClick={() => stepPage(-1)} disabled={page === 0}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6" /></svg>Prev
            </button>
            <span className="tnum" style={{ fontSize: 14.5 }}>{page + 1} of {pageCount}</span>
            <button className="pg" onClick={() => stepPage(1)} disabled={page >= pageCount - 1}>
              Next<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
            </button>
          </div>
        </div>
      </section>

      <section style={{ display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'stretch' }}>
        <div className="card" style={{ flex: '3 1 720px' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
            <div>
              <h2 className="ctitle">Stock at risk</h2>
              <p className="csub">Only products with under two weeks of stock at the current 7-day sales rate.</p>
            </div>
            <span className="chip c-pl">{riskCount}</span>
          </div>
          <div className="scroll" style={{ marginTop: 14 }}>
            <table className="t tight" style={{ minWidth: 700 }}>
              <thead>
                <tr>
                  <th scope="col" style={{ width: '31%' }}>Product</th>
                  <th scope="col" style={{ width: '8%', textAlign: 'right' }}>Stock</th>
                  <th scope="col" style={{ width: '9%', textAlign: 'right' }}>Per day</th>
                  <th scope="col" style={{ width: '19%', paddingLeft: 24 }}>Runs out<span className="sc"></span></th>
                  <th scope="col" style={{ width: '18%' }}>Inbound</th>
                  <th scope="col" style={{ width: '15%', textAlign: 'right' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {stock.map(({ s, covered, ordered, canOrder, out, cls, outDate }) => (
                  <tr key={s.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                        <ProductThumb sku={s.sku} name={s.name} size={38} radius={12} />
                        <span style={{ display: 'flex', flexDirection: 'column', minWidth: 0, lineHeight: 1.3 }}>
                          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{productHrefFor(s.sku) ? <Link className="lk" to={productHrefFor(s.sku) as string}>{s.name}</Link> : s.name}</span>
                          <span style={{ fontSize: 12.5, color: 'var(--c-6b6b6b)' }}>{s.sku}</span>
                        </span>
                      </div>
                    </td>
                    <td className="tnum" style={{ textAlign: 'right' }}>{comma(s.stock)}</td>
                    <td className="tnum" style={{ textAlign: 'right' }}>{s.rate.toFixed(1)}</td>
                    <td style={{ paddingLeft: 24 }}><span className={cls} title={outDate}>{out}</span></td>
                    <td className="tnum" style={{ color: 'var(--c-3d3d3d)' }}>{s.inb}</td>
                    <td style={{ textAlign: 'right' }}>
                      {canOrder && <button className="btn solid" onClick={() => setPo((m) => ({ ...m, [s.id]: true }))} aria-label={`Draft a purchase order for ${s.name}`}>Reorder</button>}
                      {ordered && (
                        <button
                          className="chip c-gr"
                          onClick={() => setPo((m) => { const c = { ...m }; delete c[s.id]; return c })}
                          aria-label={`Purchase order drafted for ${s.name}. Cancel draft`}
                          title="Purchase order drafted. Click to cancel"
                          style={{ border: 0, cursor: 'pointer', fontFamily: 'inherit' }}
                        >Drafted</button>
                      )}
                      {covered && <span style={{ fontSize: 14, color: 'var(--c-6b6b6b)' }}>Covered</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card" style={{ flex: '2 1 460px' }}>
          <div>
            <h2 className="ctitle">Revenue by channel</h2>
            <p className="csub tnum">{rangeLabel}, against the {word} before</p>
          </div>
          <div className="scroll" style={{ marginTop: 14 }}>
            <table className="t" style={{ minWidth: 420 }}>
              <thead>
                <tr>
                  <th scope="col" style={{ width: '30%' }}>Channel</th>
                  <th scope="col" style={{ width: '21%', textAlign: 'right' }}>Revenue</th>
                  <th scope="col" style={{ width: '25%', paddingLeft: 20 }}>Share</th>
                  <th scope="col" style={{ width: '24%', textAlign: 'right' }}>Change</th>
                </tr>
              </thead>
              <tbody>
                {channels.map((c, ci) => (
                  <tr key={c.name}>
                    <td>{c.name}</td>
                    <td className="tnum" style={{ textAlign: 'right' }}>{c.rev}</td>
                    <td style={{ paddingLeft: 20 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <span className="share" role="img" aria-label={`${c.share} of revenue`}><span style={{ width: c.share, ...vi(ci) }}></span></span>
                        <span className="tnum" style={{ width: 34, fontSize: 13.5, color: 'var(--c-3d3d3d)' }}>{c.share}</span>
                      </div>
                    </td>
                    <td style={{ textAlign: 'right' }}><span className={c.dCls}>{c.delta}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="facts" style={{ marginTop: 20 }}>
            <div className="fact"><span className="flab">Returning customers</span><span className="fval">34% of orders</span></div>
            <div className="fact"><span className="flab">Refunds</span><span className="fval">{'$' + kfmt(rev * 0.021) + ' · 2.1%'}</span></div>
          </div>
          <p className="why"><b>Why:</b> Instagram Shop is gaining share from the gift-guide reels posted on 3 December.</p>
        </div>
      </section>
    </PageShell>
  )
}
