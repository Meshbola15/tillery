import { useState } from 'react'
import { CAT, CUSTS, type CatTuple, type CustTuple, type LineTuple } from '../data/pages/orders'
import { ProductThumb } from './ProductThumb'
import { initials, money2, tint } from '../lib/format'
import './CreateOrderModal.css'

/** What the modal hands back when the form is submitted. */
export interface NewOrder {
  id: number
  name: string
  city: string
  /** Number of orders this customer has now, including this one */
  orders: number
  /** [catalogue index, qty] */
  lines: LineTuple[]
  sub: number
  disc: number
  ship: number
  exp: boolean
  pickup: boolean
  pay: string
  code: string
  sub2: string
}

interface Props {
  /** Order number the new order will get */
  nextId: number
  onClose: () => void
  onCreate: (order: NewOrder) => void
  /** Catalogue rows: [name, sku, price, stock, status]. Defaults to the Orders seed catalogue. */
  catalog?: CatTuple[]
  /** Customers: [name, city, orders so far]. Defaults to the Orders seed customers. */
  customers?: CustTuple[]
}

interface Cust {
  name: string
  city: string
  orders: number
}

const SearchIcon = ({ stroke = 'var(--c-6b6b6b)' }: { stroke?: string }) => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="2" strokeLinecap="round" aria-hidden="true">
    <circle cx="11" cy="11" r="6.5"></circle>
    <path d="M16 16l4 4"></path>
  </svg>
)

const SHIPS: [string, string][] = [['std', 'Standard'], ['exp', 'Express'], ['pick', 'Studio pickup']]
const CODES: [string, string][] = [['', 'None'], ['HOLIDAY15', 'HOLIDAY15'], ['WELCOME10', 'WELCOME10']]
const PAYS: [string, string][] = [['paid', 'Mark as paid'], ['invoice', 'Send invoice']]

