// URL contract for links between records. Every page that is a link target
// reads these query parameters on load and selects the record.
//   /orders?order=24187        → Orders page selects #24187 (switching tab if needed)
//   /customers?customer=59     → Customers page selects row 59 of the design list (Customer.listIndex)
//   /products?sku=WT-MOSS-01   → Products page selects that product in the detail panel
//   /products/wool-throw-moss  → product editor
import { productByName, productBySku } from '../data/catalog'

export const orderHref = (id: string | number) => `/orders?order=${String(id).replace(/^#/, '')}`
export const customerHref = (listIndex: number) => `/customers?customer=${listIndex}`
export const productListHref = (sku: string) => `/products?sku=${encodeURIComponent(sku)}`
export const productEditHref = (slug: string) => `/products/${slug}`

/** Editor link for a product name or SKU, if it is in the catalog. */
export const productHrefFor = (nameOrSku: string): string | null => {
  const p = productBySku(nameOrSku) ?? productByName(nameOrSku)
  return p ? productEditHref(p.slug) : null
}
