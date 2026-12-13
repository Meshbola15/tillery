import { useEffect, useRef, useState } from 'react'
import { money2 } from '../lib/format'

export interface AddedProduct {
  name: string
  cat: string
  sku: string
  price: number
  cost: number
  stock: number
  status: string
  channels: string[]
  sub: string
}

interface Props {
  /** Existing SKUs (upper case) used for the duplicate check */
  skus: string[]
  onDone: (r: AddedProduct) => void
  onClose: () => void
}

const CHANNELS = ['Online store', 'Instagram Shop', 'Marketplace', 'Wholesale']
const CATEGORIES = ['Textiles', 'Candles', 'Kitchen & dining', 'Ceramics & vases', 'Decor', 'Gift sets']

function skuFrom(name: string): string {
  const w = name
    .toUpperCase()
    .replace(/[^A-Z0-9 ]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter((x) => x.length > 1)
  if (!w.length) return ''
  const head = w.length > 1 ? w[0][0] + w[1][0] : w[0].slice(0, 2)
  return head + '-' + w[w.length - 1].slice(0, 6) + '-01'
}

const num = (s: string) => {
  const n = parseFloat(String(s).replace(/[^0-9.]/g, ''))
  return isNaN(n) ? null : n
}

/** "Add product" dialog. Mount it only while open so the form starts fresh. */
export function AddProductModal({ skus, onDone, onClose }: Props) {
  const [apName, setName] = useState('')
  const [apCat, setCat] = useState('Textiles')
  const [apSku, setSku] = useState('')
  const [apSkuEdited, setSkuEdited] = useState(false)
  const [apPrice, setPrice] = useState('')
  const [apCost, setCost] = useState('')
  const [apStock, setStock] = useState('')
  const [apStatus, setStatus] = useState('Active')
  const [apCh, setCh] = useState<Record<string, boolean>>({ 'Online store': true, 'Instagram Shop': true, Marketplace: false, Wholesale: false })
  const [tried, setTried] = useState(false)
  const [photo, setPhoto] = useState<{ url: string; name: string } | null>(null)
  const [photoErr, setPhotoErr] = useState('')
  const [over, setOver] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  // The photo only lives in this dialog's memory; nothing is uploaded.
  const takeFile = (f: File | undefined) => {
    if (!f) return
    if (!f.type.startsWith('image/')) { setPhotoErr('That file is not an image. Try a JPG or PNG.'); return }
    setPhotoErr('')
    const rd = new FileReader()
    rd.onload = () => setPhoto({ url: URL.createObjectURL(new Blob([rd.result as ArrayBuffer], { type: f.type })), name: f.name })
    rd.readAsArrayBuffer(f)
  }
  const photoUrl = photo?.url
  useEffect(() => () => { if (photoUrl) URL.revokeObjectURL(photoUrl) }, [photoUrl])

  const price = num(apPrice)
  const cost = num(apCost)
  const stock = apStock === '' ? 0 : parseInt(apStock.replace(/[^0-9]/g, ''), 10) || 0
  const sku = apSkuEdited ? apSku : skuFrom(apName)
  const dup = !!sku && skus.indexOf(sku.toUpperCase()) >= 0
  const nameOk = apName.trim().length >= 3
  const priceOk = price !== null && price > 0
  const costOk = cost === null || (price !== null && cost < price)
  const margin = priceOk && cost !== null && costOk ? (price - cost) / price : null
  const chOn = Object.keys(apCh).filter((k) => apCh[k])

  const submit = () => {
    if (!nameOk || !priceOk || !costOk || !sku || dup) {
      setTried(true)
      return
    }
    onDone({
      name: apName.trim(),
      cat: apCat,
      sku: sku.toUpperCase(),
      price: price as number,
      cost: cost || 0,
      stock,
      status: apStatus,
      channels: chOn,
      sub: sku.toUpperCase() + ' · ' + money2(price as number) + ' · ' + stock + ' in stock · ' + apStatus,
    })
  }

  const costWarn = !costOk || (margin !== null && margin < 0.6)

  return (
    <div className="ov">
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="ap-title" style={{ width: 'min(720px, 100%)' }}>
        <div className="mh">
          <div>
            <h2 id="ap-title" className="ctitle">Add product</h2>
            <p className="csub">The basics to start selling. Photos, variants and the description go in the editor next.</p>
          </div>
          <button className="circ sm" onClick={onClose} aria-label="Close">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
        </div>
        <div className="mb">
          <label className="fld">
            <span className="lab">Product name</span>
            <input className={tried && !nameOk ? 'inp bad' : 'inp'} value={apName} onChange={(e) => setName(e.target.value)} placeholder="e.g. Linen table runner, sage" />
            {tried && !nameOk && <span className="err">Give the product a name of at least 3 letters.</span>}
          </label>
          <div className="fld">
            <span className="lab">Photo</span>
            <div
              className={'pdrop' + (over ? ' over' : '')}
              onDragOver={(e) => { e.preventDefault(); setOver(true) }}
              onDragLeave={() => setOver(false)}
              onDrop={(e) => { e.preventDefault(); setOver(false); takeFile(e.dataTransfer.files[0]) }}
            >
              {photo
                ? <img className="pimg" src={photo.url} alt="Product preview" style={{ width: 72, height: 72, borderRadius: 16 }} />
                : <span className="pdrop-ic" aria-hidden="true"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="3.5" y="4.5" width="17" height="15" rx="3" /><circle cx="9" cy="10" r="1.6" /><path d="M4 17l5-5 4 4 3-3 4 4" /></svg></span>}
              <span className="pdrop-t">
                <span>{photo ? photo.name : 'Drop a photo here'}</span>
                <span className="hint">{photo ? 'Kept in this browser tab only. Add more photos in the editor.' : 'JPG or PNG. Stays in this browser tab, nothing is uploaded.'}</span>
              </span>
              <button type="button" className="btn" onClick={() => fileRef.current?.click()}>{photo ? 'Replace' : 'Choose file'}</button>
              {photo && <button type="button" className="btn" onClick={() => { setPhoto(null); if (fileRef.current) fileRef.current.value = '' }}>Remove</button>}
              <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => takeFile(e.target.files?.[0])} />
            </div>
            {photoErr && <span className="err">{photoErr}</span>}
          </div>
          <div className="g2">
            <label className="fld">
              <span className="lab">Category</span>
              <span className="selw">
                <select className="inp" value={apCat} onChange={(e) => setCat(e.target.value)}>
                  {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                </select>
              </span>
            </label>
            <label className="fld">
              <span className="lab">SKU</span>
              <input className={dup || (tried && !sku) ? 'inp bad' : 'inp'} value={sku} onChange={(e) => { setSku(e.target.value.toUpperCase()); setSkuEdited(true) }} placeholder="Made from the name" />
              <span className={dup ? 'err' : 'hint'}>{dup ? sku + ' is already used by another product.' : apSkuEdited ? 'Your own SKU.' : 'Made from the name. You can change it.'}</span>
            </label>
          </div>
          <div className="g2">
            <label className="fld">
              <span className="lab">Price</span>
              <span className="pre"><span>$</span><input className={tried && !priceOk ? 'inp bad' : 'inp'} inputMode="decimal" value={apPrice} onChange={(e) => setPrice(e.target.value)} placeholder="0.00" /></span>
              {tried && !priceOk && <span className="err">Enter a price above $0.</span>}
            </label>
            <label className="fld">
              <span className="lab">Unit cost</span>
              <span className="pre"><span>$</span><input className={!costOk ? 'inp bad' : 'inp'} inputMode="decimal" value={apCost} onChange={(e) => setCost(e.target.value)} placeholder="0.00" /></span>
              <span className={costWarn ? 'err' : 'hint'}>
                {!costOk ? 'Cost is higher than the price.' : margin !== null && margin < 0.6 ? "Margin is below the store's 60% target." : 'What you pay the maker per unit.'}
              </span>
            </label>
          </div>
          <div className="g2">
            <label className="fld">
              <span className="lab">Starting stock</span>
              <input className="inp" inputMode="numeric" value={apStock} onChange={(e) => setStock(e.target.value.replace(/[^0-9]/g, ''))} placeholder="0" />
              <span className="hint">Units on the shelf today.</span>
            </label>
            <div className="fld">
              <span className="lab">Status</span>
              <div className="segl" role="group" aria-label="Status">
                {['Active', 'Draft'].map((o) => (
                  <button key={o} className={apStatus === o ? 'segb on' : 'segb'} onClick={() => setStatus(o)} aria-pressed={apStatus === o}>{o}</button>
                ))}
              </div>
              <span className="hint">{apStatus === 'Active' ? 'Goes live on the channels below straight away.' : 'Hidden from customers until you publish it.'}</span>
            </div>
          </div>
          <div className="fld">
            <span className="lab">Sell on</span>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '4px 16px' }}>
              {CHANNELS.map((k) => (
                <label key={k} className="cbx">
                  <input type="checkbox" checked={!!apCh[k]} onChange={() => setCh((m) => ({ ...m, [k]: !m[k] }))} />{k}
                </label>
              ))}
            </div>
          </div>
          <div className="facts">
            <div className="fact"><span className="flab">Margin</span><span className="fval" style={{ color: margin !== null && margin < 0.6 ? 'var(--c-b8154f)' : 'var(--c-141414)' }}>{margin === null ? '—' : (margin * 100).toFixed(1) + '%'}</span></div>
            <div className="fact"><span className="flab">Profit per unit</span><span className="fval">{margin === null ? '—' : money2((price as number) - (cost as number))}</span></div>
            <div className="fact"><span className="flab">Stock at cost</span><span className="fval">{cost !== null ? money2(cost * stock) : '—'}</span></div>
          </div>
        </div>
        <div className="mf">
          <span className="hint">{chOn.length ? 'Sells on ' + chOn.join(', ') : 'Not on any channel yet'}</span>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn lg" onClick={onClose}>Cancel</button>
            <button className="btn solid lg" onClick={submit}>Add product</button>
          </div>
        </div>
      </div>
    </div>
  )
}