export function CreateOrderModal({ nextId, onClose, onCreate, catalog = CAT, customers = CUSTS }: Props) {
  const [coQ, setCoQ] = useState('')
  const [cust, setCust] = useState<Cust | null>(null)
  const [isNew, setIsNew] = useState(false)
  const [nn, setNn] = useState('')
  const [nc, setNc] = useState('')
  const [coPq, setCoPq] = useState('')
  const [coLines, setCoLines] = useState<LineTuple[]>([])
  const [coShip, setCoShip] = useState('std')
  const [coCode, setCoCode] = useState('')
  const [coPay, setCoPay] = useState('paid')
  const [tried, setTried] = useState(false)

  const lines = coLines.map((l) => ({ p: catalog[l[0]], i: l[0], q: l[1] }))
  const sub = lines.reduce((a, l) => a + l.p[2] * l.q, 0)
  let disc = 0
  let codeHint = 'Codes apply to the items, not shipping.'
  let codeColor = 'var(--c-6b6b6b)'
  if (coCode === 'HOLIDAY15') {
    if (sub >= 60) {
      disc = Math.round(sub * 15) / 100
      codeHint = '15% off, saving ' + money2(disc) + '.'
    } else {
      codeHint = 'Needs $60 of items. Add ' + money2(60 - sub) + ' more.'
      codeColor = 'var(--c-b8154f)'
    }
  }
  if (coCode === 'WELCOME10') {
    if (isNew || (cust && cust.orders === 0)) {
      disc = Math.round(sub * 10) / 100
      codeHint = '10% off a first order, saving ' + money2(disc) + '.'
    } else {
      codeHint = 'First orders only, and this customer has ordered before.'
      codeColor = 'var(--c-b8154f)'
    }
  }
  const after = sub - disc
  const ship = coShip === 'exp' ? 14 : coShip === 'pick' ? 0 : after >= 75 || !lines.length ? 0 : 7.5
  const shipHint =
    coShip === 'exp'
      ? '$14.00, arrives in 1–2 days.'
      : coShip === 'pick'
        ? 'Free. Ready at the studio from 10:00 tomorrow.'
        : after >= 75
          ? 'Free over $75. Arrives in 3–5 days.'
          : '$7.50, free over $75. ' + (lines.length ? 'Add ' + money2(75 - after) + ' for free shipping.' : '')
  const total = after + ship
  const q = coQ.toLowerCase().trim()
  const custSugg = q ? customers.filter((c) => (c[0] + ' ' + c[1]).toLowerCase().indexOf(q) >= 0).slice(0, 4) : []
  const pq = coPq.toLowerCase().trim()
  const prodSugg = pq
    ? catalog
        .map((p, i) => [p, i] as const)
        .filter((x) => x[0][4] === 'Active' && (x[0][0] + ' ' + x[0][1]).toLowerCase().indexOf(pq) >= 0)
        .slice(0, 5)
    : []
  const hasCust = !!cust || (isNew && nn.trim().length > 1 && nc.trim().length > 2)
  const custErr = tried && !hasCust
  const itemErr = tried && !lines.length
  const tn = cust ? tint(cust.name) : ['var(--c-eeeeee)', 'var(--c-333333)']
  const items = lines.reduce((a, l) => a + l.q, 0)

  const addProduct = (i: number) => {
    const ls = coLines.map((l) => l.slice() as LineTuple)
    const f = ls.filter((l) => l[0] === i)[0]
    if (f) f[1] += 1
    else ls.push([i, 1])
    setCoLines(ls)
    setCoPq('')
  }
  const setLine = (i: number, d: number) =>
    setCoLines(coLines.map((l) => (l[0] === i ? ([l[0], Math.max(1, l[1] + d)] as LineTuple) : l)))

  const submit = () => {
    if (!hasCust || !lines.length) {
      setTried(true)
      return
    }
    const c = cust || { name: nn.trim(), city: nc.trim(), orders: 0 }
    onCreate({
      id: nextId,
      name: c.name,
      city: c.city,
      orders: c.orders + 1,
      lines: coLines.map((l) => l.slice() as LineTuple),
      sub,
      disc,
      ship,
      exp: coShip === 'exp',
      pickup: coShip === 'pick',
      pay: coPay === 'paid' ? 'Paid by card, phone order' : 'Invoice sent, due 20 Dec',
      code: disc ? coCode : '',
      sub2: c.name + ' · ' + money2(total) + ' · ' + items + (items === 1 ? ' item' : ' items'),
    })
  }

  const seg = (opts: [string, string][], cur: string, set: (v: string) => void) =>
    opts.map((o) => (
      <button key={o[0]} className={cur === o[0] ? 'segb on' : 'segb'} onClick={() => set(o[0])} aria-pressed={cur === o[0]}>
        {o[1]}
      </button>
    ))

  return (
    <div className="co-modal">
      <div className="ov">
        <div className="modal" role="dialog" aria-modal="true" aria-labelledby="co-title">
          <div className="mh">
            <div>
              <h2 id="co-title" className="ctitle">Create order</h2>
              <p className="csub">For phone, email and in-person sales. Stock is reserved as soon as the order is created.</p>
            </div>
            <button className="circ sm" onClick={onClose} aria-label="Close">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18"></path>
              </svg>
            </button>
          </div>
          <div className="mb">
            <div className="fld">
              <span className="lab">Customer</span>
              {cust && (
                <div className="pickd">
                  <span className="av" style={{ width: 40, height: 40, fontSize: 13, background: tn[0], color: tn[1] }}>{initials(cust.name)}</span>
                  <span style={{ flex: 1, minWidth: 0, lineHeight: 1.3 }}>
                    <span style={{ display: 'block', fontSize: 15.5 }}>{cust.name}</span>
                    <span className="hint">
                      {cust.city + ' · ' + (cust.orders ? cust.orders + (cust.orders === 1 ? ' order' : ' orders') + ' so far' : 'New customer')}
                    </span>
                  </span>
                  <button
                    className="btn"
                    onClick={() => {
                      setCust(null)
                      if (coCode === 'WELCOME10') setCoCode('')
                    }}
                  >
                    Change
                  </button>
                </div>
              )}
              {!cust && !isNew && (
                <>
                  <div className="ico-in">
                    <SearchIcon />
                    <input className={custErr ? 'inp bad' : 'inp'} type="search" aria-label="Search customers" placeholder="Search by name or city" value={coQ} onChange={(e) => setCoQ(e.target.value)} />
                  </div>
                  {!!q && (
                    <div className="sugg">
                      {custSugg.map((c, k) => {
                        const t = tint(c[0])
                        return (
                          <button
                            key={k}
                            className="sgi"
                            onClick={() => {
                              setCust({ name: c[0], city: c[1], orders: c[2] })
                              setCoQ('')
                              setIsNew(false)
                            }}
                          >
                            <span className="av" style={{ background: t[0], color: t[1] }}>{initials(c[0])}</span>
                            <span style={{ flex: 1, minWidth: 0, lineHeight: 1.3 }}>
                              <span style={{ display: 'block' }}>{c[0]}</span>
                              <span className="hint">{c[1]}</span>
                            </span>
                            <span className="hint tnum">{c[2] + (c[2] === 1 ? ' order' : ' orders')}</span>
                          </button>
                        )
                      })}
                      <button
                        className="sgi"
                        onClick={() => {
                          setIsNew(true)
                          setNn(coQ.trim())
                          setCoQ('')
                        }}
                      >
                        <span className="circ sm" style={{ width: 30, height: 30 }} aria-hidden="true">
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
                            <path d="M12 5v14M5 12h14"></path>
                          </svg>
                        </span>
                        <span>{'Add “' + coQ.trim() + '” as a new customer'}</span>
                      </button>
                    </div>
                  )}
                </>
              )}
              {isNew && (
                <>
                  <div className="g2">
                    <label className="fld">
                      <span className="hint">Full name</span>
                      <input className={tried && nn.trim().length < 2 ? 'inp bad' : 'inp'} value={nn} onChange={(e) => setNn(e.target.value)} placeholder="First and last name" />
                    </label>
                    <label className="fld">
                      <span className="hint">City and state</span>
                      <input className={tried && nc.trim().length < 3 ? 'inp bad' : 'inp'} value={nc} onChange={(e) => setNc(e.target.value)} placeholder="e.g. Portland, OR" />
                    </label>
                  </div>
                  <div>
                    <button
                      className="lnk"
                      style={{ padding: 0 }}
                      onClick={() => {
                        setIsNew(false)
                        setNn('')
                        setNc('')
                      }}
                    >
                      Search existing customers instead
                    </button>
                  </div>
                </>
              )}
              {custErr && <span className="err">{isNew ? "Add the customer's full name and city." : 'Choose a customer, or add a new one.'}</span>}
            </div>
            <div className="fld">
              <span className="lab">Items</span>
              <div className="ico-in">
                <SearchIcon />
                <input className={itemErr ? 'inp bad' : 'inp'} type="search" aria-label="Search products to add" placeholder="Search products by name or SKU" value={coPq} onChange={(e) => setCoPq(e.target.value)} />
              </div>
              {!!pq && (
                <div className="sugg">
                  {prodSugg.map(([p, i]) => (
                    <button key={i} className="sgi" onClick={() => addProduct(i)}>
                      <ProductThumb sku={p[1]} name={p[0]} size={36} radius={10} style={{ flex: 'none' }} />
                      <span style={{ flex: 1, minWidth: 0, lineHeight: 1.3 }}>
                        <span style={{ display: 'block' }}>{p[0]}</span>
                        <span className="hint">{p[1]}</span>
                      </span>
                      {p[3] < 30 && <span className="chip c-pl" style={{ height: 24, fontSize: 12.5 }}>{'Only ' + p[3] + ' left'}</span>}
                      <span className="tnum" style={{ width: 72, textAlign: 'right' }}>{money2(p[2])}</span>
                    </button>
                  ))}
                  {!prodSugg.length && (
                    <div className="sgi" style={{ cursor: 'default' }}>
                      <span className="hint">No products match. Try a SKU such as SM-OAT-12.</span>
                    </div>
                  )}
                </div>
              )}
              {lines.length > 0 && (
                <div>
                  {lines.map((l) => (
                    <div className="line" key={l.i}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                      <ProductThumb sku={l.p[1]} name={l.p[0]} size={40} radius={12} style={{ flex: 'none' }} />
                      <span style={{ minWidth: 0, lineHeight: 1.3 }}>
                        <span style={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{l.p[0]}</span>
                        <span className="hint tnum">{l.p[1] + ' · ' + money2(l.p[2]) + ' each'}</span>
                      </span>
                      </span>
                      <span className="qty">
                        <button onClick={() => setLine(l.i, -1)} disabled={l.q <= 1} aria-label={'One fewer ' + l.p[0]}>−</button>
                        <span>{l.q}</span>
                        <button onClick={() => setLine(l.i, 1)} aria-label={'One more ' + l.p[0]}>+</button>
                      </span>
                      <span className="tnum" style={{ textAlign: 'right' }}>{money2(l.p[2] * l.q)}</span>
                      <button className="act" onClick={() => setCoLines(coLines.filter((x) => x[0] !== l.i))} aria-label={'Remove ' + l.p[0]}>
                        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12"></path>
                        </svg>
                      </button>
                    </div>
                  ))}
                </div>
              )}
              {!lines.length && (
                <div className="hint" style={{ padding: 18, border: '1.5px dashed var(--c-e0e0e0)', borderRadius: 18, textAlign: 'center' }}>
                  No items yet. Search the catalogue above to add some.
                </div>
              )}
              {itemErr && <span className="err">Add at least one item.</span>}
            </div>
            <div className="g2">
              <div className="fld">
                <span className="lab">Delivery</span>
                <div className="segl" role="group" aria-label="Delivery method">{seg(SHIPS, coShip, setCoShip)}</div>
                <span className="hint">{shipHint}</span>
              </div>
              <div className="fld">
                <span className="lab">Discount code</span>
                <div className="segl" role="group" aria-label="Discount code">{seg(CODES, coCode, setCoCode)}</div>
                <span className="hint" style={{ color: codeColor }}>{codeHint}</span>
              </div>
            </div>
            <div className="fld">
              <span className="lab">Payment</span>
              <div className="segl" role="group" aria-label="Payment">{seg(PAYS, coPay, setCoPay)}</div>
              <span className="hint">
                {coPay === 'paid'
                  ? 'Use this when the customer has already paid by card over the phone or in person.'
                  : 'Emails a payment link to the customer, due in 7 days. The order ships once it is paid.'}
              </span>
            </div>
            <div className="facts">
              <div className="fact"><span className="flab">Subtotal</span><span className="fval">{money2(sub)}</span></div>
              <div className="fact"><span className="flab">Discount</span><span className="fval">{disc ? '−' + money2(disc) : '$0.00'}</span></div>
              <div className="fact"><span className="flab">Shipping</span><span className="fval">{lines.length ? (ship ? money2(ship) : 'Free') : '—'}</span></div>
              <div className="fact" style={{ background: 'var(--c-fafafa)' }}><span className="flab">Total</span><span className="fval" style={{ fontWeight: 500 }}>{money2(total)}</span></div>
            </div>
          </div>
          <div className="mf">
            <span className="hint">
              {lines.length ? items + (items === 1 ? ' item' : ' items') + ' · order #' + nextId : 'Order #' + nextId + ' will be created'}
            </span>
            <div style={{ display: 'flex', gap: 8 }}>
              <button className="btn lg" onClick={onClose}>Cancel</button>
              <button className="btn solid lg" onClick={submit}>Create order</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
