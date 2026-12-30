import type { DocStatus, DocumentRecord, LineItem, Totals } from '../types'
import { todayISO } from './ids'

export function lineTotal(item: LineItem): number {
  return round2((Number(item.quantity) || 0) * (Number(item.unitPrice) || 0))
}

export function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100
}

export function computeTotals(doc: DocumentRecord): Totals {
  const subtotal = round2(doc.items.reduce((sum, item) => sum + lineTotal(item), 0))
  const discountRaw =
    doc.discountType === 'percent'
      ? subtotal * ((Number(doc.discountValue) || 0) / 100)
      : Number(doc.discountValue) || 0
  const discount = round2(Math.min(Math.max(discountRaw, 0), subtotal))
  const afterDiscount = round2(subtotal - discount)
  const taxableBefore = round2(
    doc.items.filter((item) => item.taxable).reduce((sum, item) => sum + lineTotal(item), 0),
  )
  const taxableShare = subtotal > 0 ? taxableBefore / subtotal : 0
  const taxable = round2(afterDiscount * taxableShare)
  const rate = (Number(doc.taxRate) || 0) / 100
  let tax = 0
  if (rate > 0 && taxable > 0) {
    tax = doc.taxMode === 'inclusive' ? round2(taxable - taxable / (1 + rate)) : round2(taxable * rate)
  }
  const shipping = round2(Math.max(Number(doc.shipping) || 0, 0))
  const total = doc.taxMode === 'inclusive' ? round2(afterDiscount + shipping) : round2(afterDiscount + tax + shipping)
  const amountPaid = round2(Math.max(Number(doc.amountPaid) || 0, 0))
  const balance = round2(Math.max(total - amountPaid, 0))
  return { subtotal, discount, taxable, tax, shipping, total, amountPaid, balance }
}

export function effectiveStatus(doc: DocumentRecord, today = todayISO()): DocStatus {
  if (doc.type === 'estimate') {
    return doc.status === 'sent' ? 'sent' : 'draft'
  }
  const totals = computeTotals(doc)
  if (totals.total > 0 && totals.balance <= 0) return 'paid'
  if (totals.amountPaid > 0 && totals.balance > 0) {
    if (doc.dueDate && doc.dueDate < today) return 'overdue'
    return 'partial'
  }
  if (doc.dueDate && doc.dueDate < today && totals.balance > 0 && doc.status !== 'draft') return 'overdue'
  if (doc.status === 'overdue' && doc.dueDate && doc.dueDate >= today) return doc.sentAt ? 'sent' : 'draft'
  return doc.status === 'paid' || doc.status === 'partial' ? 'sent' : doc.status
}

export function isOutstanding(doc: DocumentRecord): boolean {
  if (doc.type !== 'invoice') return false
  const status = effectiveStatus(doc)
  return status !== 'paid' && computeTotals(doc).balance > 0
}
