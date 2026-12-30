export type DocType = 'invoice' | 'estimate'
export type DocStatus = 'draft' | 'sent' | 'paid' | 'partial' | 'overdue'
export type PaymentTerms = 'receipt' | 'net7' | 'net15' | 'net30' | 'custom'
export type TaxMode = 'exclusive' | 'inclusive'
export type DiscountType = 'percent' | 'flat'
export type TemplateId = 'classic' | 'modern' | 'minimal'

export interface PaymentMethod {
  id: string
  label: string
  enabled: boolean
  details: string
}

export interface BusinessProfile {
  name: string
  email: string
  phone: string
  address: string
  website: string
  currency: string
  currencySymbol: string
  taxRate: number
  taxMode: TaxMode
  paymentTerms: PaymentTerms
  notes: string
  logo: string | null
  signature: string | null
  template: TemplateId
  accentColor: string
  paymentMethods: PaymentMethod[]
}

export interface Client {
  id: string
  name: string
  company: string
  email: string
  phone: string
  address: string
  createdAt: string
}

export interface CatalogItem {
  id: string
  name: string
  description: string
  unitPrice: number
  unit: string
  taxable: boolean
}

export interface LineItem {
  id: string
  itemId?: string
  name: string
  description: string
  quantity: number
  unitPrice: number
  unit: string
  taxable: boolean
}

export interface ClientSnapshot {
  name: string
  company: string
  email: string
  phone: string
  address: string
}

export interface PaymentRecord {
  id: string
  amount: number
  date: string
  note: string
}

export interface DocumentRecord {
  id: string
  type: DocType
  number: string
  status: DocStatus
  clientId: string | null
  client: ClientSnapshot
  issueDate: string
  dueDate: string
  paymentTerms: PaymentTerms
  items: LineItem[]
  discountType: DiscountType
  discountValue: number
  taxRate: number
  taxMode: TaxMode
  shipping: number
  notes: string
  amountPaid: number
  payments: PaymentRecord[]
  sentAt: string | null
  paidAt: string | null
  createdAt: string
  updatedAt: string
  convertedFrom: string | null
}

export interface Counters {
  invoice: number
  estimate: number
}

export interface AppData {
  version: 1
  business: BusinessProfile
  clients: Client[]
  items: CatalogItem[]
  documents: DocumentRecord[]
  counters: Counters
}

export interface Totals {
  subtotal: number
  discount: number
  taxable: number
  tax: number
  shipping: number
  total: number
  amountPaid: number
  balance: number
}

export interface SharePayload {
  v: 1
  business: BusinessProfile
  document: DocumentRecord
}
