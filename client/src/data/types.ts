// Shared data shapes for the static Tillery dashboard.
// Everything is bundled at build time: there is no server.

export type Category =
  | 'Textiles'
  | 'Candles'
  | 'Kitchen & dining'
  | 'Ceramics & vases'
  | 'Decor'
  | 'Gift sets'

export type Channel = 'Online store' | 'Instagram Shop' | 'Marketplace' | 'Wholesale'

export interface ProductHistoryEntry {
  text: string
  /** ISO date-time, local store time, e.g. "2026-12-13T09:12" */
  at: string
}

export interface Product {
  sku: string // e.g. "WT-MOSS-01" (unique, used as id)
  slug: string // e.g. "wool-throw-moss"
  name: string // e.g. "Wool throw, moss"
  category: Category
  status: 'Active' | 'Draft' | 'Archived'
  price: number
  compareAt: number | null
  unitCost: number
  stock: number
  /** Units sold per day, last 7 days */
  perDay7: number
  inbound: { qty: number; date: string } | null // date ISO "2026-12-22"
  units30: number
  netSales30: number
  returnRate: number // percent, e.g. 1.5
  /** 30 values, 13 Nov .. 12 Dec 2026 */
  dailyUnits30: number[]
  note: string // design "Why" sentence, may be ""
  description: string
  maker: string
  weightKg: number
  barcode: string
  collections: string[]
  channels: Record<Channel, boolean>
  chargeTax: boolean
  trackStock: boolean
  keepSelling: boolean
  /** Other SKUs in the same family (colourways), including this one */
  colourwayGroup: string // e.g. "wool-throw"
  colourway: string | null // e.g. "Moss"
  /** Image paths relative to the site root, e.g. "images/products/wool-throw-moss.webp" */
  image: string
  photos: { src: string; caption: string }[]
  history: ProductHistoryEntry[]
}

export type Segment = 'Champion' | 'Loyal' | 'Promising' | 'New' | 'At risk' | 'Lapsed'

export interface Customer {
  /** Zero-based row in design/Customers.dc.html C; absent for other sources. */
  listIndex?: number
  id: string // "c-0001"
  name: string
  email: string // fictional, @example.com only
  city: string // "Los Angeles"
  state: string // "CA"
  orders: number
  totalSpent: number
  firstOrder: string // ISO date
  lastOrder: string // ISO date-time
  segment: Segment
  subscribed: boolean
}

export type OrderStatus = 'Unfulfilled' | 'Blocked' | 'Shipped' | 'Return requested' | 'Returned'

export interface OrderLine {
  sku: string
  qty: number
  price: number // unit price paid
}

export interface Order {
  id: string // "#24187"
  placedAt: string // ISO local date-time "2026-12-13T14:18"
  customerId: string
  channel: Channel
  lines: OrderLine[]
  subtotal: number
  discount: number
  discountCode: string | null
  shipping: number // 0 = free
  total: number
  status: OrderStatus
  payment: string // 'Shop Pay', 'Visa', 'Mastercard', 'Amex', 'Apple Pay', 'Invoice'...
  delivery: 'Standard, 3–5 days' | 'Express, 1–2 days' | 'Local pickup'
  lateDays?: number
  blockedReason?: string
  returnReason?: string
}
