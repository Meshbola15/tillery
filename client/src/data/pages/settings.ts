// Seed data for the Settings page (no design artboard; values follow the rest of the app).

export interface StoreForm { name: string; email: string; phone: string; address: string; currency: string; tz: string; prefix: string; weight: 'kg' | 'lb' }
export interface ShipForm { courier: string; cutoff: string; waves: string[]; freeOver: string; flat: string; express: string }
export interface SettingsForm {
  store: StoreForm
  ship: ShipForm
  notif: Record<string, [boolean, boolean]>
  pay: Record<string, boolean>
  chargeTax: boolean
}

export const SECTIONS: [string, string][] = [
  ['appearance', 'Appearance'], ['store', 'Store'], ['team', 'Team'],
  ['notifications', 'Notifications'], ['shipping', 'Shipping'], ['payments', 'Payments & taxes'],
]

export const STORE_SEED: StoreForm = {
  name: 'Hollow Pine Home', email: 'hello@hollowpinehome.com', phone: '+1 (503) 555-0142',
  address: '2210 NE Alberta St, Studio 4, Portland, OR 97211', currency: 'USD', tz: 'America/Los_Angeles', prefix: '#', weight: 'kg',
}
export const CURRENCIES = ['USD', 'CAD', 'EUR', 'GBP']
export const ZONES = ['America/Los_Angeles', 'America/Denver', 'America/Chicago', 'America/New_York', 'Europe/London']

export const SHIP_SEED: ShipForm = {
  courier: 'UPS Ground', cutoff: '17:00', waves: ['09:00', '11:00', '13:00', '15:00'], freeOver: '75', flat: '7.50', express: '14.00',
}
export const WAVE_OPTIONS = ['09:00', '11:00', '13:00', '15:00', '16:00']
export const COURIERS = ['UPS Ground', 'USPS Priority Mail', 'FedEx Home Delivery']

// [key, label, hint, email on, push on]
export const EVENTS: [string, string, string, boolean, boolean][] = [
  ['order', 'New order', 'Every order the moment it is paid', true, true],
  ['blocked', 'Order blocked', 'Payment review, address check or stock problem', true, true],
  ['lowstock', 'Low stock', 'A product has under 14 days of cover left', true, false],
  ['return', 'Return requested', 'A customer opens a return', true, false],
  ['daily', 'Daily summary', 'Every day at 08:00', true, false],
  ['weekly', 'Weekly trading summary', 'Mondays at 08:00', true, false],
]

// [key, label, hint, on]
export const METHODS: [string, string, string, boolean][] = [
  ['shoppay', 'Shop Pay', 'One-tap checkout for returning shoppers', true],
  ['cards', 'Visa, Mastercard, Amex', 'Credit and debit cards', true],
  ['apple', 'Apple Pay', 'Safari and iPhone checkout', true],
  ['paypal', 'PayPal', 'Pay with a PayPal balance or card', true],
  ['invoice', 'Invoice (wholesale)', 'Net 30 for approved wholesale accounts only', false],
]

// [state, registration no., filing, since, status]
export const REGS: [string, string, string, string, 'Active' | 'Pending'][] = [
  ['California', 'SR CA 104-882-310', 'Quarterly', '3 Feb 2025', 'Active'],
  ['Washington', 'UBI 604 291 774', 'Monthly', '19 Mar 2025', 'Active'],
  ['New York', 'DTF 93-0481726', 'Quarterly', '8 Jul 2025', 'Active'],
  ['Texas', 'TX 32081674490', 'Quarterly', '14 Nov 2025', 'Active'],
  ['Colorado', 'CO 2026-0071533', 'Monthly', '1 Dec 2026', 'Pending'],
]

// [name, email, role, last active, 2-step on, status]
export type Member = [string, string, string, string, boolean, 'Active' | 'Pending']
export const TEAM_SEED: Member[] = [
  ['Jordan Reyes', 'jordan@hollowpinehome.com', 'Owner', 'Now', true, 'Active'],
  ['Sam Whitaker (ops)', 'sam@hollowpinehome.com', 'Operations', 'Today, 07:42', true, 'Active'],
  ['Dana Okonkwo (accountant)', 'dana@hollowpinehome.com', 'Finance, read-only', '9 Dec, 16:10', false, 'Active'],
]
export const ROLES = ['Admin', 'Operations', 'Marketing', 'Finance, read-only', 'Support']
