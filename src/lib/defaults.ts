import type { AppData, BusinessProfile, CatalogItem, Client, DocumentRecord, LineItem, PaymentMethod } from '../types'
import { dueDateFromTerms, todayISO, uid } from './ids'

export const ACCENT_SWATCHES = ['#C4784A', '#0F6E8C', '#1F7A4D', '#1D4E89', '#8B3A4A', '#3F3A36']

export function defaultPaymentMethods(): PaymentMethod[] {
  return [
    { id: 'venmo', label: 'Venmo', enabled: true, details: '' },
    { id: 'zelle', label: 'Zelle', enabled: true, details: '' },
    { id: 'paypal', label: 'PayPal', enabled: false, details: '' },
    { id: 'ach', label: 'Bank Transfer / ACH', enabled: true, details: '' },
    { id: 'check', label: 'Check', enabled: true, details: 'Make checks payable to the business name.' },
    { id: 'cash', label: 'Cash', enabled: true, details: '' },
  ]
}

export function defaultBusiness(): BusinessProfile {
  return {
    name: 'Plumbing Co.',
    email: '',
    phone: '',
    address: '',
    website: '',
    currency: 'USD',
    currencySymbol: '$',
    taxRate: 0,
    taxMode: 'exclusive',
    paymentTerms: 'receipt',
    notes: 'Thank you for your business.',
    logo: null,
    signature: null,
    template: 'modern',
    accentColor: '#C4784A',
    paymentMethods: defaultPaymentMethods(),
  }
}

export function emptyClient(): Client {
  return {
    id: uid('cli'),
    name: '',
    company: '',
    email: '',
    phone: '',
    address: '',
    createdAt: new Date().toISOString(),
  }
}

export function emptyItem(): CatalogItem {
  return {
    id: uid('itm'),
    name: '',
    description: '',
    unitPrice: 0,
    unit: 'ea',
    taxable: true,
  }
}

export function emptyLine(): LineItem {
  return {
    id: uid('ln'),
    name: '',
    description: '',
    quantity: 1,
    unitPrice: 0,
    unit: 'ea',
    taxable: true,
  }
}

export function emptyDocument(type: DocumentRecord['type'], business: BusinessProfile, number: string): DocumentRecord {
  const issueDate = todayISO()
  return {
    id: uid(type === 'invoice' ? 'inv' : 'est'),
    type,
    number,
    status: 'draft',
    clientId: null,
    client: { name: '', company: '', email: '', phone: '', address: '' },
    issueDate,
    dueDate: dueDateFromTerms(issueDate, business.paymentTerms),
    paymentTerms: business.paymentTerms,
    items: [emptyLine()],
    discountType: 'percent',
    discountValue: 0,
    taxRate: business.taxRate,
    taxMode: business.taxMode,
    shipping: 0,
    notes: business.notes,
    amountPaid: 0,
    payments: [],
    sentAt: null,
    paidAt: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    convertedFrom: null,
  }
}

export function defaultData(): AppData {
  return {
    version: 1,
    business: defaultBusiness(),
    clients: [],
    items: [],
    documents: [],
    counters: { invoice: 1001, estimate: 1001 },
  }
}
