// Generated customers and their full order history. Kept apart from the
// product catalog so only the pages that need it load it.
import customersJson from './generated/customers.json'
import ordersJson from './generated/orders.json'
import type { Customer, Order } from './types'

export const customers = customersJson as Customer[]
export const orders = ordersJson as Order[]

const byListIndex = new Map(customers.filter((c) => c.listIndex !== undefined).map((c) => [c.listIndex as number, c]))
const byKey = new Map(customers.map((c) => [`${c.name}|${c.city}, ${c.state}`, c]))
const ordersById = new Map<string, Order[]>()
for (const o of orders) {
  const list = ordersById.get(o.customerId)
  if (list) list.push(o)
  else ordersById.set(o.customerId, [o])
}

/** The generated customer behind row `i` of the design's customer list. */
export const customerByListIndex = (i: number) => byListIndex.get(i)

/** Look a customer up by name and "City, ST", as the design lists them. */
export const customerByNameCity = (name: string, cityState: string) => byKey.get(`${name}|${cityState}`)

/** A customer's orders, newest first. */
export const ordersOfCustomer = (id: string): Order[] =>
  [...(ordersById.get(id) ?? [])].sort((a, b) => b.placedAt.localeCompare(a.placedAt))

const orderById = new Map(orders.map((o) => [o.id, o]))
const customerById = new Map(customers.map((c) => [c.id, c]))

/** An order by id ("#24187" or 24187). */
export const orderOf = (id: string | number) => orderById.get('#' + String(id).replace(/^#/, ''))

/** The customer who placed an order, if the order is in the generated data. */
export const customerOfOrder = (id: string | number) => {
  const o = orderOf(id)
  return o ? customerById.get(o.customerId) : undefined
}
