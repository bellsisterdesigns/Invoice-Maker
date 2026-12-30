export function uid(prefix = 'id'): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 8)}${Date.now().toString(36).slice(-4)}`
}

export function todayISO(): string {
  const d = new Date()
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function addDaysISO(iso: string, days: number): string {
  const [y, m, d] = iso.split('-').map(Number)
  const date = new Date(y, (m || 1) - 1, d || 1)
  date.setDate(date.getDate() + days)
  const yy = date.getFullYear()
  const mm = String(date.getMonth() + 1).padStart(2, '0')
  const dd = String(date.getDate()).padStart(2, '0')
  return `${yy}-${mm}-${dd}`
}

export type PaymentTermsLike = 'receipt' | 'net7' | 'net15' | 'net30' | 'custom'

export function dueDateFromTerms(issueDate: string, terms: PaymentTermsLike, custom?: string): string {
  if (terms === 'custom') return custom || issueDate
  if (terms === 'receipt') return issueDate
  if (terms === 'net7') return addDaysISO(issueDate, 7)
  if (terms === 'net15') return addDaysISO(issueDate, 15)
  return addDaysISO(issueDate, 30)
}

export function formatDocNumber(type: 'invoice' | 'estimate', n: number): string {
  return `${type === 'invoice' ? 'INV' : 'EST'}-${n}`
}
