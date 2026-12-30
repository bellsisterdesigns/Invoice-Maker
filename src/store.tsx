import { createContext, useContext, useMemo, useSyncExternalStore, type ReactNode } from 'react'
import type { AppData, BusinessProfile, CatalogItem, Client, DocumentRecord } from './types'
import { computeTotals, effectiveStatus, round2 } from './lib/calc'
import { emptyDocument } from './lib/defaults'
import { formatDocNumber, todayISO, uid } from './lib/ids'
import { loadData, saveData } from './lib/storage'

type Listener = () => void

let data: AppData = loadData()
const listeners = new Set<Listener>()

function emit() {
  saveData(data)
  listeners.forEach((listener) => listener())
}

function subscribe(listener: Listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

function getSnapshot() {
  return data
}

export function getData() {
  return data
}

export function replaceData(next: AppData) {
  data = next
  emit()
}

export function updateBusiness(patch: Partial<BusinessProfile>) {
  data = { ...data, business: { ...data.business, ...patch } }
  emit()
}

export function upsertClient(client: Client) {
  const exists = data.clients.some((c) => c.id === client.id)
  data = {
    ...data,
    clients: exists ? data.clients.map((c) => (c.id === client.id ? client : c)) : [client, ...data.clients],
  }
  emit()
}

export function deleteClient(id: string) {
  data = { ...data, clients: data.clients.filter((c) => c.id !== id) }
  emit()
}

export function upsertItem(item: CatalogItem) {
  const exists = data.items.some((i) => i.id === item.id)
  data = {
    ...data,
    items: exists ? data.items.map((i) => (i.id === item.id ? item : i)) : [item, ...data.items],
  }
  emit()
}

export function deleteItem(id: string) {
  data = { ...data, items: data.items.filter((i) => i.id !== id) }
  emit()
}

export function createDocument(type: DocumentRecord['type']): DocumentRecord {
  const counterKey = type === 'invoice' ? 'invoice' : 'estimate'
  const number = formatDocNumber(type, data.counters[counterKey])
  const doc = emptyDocument(type, data.business, number)
  data = {
    ...data,
    documents: [doc, ...data.documents],
    counters: { ...data.counters, [counterKey]: data.counters[counterKey] + 1 },
  }
  emit()
  return doc
}

export function saveDocument(doc: DocumentRecord) {
  const next = { ...doc, updatedAt: new Date().toISOString() }
  const exists = data.documents.some((d) => d.id === doc.id)
  data = {
    ...data,
    documents: exists ? data.documents.map((d) => (d.id === doc.id ? next : d)) : [next, ...data.documents],
  }
  emit()
}

export function deleteDocument(id: string) {
  data = { ...data, documents: data.documents.filter((d) => d.id !== id) }
  emit()
}

export function duplicateDocument(id: string): DocumentRecord | null {
  const source = data.documents.find((d) => d.id === id)
  if (!source) return null
  const counterKey = source.type === 'invoice' ? 'invoice' : 'estimate'
  const copy: DocumentRecord = {
    ...structuredClone(source),
    id: uid(source.type === 'invoice' ? 'inv' : 'est'),
    number: formatDocNumber(source.type, data.counters[counterKey]),
    status: 'draft',
    amountPaid: 0,
    payments: [],
    sentAt: null,
    paidAt: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    convertedFrom: null,
    items: source.items.map((item) => ({ ...item, id: uid('ln') })),
  }
  data = {
    ...data,
    documents: [copy, ...data.documents],
    counters: { ...data.counters, [counterKey]: data.counters[counterKey] + 1 },
  }
  emit()
  return copy
}

export function convertEstimate(id: string): DocumentRecord | null {
  const source = data.documents.find((d) => d.id === id && d.type === 'estimate')
  if (!source) return null
  const invoice: DocumentRecord = {
    ...structuredClone(source),
    id: uid('inv'),
    type: 'invoice',
    number: formatDocNumber('invoice', data.counters.invoice),
    status: 'draft',
    amountPaid: 0,
    payments: [],
    sentAt: null,
    paidAt: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    convertedFrom: source.number,
    items: source.items.map((item) => ({ ...item, id: uid('ln') })),
  }
  data = {
    ...data,
    documents: [invoice, ...data.documents],
    counters: { ...data.counters, invoice: data.counters.invoice + 1 },
  }
  emit()
  return invoice
}

export function markSent(id: string) {
  const doc = data.documents.find((d) => d.id === id)
  if (!doc) return
  saveDocument({
    ...doc,
    status: doc.status === 'draft' ? 'sent' : doc.status,
    sentAt: doc.sentAt || new Date().toISOString(),
  })
}

export function markPaid(id: string) {
  const doc = data.documents.find((d) => d.id === id)
  if (!doc) return
  const totals = computeTotals(doc)
  const remaining = round2(Math.max(totals.total - doc.amountPaid, 0))
  const payments = remaining > 0
    ? [...doc.payments, { id: uid('pay'), amount: remaining, date: todayISO(), note: 'Marked paid' }]
    : doc.payments
  saveDocument({
    ...doc,
    amountPaid: totals.total,
    payments,
    status: 'paid',
    paidAt: new Date().toISOString(),
  })
}

export function recordPayment(id: string, amount: number, note = '') {
  const doc = data.documents.find((d) => d.id === id)
  if (!doc) return
  const totals = computeTotals(doc)
  const paid = round2(doc.amountPaid + Math.max(amount, 0))
  const nextPaid = Math.min(paid, totals.total)
  const status = nextPaid >= totals.total && totals.total > 0 ? 'paid' : nextPaid > 0 ? 'partial' : doc.status
  saveDocument({
    ...doc,
    amountPaid: nextPaid,
    payments: [...doc.payments, { id: uid('pay'), amount: round2(amount), date: todayISO(), note }],
    status,
    paidAt: status === 'paid' ? new Date().toISOString() : doc.paidAt,
  })
}

const StoreContext = createContext<AppData>(data)

export function StoreProvider({ children }: { children: ReactNode }) {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getSnapshot)
  const value = useMemo(() => snapshot, [snapshot])
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore() {
  return useContext(StoreContext)
}

export function useDocument(id: string | undefined) {
  const store = useStore()
  return store.documents.find((d) => d.id === id)
}

export function clientBilled(store: AppData, clientId: string) {
  return store.documents
    .filter((d) => d.type === 'invoice' && d.clientId === clientId)
    .reduce((sum, doc) => sum + computeTotals(doc).total, 0)
}

export function clientInvoices(store: AppData, clientId: string) {
  return store.documents.filter((d) => d.clientId === clientId)
}

export { effectiveStatus }
