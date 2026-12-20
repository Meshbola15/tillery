import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { Link } from 'react-router'
import { PageShell } from '../components/PageShell'
import { Roll } from '../components/Roll'
import { useToast } from '../components/useToast'
import { comma, kfmt, signed } from '../lib/format'
import { M, PROJ, SAVED, WHY } from '../data/pages/reports'
import './Reports.css'

type MKey = 'gross' | 'disc' | 'ret' | 'net' | 'cogs' | 'gp' | 'ship' | 'fees' | 'mk' | 'contrib' | 'orders'

const csvCell = (s: string) => (/[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s)

export default function Reports() {
  const toast = useToast()
  const [sel, setSel] = useState(5)
  const [ran, setRan] = useState<Record<number, string>>({})
  const [running, setRunning] = useState<Record<number, boolean>>({})
  const timers = useRef<number[]>([])
  useEffect(() => () => timers.current.forEach(clearTimeout), [])
  const runNow = (i: number) => {
    setRunning((m) => ({ ...m, [i]: true }))
    timers.current.push(window.setTimeout(() => {
      const t = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'America/Los_Angeles' }).format(new Date())
      setRunning((m) => ({ ...m, [i]: false }))
      setRan((m) => ({ ...m, [i]: t }))
    }, 1400))
  }

  const sum = (k: MKey) => M.reduce((a, m) => a + m[k], 0)
  const net = sum('net'), gp = sum('gp'), contrib = sum('contrib')
  const ly = M.slice(0, 5).reduce((a, m) => a + m.ly, 0)
  const net5 = M.slice(0, 5).reduce((a, m) => a + m.net, 0)
  const kpis = [
    { label: 'Net sales', pre: '$', value: kfmt(net), post: '', chip: signed((net5 / ly - 1) * 100, 1, '%'), cCls: 'delta dg', note: 'July to November, against last year' },
    { label: 'Gross margin', pre: '', value: ((gp / net) * 100).toFixed(1), post: '%', chip: '−0.9 pts', cCls: 'delta dr', note: 'Black Friday discounts in November' },
    { label: 'Contribution', pre: '$', value: kfmt(contrib), post: '', chip: ((contrib / net) * 100).toFixed(1) + '%', cCls: 'delta dn', note: 'After product, shipping, fees and ads' },
    { label: 'Orders', pre: '', value: comma(sum('orders')), post: '', chip: '$' + (net / sum('orders')).toFixed(2) + ' avg', cCls: 'delta dn', note: 'Average order across six months' },
  ]
  const axis = 220000, step = 50000
  const yTicks: { top: string; label: string }[] = []
  for (let v = 200000; v >= 0; v -= step) yTicks.push({ top: ((1 - v / axis) * 100).toFixed(2) + '%', label: v ? '$' + v / 1000 + 'k' : '0' })
  const X = (i: number) => ((i + 0.5) / M.length) * 600
  const Y = (v: number) => (1 - v / axis) * 100
  const path = (vals: number[], from: number) => vals.map((v, k) => (k ? 'L' : 'M') + X(from + k).toFixed(1) + ' ' + Y(v).toFixed(2)).join(' ')
  const closed = M.slice(0, 5)
  const lines = {
    ly: path(M.map((m) => m.ly), 0),
    net: path(closed.map((m) => m.net), 0),
    proj: path([M[4].net, PROJ], 4),
    ct: path(closed.map((m) => m.contrib), 0),
  }
  const dots: { left: string; top: string; size: string; bg: string; bd: string; mi: number }[] = []
  M.forEach((m, i) => {
    const sz = sel === i ? '13px' : '9px'
    const dec = m.m === 'Dec'
    const add = (v: number, c: string, hollow?: boolean) =>
      dots.push({ left: (X(i) / 6).toFixed(3) + '%', top: Y(v).toFixed(2) + '%', size: sz, bg: hollow ? 'var(--c-ffffff)' : c, bd: hollow ? c : 'var(--c-ffffff)', mi: i })
    add(m.ly, '#D97A1E')
    if (!dec) add(m.contrib, '#1E9E5A')
    add(dec ? PROJ : m.net, '#2E5BD8', dec)
  })
  const bars = M.map((m, i) => {
    const on = sel === i, dec = m.m === 'Dec'
    const topV = Math.max(m.net, m.ly, dec ? PROJ : 0)
    const yo = ((dec ? PROJ : m.net) / m.ly - 1) * 100
    return {
      m: m.m, on, colBg: on ? 'color-mix(in srgb, var(--ink) 6%, transparent)' : 'transparent',
      yoy: signed(yo, 0, '%') + (dec ? ' projected' : ' vs 2025'),
      tipCls: dec ? 'tip r' : 'tip',
      tip: dec ? '$' + kfmt(m.net) + ' so far · on pace for $' + kfmt(PROJ) : '$' + kfmt(m.net) + ' · 2025 $' + kfmt(m.ly),
      tipTop: ((1 - topV / axis) * 100).toFixed(1) + '%',
      xc: on ? 'var(--c-141414)' : 'var(--c-6b6b6b)', xw: on ? '600' : '400',
      aria: m.m + ' net sales $' + kfmt(m.net) + ', last year $' + kfmt(m.ly),
    }
  })
  const s = M[sel], dec = s.m === 'Dec'
  const yoy = dec ? (PROJ / s.ly - 1) * 100 : (s.net / s.ly - 1) * 100
  const MONTHS: Record<string, string> = { Jul: 'July', Aug: 'August', Sep: 'September', Oct: 'October', Nov: 'November' }
  const mo = {
    name: dec ? 'December, 1–12' : MONTHS[s.m],
    net: '$' + comma(s.net),
    yoy: dec ? signed(yoy, 1, '%') + ' projected' : signed(yoy, 1, '%'),
    yoyColor: yoy >= 0 ? 'var(--c-137a45)' : 'var(--c-b8154f)',
    orders: comma(s.orders),
    gm: ((s.gp / s.net) * 100).toFixed(1) + '%',
    contrib: '$' + comma(s.contrib) + ' · ' + ((s.contrib / s.net) * 100).toFixed(1) + '%',
    why: WHY[s.m],
  }
  const cols = [...M, null]
  const heads = cols.map((m, i) => {
    const on = i === sel
    return { label: m ? (m.m === 'Dec' ? 'Dec 1–12' : m.m) : 'Jul – Dec', color: on ? 'var(--c-141414)' : 'var(--c-6b6b6b)', fw: on || !m ? '500' : '400', bg: on ? 'var(--accent-wash)' : 'transparent' }
  })
  const LINES: [string, MKey | 'pct', number, number][] = [
    ['Gross sales', 'gross', 1, 0], ['Discounts', 'disc', -1, 0], ['Returns', 'ret', -1, 0], ['Net sales', 'net', 1, 1], ['Product cost', 'cogs', -1, 0], ['Gross profit', 'gp', 1, 1],
    ['Shipping and packing', 'ship', -1, 0], ['Payment fees', 'fees', -1, 0], ['Marketing', 'mk', -1, 0], ['Contribution', 'contrib', 1, 1], ['Contribution margin', 'pct', 0, 0], ['Orders', 'orders', 0, 0],
  ]
  const pl = LINES.map((L) => {
    const cells = cols.map((m, i) => {
      let val: string
      if (L[1] === 'pct') val = m ? ((m.contrib / m.net) * 100).toFixed(1) + '%' : ((contrib / net) * 100).toFixed(1) + '%'
      else {
        const raw = m ? m[L[1]] : sum(L[1])
        val = L[1] === 'orders' ? comma(raw) : (L[2] < 0 ? '−' : '') + '$' + comma(raw)
      }
      return { v: val, bg: i === sel ? 'var(--accent-wash)' : 'transparent', color: L[2] < 0 ? 'var(--c-3d3d3d)' : 'var(--c-141414)' }
    })
    return { label: L[0], cells, fw: L[3] ? '500' : '400', color: L[3] ? 'var(--c-141414)' : 'var(--c-3d3d3d)' }
  })

  const exportCsv = () => {
    const rows = [['Line', ...heads.map((h) => h.label)], ...pl.map((r) => [r.label, ...r.cells.map((c) => c.v)])]
    const csv = rows.map((r) => r.map(csvCell).join(',')).join('\r\n') + '\r\n'
    const url = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }))
    const a = document.createElement('a')
    a.href = url
    a.download = 'profit-and-loss-jul-dec-2026.csv'
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    toast('Profit and loss downloaded as CSV')
  }

  return (
    <PageShell scope="pg-reports" title="Reports">
      <section className="ph">
        <div style={{ minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 15, color: 'var(--c-6b6b6b)' }}>
            <Link to="/" style={{ color: 'var(--c-6b6b6b)' }}>Hollow Pine Home</Link>
            <span aria-hidden="true">/</span>
            <span>Reports</span>
          </div>
          <h1 style={{ margin: '8px 0 0', fontSize: 52, fontWeight: 400, letterSpacing: '-0.035em', lineHeight: 1.05 }}><span className="rw"><span>Reports</span></span></h1>
          <p style={{ margin: '8px 0 0', fontSize: 16, color: 'var(--c-3d3d3d)' }}>July – December 2026 · December covers the 1st to the 12th, today is not closed yet</p>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
          <Link className="pillbox" to="/products">Product report</Link>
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
              <div className="big"><span className="cur">{k.pre}</span>{k.value}<span className="unit">{k.post}</span></div>
              <div style={{ marginTop: 12, fontSize: 13.5, color: 'var(--c-6b6b6b)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{k.note}</div>
            </div>
          </div>
        ))}
      </section>

      <section className="card">
        <div className="dhead" style={{ alignItems: 'flex-start' }}>
          <div>
            <h2 className="ctitle">Net sales by month</h2>
            <p className="csub">This year against last year, with what was left as contribution. Pick a month to highlight it in the profit and loss below.</p>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, paddingTop: 4 }}>
            <span className="lg"><span style={{ width: 20, height: 3, borderRadius: 2, background: '#2E5BD8' }} />2026 net sales</span>
            <span className="lg"><span style={{ width: 20, height: 3, borderRadius: 2, background: '#D97A1E' }} />2025 net sales</span>
            <span className="lg"><span style={{ width: 20, height: 3, borderRadius: 2, background: '#1E9E5A' }} />2026 contribution</span>
            <span className="lg"><span style={{ width: 20, height: 0, borderTop: '2.5px dashed #2E5BD8' }} />December projection</span>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 12, marginTop: 18 }}>
          <div style={{ position: 'relative', width: 44, flex: 'none', height: 280, paddingTop: 40 }} aria-hidden="true">
            <div style={{ position: 'relative', height: '100%' }}>
              {yTicks.map((y) => (
                <span key={y.label} className="tnum" style={{ position: 'absolute', right: 0, top: y.top, transform: 'translateY(-50%)', fontSize: 12.5, color: 'var(--c-6b6b6b)' }}>{y.label}</span>
              ))}
            </div>
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ position: 'relative', height: 280, paddingTop: 40 }}>
              <div style={{ position: 'relative', height: '100%' }}>
                <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
                  {yTicks.map((y) => <div key={y.label} className="grid" style={{ top: y.top }} />)}
                </div>
                <div style={{ position: 'absolute', inset: 0, display: 'flex' }}>
                  <span className="hl" aria-hidden="true" style={{ '--k': sel, '--n': bars.length } as CSSProperties} />
                  {bars.map((b, i) => (
                    <button key={b.m} onClick={() => setSel(i)} aria-pressed={b.on} aria-label={b.aria} style={{ position: 'relative', flex: 1, minWidth: 0, height: '100%', border: 0, padding: 0, borderRadius: '14px 14px 0 0', background: 'transparent', cursor: 'pointer' }} />
                  ))}
                  <span className={bars[sel].tipCls + ' tt'} style={{ '--k': sel, '--n': bars.length, top: bars[sel].tipTop } as CSSProperties}>{bars[sel].tip}</span>
                </div>
                <svg viewBox="0 0 600 100" preserveAspectRatio="none" aria-hidden="true" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', overflow: 'visible', pointerEvents: 'none' }}>
                  <path className="ln ln-ly" d={lines.ly} fill="none" stroke="#D97A1E" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
                  <path className="ln ln-ct" d={lines.ct} fill="none" stroke="#1E9E5A" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
                  <path className="ln-proj" d={lines.proj} fill="none" stroke="#2E5BD8" strokeWidth="2.5" strokeDasharray="7 6" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
                  <path className="ln ln-net" d={lines.net} fill="none" stroke="#2E5BD8" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
                </svg>
                <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }} aria-hidden="true">
                  {dots.map((d, i) => (
                    <span key={i} className="pt" style={{ '--m': d.mi, position: 'absolute', left: d.left, top: d.top, width: d.size, height: d.size, borderRadius: '50%', background: d.bg, border: '2px solid ' + d.bd, transform: 'translate(-50%, -50%)' } as CSSProperties} />
                  ))}
                </div>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 0, marginTop: 10 }} aria-hidden="true">
              {bars.map((b) => (
                <span key={b.m} style={{ flex: 1, minWidth: 0, textAlign: 'center', fontSize: 13, color: b.xc, fontWeight: b.xw }}>
                  {b.m}
                  <span className="sub2 tnum" style={{ fontWeight: 400, whiteSpace: 'nowrap' }}>{b.yoy.split(' ')[0]}<span className="wide-only"> {b.yoy.split(' ').slice(1).join(' ')}</span></span>
                </span>
              ))}
            </div>
          </div>
        </div>
        <div className="facts" style={{ marginTop: 22 }}>
          <div className="fact"><span className="flab">Month</span><span className="fval"><Roll value={mo.name} /></span></div>
          <div className="fact"><span className="flab">Net sales</span><span className="fval"><Roll value={mo.net} /></span></div>
          <div className="fact"><span className="flab">vs last year</span><span className="fval" style={{ color: mo.yoyColor }}><Roll value={mo.yoy} /></span></div>
          <div className="fact"><span className="flab">Orders</span><span className="fval"><Roll value={mo.orders} /></span></div>
          <div className="fact"><span className="flab">Gross margin</span><span className="fval"><Roll value={mo.gm} /></span></div>
          <div className="fact"><span className="flab">Contribution</span><span className="fval"><Roll value={mo.contrib} /></span></div>
        </div>
        <p className="why"><b>Why:</b> {mo.why}</p>
      </section>

      <section className="card">
        <div className="dhead" style={{ alignItems: 'flex-start' }}>
          <div>
            <h2 className="ctitle">Profit and loss</h2>
            <p className="csub">Contribution is what is left after product cost, shipping and packing, payment fees and marketing. Rent and salaries are not included.</p>
          </div>
          <button className="btn" onClick={exportCsv}>Export as CSV</button>
        </div>
        <div className="scroll" style={{ marginTop: 14 }}>
          <table className="t sm pl pin" style={{ minWidth: 1060 }}>
            <thead>
              <tr>
                <th scope="col" style={{ width: '19%' }}>Line</th>
                {heads.map((h) => (
                  <th key={h.label} scope="col" style={{ textAlign: 'right', color: h.color, fontWeight: h.fw, background: h.bg }}>{h.label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {pl.map((r) => (
                <tr key={r.label}>
                  <td style={{ fontWeight: r.fw, color: r.color }}>{r.label}</td>
                  {r.cells.map((x, i) => (
                    <td key={i} className="tnum" style={{ textAlign: 'right', fontWeight: r.fw, background: x.bg, color: x.color }}>{x.v}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card">
        <div>
          <h2 className="ctitle">Saved reports</h2>
          <p className="csub">Reports that run on a schedule and go to the people listed.</p>
        </div>
        <div className="scroll" style={{ marginTop: 14 }}>
          <table className="t stk" style={{ minWidth: 980 }}>
            <thead>
              <tr>
                <th scope="col" style={{ width: '31%' }}>Report</th>
                <th scope="col" style={{ width: '15%' }}>Runs</th>
                <th scope="col" style={{ width: '19%' }}>Sent to</th>
                <th scope="col" style={{ width: '14%' }}>Last run</th>
                <th scope="col" style={{ width: '8%' }}>Format</th>
                <th scope="col" style={{ width: '13%', textAlign: 'right' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {SAVED.map((r, i) => {
                const didRun = !!ran[i]
                const busy = !!running[i]
                return (
                  <tr key={r[0]}>
                    <td data-m="f"><span style={{ display: 'block' }}>{r[0]}</span><span className="sub2">{r[1]}</span></td>
                    <td data-m="h" data-l="Runs" style={{ color: 'var(--c-3d3d3d)' }}>{r[2]}</td>
                    <td data-m="h" data-l="Sent to" style={{ color: 'var(--c-3d3d3d)' }}>{r[3]}</td>
                    <td data-m="h" data-l="Last run" className="tnum" style={{ color: 'var(--c-3d3d3d)' }}>{didRun ? 'Today, ' + ran[i] : r[4]}</td>
                    <td data-m="h" data-l="Format"><span className="chip c-g">{r[5]}</span></td>
                    <td data-m="f" style={{ textAlign: 'right' }}>
                      {didRun ? (
                        <span key="done" className="chip c-gr xfade">Sent just now · {ran[i]}</span>
                      ) : busy ? (
                        <span key="busy" className="chip c-g xfade" role="status"><span className="spin" aria-hidden="true" />Running…</span>
                      ) : (
                        <button className="btn" onClick={() => runNow(i)} aria-label={'Run ' + r[0] + ' now'}>Run now</button>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </section>
    </PageShell>
  )
}
