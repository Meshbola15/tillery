export interface ProductForm {
  title: string
  desc: string
  price: string
  compare: string
  cost: string
  tax: boolean
  sku: string
  barcode: string
  stock: string
  track: boolean
  oversell: boolean
  status: string
  ch: Record<string, boolean>
  cat: string
  vendor: string
  weight: string
  tags: string[]
  handle: string
}

export const INIT: ProductForm = {"title":"Wool throw, moss","desc":"Woven in Portugal from 100% merino lambswool, in a deep moss green that sits well with oak and linen. Fringed ends, 130 × 180 cm. Heavy enough for winter and soft enough for summer evenings on the porch. Hand wash cold or dry clean.","price":"128.00","compare":"","cost":"51.00","tax":true,"sku":"WT-MOSS-01","barcode":"0860011458217","stock":"18","track":true,"oversell":false,"status":"Active","ch":{"Online store":true,"Instagram Shop":true,"Marketplace":true,"Wholesale":false},"cat":"Textiles","vendor":"Serra Weavers, Portugal","weight":"1.4","tags":["Winter","Gifts under $150","Bestseller"],"handle":"wool-throw-moss"}

/** Tuple: [0 name, 1 price, 2 sku, 3 stock, 4 status ("This one" for the product being edited)] */
export const VARS: [string, number, string, number, string][] = [["Moss",128,"WT-MOSS-01",18,"This one"],["Oat",128,"WT-OAT-01",212,"Active"]]

/** Tuple: [0 when, 1 text] */
export const ACT: [string, string][] = [["13 Dec, 09:12","Stock fell below 20 units. A reorder was suggested."],["6 Dec, 16:40","Purchase order PO-1182 for 200 units sent to Serra Weavers, due 22 Dec."],["1 Dec, 23:59","Black Friday price of $96 ended and the price went back to $128."],["2 Nov, 11:05","Jordan Reyes changed the price from $118 to $128."]]

export const RATE = 4.4
export const UNITS30 = 128
export const INBOUND = { qty: 200, date: '2026-12-22' }
/** Photo captions of the design's seed product (no image files). */
export const PHOTO_CAPTIONS = ['Main photo', 'Close-up of the weave', 'Fringe detail', 'On a sofa', 'Folded, with scale']
