import { useRef, useState, type CSSProperties } from 'react'
import { Link } from 'react-router'
import { PageShell } from '../components/PageShell'
import { Roll } from '../components/Roll'
import { comma, kfmt } from '../lib/format'
import { useFlipRows } from '../lib/interact'
import { CAMP, CODES } from '../data/pages/marketing'
import './Marketing.css'

const NOWD = 13
const GRP: Record<string, string> = { Active: 'live', Paused: 'paused', Sent: 'done', Ended: 'done', Scheduled: 'booked' }
const TABS: [string, string][] = [['all', 'All'], ['live', 'Live'], ['paused', 'Paused'], ['done', 'Finished'], ['booked', 'Scheduled']]
const RANK: Record<string, number> = { live: 0, paused: 1, done: 2, booked: 3 }

export default function Marketing() {
  const [sel, setSel] = useState(5)
  const [tab, setTab] = useState('all')
  const [paused, setPaused] = useState<Record<number, boolean>>({})
  const [codeOn, setCodeOn] = useState<Record<string, boolean>>({})

  const stOf = (c: (typeof CAMP)[number], i: number) => {
    if (paused[i] !== undefined) return paused[i] ? 'Paused' : 'Active'
    return c[4]
  }
  const spend = CAMP.reduce((a, c) => a + c[5], 0) + 380
  const attr = CAMP.reduce((a, c) => a + c[6], 0)
  const decRev = 77742
  const kpis = [
    { label: 'Marketing spend', pre: '$', value: kfmt(spend), post: '', chip: Math.round(spend / (CAMP.reduce((a, c) => a + c[9], 0) + 380) * 100) + '% of budget', cCls: 'delta dn', note: 'Includes the $380 email platform fee' },
    { label: 'Attributed revenue', pre: '$', value: kfmt(attr), post: '', chip: Math.round(attr / decRev * 100) + '% of sales', cCls: 'delta dn', note: 'Out of $' + kfmt(decRev) + ' December sales' },
    { label: 'Blended return', pre: '', value: (decRev / spend).toFixed(1), post: '×', chip: '+0.8×', cCls: 'delta dg', note: 'All sales divided by all spend' },
    { label: 'Cost per new customer', pre: '$', value: (spend / 1180).toFixed(2), post: '', chip: '−$1.90', cCls: 'delta dg', note: '1,180 new customers so far' },
  ]
  const roasOf = (c: (typeof CAMP)[number]) => (c[5] ? c[6] / c[5] : null)
  const all = CAMP.map((c, i) => {
    const r = roasOf(c)
    const s = stOf(c, i)
    const under = !!(r !== null && c[8] && r < c[8])
    const on = sel === i
    let when: string
    if (s === 'Active') {
      const left = c[3] - NOWD
      when = left > 0 ? left + (left === 1 ? ' day left' : ' days left') : 'Ends today'
    } else if (s === 'Paused') when = paused[i] ? 'Paused today' : 'Paused 10 Dec'
    else if (s === 'Scheduled') {
      const inD = c[2] - NOWD
      when = 'Starts in ' + inD + (inD === 1 ? ' day' : ' days')
    } else when = s + ' ' + c[3] + ' Dec'
    return {
      i, g: GRP[s], name: c[0], channel: c[1], on, trCls: on ? 'on' : '',
      dates: c[2] === c[3] ? c[2] + ' Dec' : c[2] + ' – ' + c[3] + ' Dec', when,
      spend: c[5] ? '$' + comma(c[5]) : c[9] ? '$0' : '—',
      spendSub: c[9] ? Math.round(c[5] / c[9] * 100) + '% of $' + comma(c[9]) : 'No ad cost',
      rev: c[6] ? '$' + comma(c[6]) : '—', revSub: c[7] ? comma(c[7]) + ' orders' : 'Not started',
      ret: r !== null ? r.toFixed(1) + '×' : '—', retCls: under ? 'chip c-pl tnum' : 'tnum',
      retSub: c[8] ? (under ? 'Below ' + c[8] + '× target' : 'Target ' + c[8] + '×') : '',
      status: s === 'Active' ? 'Live' : s, stCls: s === 'Active' ? 'chip c-gr' : s === 'Paused' ? 'chip c-pl' : 'chip c-g',
    }
  })
  const tabs = TABS.map((t) => ({
    id: t[0], label: t[1], on: tab === t[0],
    n: all.filter((x) => t[0] === 'all' || x.g === t[0]).length,
  }))
  const rows = all
    .filter((x) => tab === 'all' || x.g === tab)
    .sort((a, b) => (RANK[a.g] - RANK[b.g]) || (CAMP[a.i][2] - CAMP[b.i][2]) || (a.i - b.i))
  const c = CAMP[sel]
  const s = stOf(c, sel)
  const r = roasOf(c)
  const under = r !== null && c[8] && r < c[8]
  const cp = {
    name: c[0], channel: c[1], status: s === 'Active' ? 'Live' : s, stCls: s === 'Active' ? 'chip c-gr' : s === 'Paused' ? 'chip c-pl' : 'chip c-g',
    dates: c[2] === c[3] ? c[2] + ' Dec' : c[2] + ' – ' + c[3] + ' Dec',
    spend: c[5] ? '$' + comma(c[5]) + (c[9] ? ' of $' + comma(c[9]) : '') : c[4] === 'Scheduled' && c[9] ? '$0 of $' + comma(c[9]) : 'Platform fee only',
    rev: c[6] ? '$' + comma(c[6]) : 'Not started', orders: c[7] ? comma(c[7]) : '—', cpa: c[5] && c[7] ? '$' + (c[5] / c[7]).toFixed(2) : '—',
    roasLong: r !== null ? r.toFixed(1) + '× vs ' + c[8] + '×' : 'No target', roasColor: under ? 'var(--c-b8154f)' : 'var(--c-141414)',
    why: c[10], canToggle: c[4] === 'Active' || c[4] === 'Paused', toggleLabel: s === 'Active' ? 'Pause campaign' : 'Resume campaign',
  }
  let live = 0
  const codes = CODES.map((k) => {
    const on = codeOn[k[0]] !== undefined ? codeOn[k[0]] : k[6] === 'on'
    if (on) live++
    const ended = k[2].indexOf('Ended') === 0
    return {
      key: k[0], code: k[0], offer: k[1], ends: k[2], uses: comma(k[3]), rev: '$' + comma(k[4]), cost: '$' + comma(k[5]), pct: (k[5] / k[4] * 100).toFixed(1) + '%',
      status: ended ? 'Expired' : on ? 'Live' : 'Off', stCls: ended ? 'chip c-g' : on ? 'chip c-gr' : 'chip c-pl',
      canToggle: !ended, toggleLabel: on ? 'Turn off' : 'Turn on', on,
    }
  })
  const dcost = CODES.reduce((a, k) => a + k[5], 0)
  const codeSummary = live + ' live · $' + kfmt(dcost) + ' given away in December'

  const rowsRef = useRef<HTMLTableSectionElement>(null)
  useFlipRows(rowsRef, rows.map((x) => x.i).join())

  return (
    <PageShell scope="pg-marketing" title="Marketing">
      <section className="ph">
        <div style={{ minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 15, color: 'var(--c-6b6b6b)' }}><Link to="/" style={{ color: 'var(--c-6b6b6b)' }}>Hollow Pine Home</Link><span aria-hidden="true">/</span><span>Marketing</span></div>
          <h1 style={{ margin: '8px 0 0', fontSize: 52, fontWeight: 400, letterSpacing: '-0.035em', lineHeight: 1.05 }}><span className="rw"><span>Marketing</span></span></h1>
          <p style={{ margin: '8px 0 0', fontSize: 16, color: 'var(--c-3d3d3d)' }}>December so far, 1 – 13 Dec · attributed revenue uses last click within 7 days</p>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}><Link className="pillbox" to="/customers">See customer segments</Link></div>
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
            <h2 className="ctitle">December campaigns</h2>
            <p className="csub">Return is revenue for every $1 of ad spend. Pick a campaign to see how it is doing.</p>
          </div>
          <div className="segl" role="tablist" aria-label="Campaign filter">
            {tabs.map((t) => (
              <button key={t.id} className={t.on ? 'segb on' : 'segb'} onClick={() => setTab(t.id)} role="tab" aria-selected={t.on}>{t.label}<span className="cnt">{t.n}</span></button>
            ))}
          </div>
        </div>
        <div className="scroll" style={{ marginTop: 14 }}>
          <table className="t stk" style={{ minWidth: 980 }}>
            <thead><tr><th scope="col" style={{ width: '27%' }}>Campaign</th><th scope="col" style={{ width: '16%' }}>When</th><th scope="col" style={{ width: '15%', textAlign: 'right' }}>Spend</th><th scope="col" style={{ width: '14%', textAlign: 'right' }}>Revenue</th><th scope="col" style={{ width: '15%', textAlign: 'right' }}>Return</th><th scope="col" style={{ width: '13%', paddingLeft: 28 }}>Status</th></tr></thead>
            <tbody ref={rowsRef}>
              {rows.map((x, ri) => (
                <tr className={x.trCls} key={x.i} data-id={x.i} style={{ '--ri': Math.min(ri, 10) } as CSSProperties}>
                  <td data-m="a"><span style={{ display: 'block', minWidth: 0, lineHeight: 1.25 }}><button className="idb" onClick={() => setSel(x.i)} aria-pressed={x.on} style={{ display: 'block', maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis' }}>{x.name}</button><span className="sub2">{x.channel}</span></span></td>
                  <td data-m="h" data-l="When" className="tnum"><span style={{ display: 'block' }}>{x.dates}</span><span className="sub2">{x.when}</span></td>
                  <td data-m="h" data-l="Spend" className="tnum" style={{ textAlign: 'right' }}>{x.spend}<span className="sub2 settle">{x.spendSub}</span></td>
                  <td data-m="h" data-l="Revenue" className="tnum" style={{ textAlign: 'right' }}>{x.rev}<span className="sub2">{x.revSub}</span></td>
                  <td data-m="h" data-l="Return" style={{ textAlign: 'right' }}><span className={x.retCls + ' settle'}>{x.ret}</span><span className="sub2 tnum settle">{x.retSub}</span></td>
                  <td data-m="z" style={{ paddingLeft: 28 }}><span key={x.status} className={x.stCls + ' xfade'}>{x.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length === 0 && <div className="empty"><span style={{ fontSize: 16 }}>No campaigns here</span><span style={{ fontSize: 14.5, color: 'var(--c-6b6b6b)' }}>Pick another filter to see the rest of December.</span></div>}
        </div>
        <div key={sel} className="detail-in" style={{ marginTop: 22 }}>
          <div className="dhead">
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}><h3 style={{ margin: 0, fontSize: 19, fontWeight: 500 }}>{cp.name}</h3><span key={cp.status} className={cp.stCls + ' xfade'}>{cp.status}</span></div>
            {cp.canToggle && <button className="btn" onClick={() => setPaused((p) => ({ ...p, [sel]: s === 'Active' }))}>{cp.toggleLabel}</button>}
          </div>
          <div className="facts" style={{ marginTop: 14 }}>
            <div className="fact"><span className="flab">Channel</span><span className="fval"><Roll value={cp.channel} /></span></div>
            <div className="fact"><span className="flab">Dates</span><span className="fval"><Roll value={cp.dates} /></span></div>
            <div className="fact"><span className="flab">Spend so far</span><span className="fval"><Roll value={cp.spend} /></span></div>
            <div className="fact"><span className="flab">Revenue</span><span className="fval"><Roll value={cp.rev} /></span></div>
            <div className="fact"><span className="flab">Orders</span><span className="fval"><Roll value={cp.orders} /></span></div>
            <div className="fact"><span className="flab">Cost per order</span><span className="fval"><Roll value={cp.cpa} /></span></div>
            <div className="fact"><span className="flab">Return vs target</span><span className="fval" style={{ color: cp.roasColor }}><Roll value={cp.roasLong} /></span></div>
          </div>
          <p className="why"><b>Why:</b> {cp.why}</p>
        </div>
      </section>

      <section className="card">
        <div className="dhead" style={{ alignItems: 'flex-start' }}>
          <div>
            <h2 className="ctitle">Discount codes</h2>
            <p className="csub">December use so far. Discount cost is the money taken off orders that used the code.</p>
          </div>
          <span className="chip c-g tnum">{codeSummary}</span>
        </div>
        <div className="scroll" style={{ marginTop: 14 }}>
          <table className="t stk" style={{ minWidth: 980 }}>
            <thead><tr><th scope="col" style={{ width: '16%' }}>Code</th><th scope="col" style={{ width: '22%' }}>Offer</th><th scope="col" style={{ width: '9%', textAlign: 'right' }}>Orders</th><th scope="col" style={{ width: '12%', textAlign: 'right' }}>Revenue</th><th scope="col" style={{ width: '12%', textAlign: 'right' }}>Discount cost</th><th scope="col" style={{ width: '11%', paddingLeft: 24 }}>Ends</th><th scope="col" style={{ width: '9%' }}>Status</th><th scope="col" style={{ width: '9%', textAlign: 'right' }}>Action</th></tr></thead>
            <tbody>
              {codes.map((k) => (
                <tr key={k.key}>
                  <td data-m="a" className="tnum" style={{ fontWeight: 500, letterSpacing: '0.02em' }}>{k.code}</td>
                  <td data-m="f" style={{ color: 'var(--c-3d3d3d)' }}>{k.offer}</td>
                  <td data-l="Orders" className="tnum" style={{ textAlign: 'right' }}>{k.uses}</td>
                  <td data-l="Revenue" className="tnum" style={{ textAlign: 'right' }}>{k.rev}</td>
                  <td data-l="Cost" className="tnum" style={{ textAlign: 'right' }}>{k.cost}<span className="sub2">{k.pct} of revenue</span></td>
                  <td data-m="h" data-l="Ends" className="tnum" style={{ paddingLeft: 24, color: 'var(--c-3d3d3d)' }}>{k.ends}</td>
                  <td data-m="z"><span key={k.status} className={k.stCls + ' xfade'}>{k.status}</span></td>
                  <td data-m="hr" style={{ textAlign: 'right' }}>{k.canToggle && <button className="btn" onClick={() => setCodeOn((m) => ({ ...m, [k.key]: !k.on }))} aria-label={`${k.toggleLabel} code ${k.code}`}>{k.toggleLabel}</button>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="why"><b>Why:</b> HOLIDAY15 and FREESHIP75 overlap: 31% of HOLIDAY15 orders were over $75 and would have shipped free anyway. Raising HOLIDAY15's minimum to $75 would save about $1,600 by 24 December.</p>
      </section>
    </PageShell>
  )
}
