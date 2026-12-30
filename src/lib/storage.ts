import type { AppData } from '../types'
import { defaultBusiness, defaultData, defaultPaymentMethods } from './defaults'

const KEY = 'invoice-maker-v1'

export function loadData(): AppData {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return defaultData()
    return normalize(JSON.parse(raw) as Partial<AppData>)
  } catch {
    return defaultData()
  }
}

export function saveData(data: AppData): void {
  localStorage.setItem(KEY, JSON.stringify(data))
}

export function exportBackup(data: AppData): string {
  return JSON.stringify({ ...data, exportedAt: new Date().toISOString() }, null, 2)
}

export function importBackup(raw: string): AppData {
  const parsed = JSON.parse(raw) as Partial<AppData>
  if (!parsed || typeof parsed !== 'object') throw new Error('Backup file is not valid JSON.')
  if (!Array.isArray(parsed.documents) || !Array.isArray(parsed.clients) || !Array.isArray(parsed.items)) {
    throw new Error('Backup is missing invoices, clients, or items.')
  }
  return normalize(parsed)
}

function normalize(input: Partial<AppData>): AppData {
  const base = defaultData()
  const business = { ...defaultBusiness(), ...(input.business || {}) }
  if (!Array.isArray(business.paymentMethods) || business.paymentMethods.length === 0) {
    business.paymentMethods = defaultPaymentMethods()
  }
  return {
    version: 1,
    business,
    clients: Array.isArray(input.clients) ? input.clients : [],
    items: Array.isArray(input.items) ? input.items : [],
    documents: Array.isArray(input.documents) ? input.documents : [],
    counters: {
      invoice: input.counters?.invoice || base.counters.invoice,
      estimate: input.counters?.estimate || base.counters.estimate,
    },
  }
}
