import type { BusinessProfile, DocStatus, DocType, PaymentTerms } from '../types'

export function money(amount: number, business: Pick<BusinessProfile, 'currency' | 'currencySymbol'>): string {
  const value = Number.isFinite(amount) ? amount : 0
  try {
    return new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency: business.currency || 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value)
  } catch {
    return `${business.currencySymbol || '$'}${value.toFixed(2)}`
  }
}

export function formatDate(iso: string): string {
  if (!iso) return '—'
  const [y, m, d] = iso.split('-').map(Number)
  if (!y || !m || !d) return iso
  return new Date(y, m - 1, d).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

export function formatDateTime(iso: string | null): string {
  if (!iso) return ''
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

export function termsLabel(terms: PaymentTerms): string {
  switch (terms) {
    case 'receipt':
      return 'Due on Receipt'
    case 'net7':
      return 'Net 7'
    case 'net15':
      return 'Net 15'
    case 'net30':
      return 'Net 30'
    case 'custom':
      return 'Custom due date'
  }
}

export function statusLabel(status: DocStatus): string {
  return status.charAt(0).toUpperCase() + status.slice(1)
}

export function docLabel(type: DocType): string {
  return type === 'invoice' ? 'Invoice' : 'Estimate'
}

export function monthKey(iso: string): string {
  return iso.slice(0, 7)
}

export function monthLabel(key: string): string {
  const [y, m] = key.split('-').map(Number)
  return new Date(y, (m || 1) - 1, 1).toLocaleDateString(undefined, { month: 'short', year: 'numeric' })
}
