import LZString from 'lz-string'
import type { BusinessProfile, DocumentRecord, SharePayload } from '../types'
import { computeTotals } from './calc'
import { formatDate, money } from './format'
import { compressDataUrl } from './image'

export async function buildShareUrl(business: BusinessProfile, document: DocumentRecord): Promise<string> {
  const compactBusiness: BusinessProfile = {
    ...business,
    logo: business.logo ? await safeCompress(business.logo, 220) : null,
    signature: business.signature ? await safeCompress(business.signature, 280) : null,
  }
  const payload: SharePayload = { v: 1, business: compactBusiness, document }
  const encoded = LZString.compressToEncodedURIComponent(JSON.stringify(payload))
  const url = new URL(window.location.href)
  url.hash = `view=${encoded}`
  return url.toString()
}

export function readSharePayload(hash: string): SharePayload | null {
  const raw = hash.startsWith('#') ? hash.slice(1) : hash
  if (!raw.startsWith('view=')) return null
  try {
    const json = LZString.decompressFromEncodedURIComponent(raw.slice(5))
    if (!json) return null
    const parsed = JSON.parse(json) as SharePayload
    if (!parsed?.document || !parsed?.business) return null
    return parsed
  } catch {
    return null
  }
}

export function shareMessage(business: BusinessProfile, document: DocumentRecord, link: string): string {
  const totals = computeTotals(document)
  const kind = document.type === 'invoice' ? 'Invoice' : 'Estimate'
  const due = document.type === 'invoice' ? ` Due ${formatDate(document.dueDate)}.` : ''
  return `${kind} ${document.number} from ${business.name || 'Invoice Maker'}: ${money(totals.balance || totals.total, business)}.${due} View: ${link}`
}

export function mailtoHref(business: BusinessProfile, document: DocumentRecord, link: string): string {
  const kind = document.type === 'invoice' ? 'Invoice' : 'Estimate'
  const subject = `${kind} ${document.number} from ${business.name || 'Invoice Maker'}`
  const body = shareMessage(business, document, link)
  const to = document.client.email || ''
  return `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
}

export function smsHref(document: DocumentRecord, body: string): string {
  const phone = (document.client.phone || '').replace(/[^\d+]/g, '')
  return `sms:${phone}?&body=${encodeURIComponent(body)}`
}

async function safeCompress(dataUrl: string, max: number): Promise<string> {
  try {
    return await compressDataUrl(dataUrl, max)
  } catch {
    return dataUrl
  }
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1500)
}

export async function sharePdfFile(file: File, title: string, text: string): Promise<'shared' | 'downloaded'> {
  const nav = navigator as Navigator & { canShare?: (data: ShareData) => boolean }
  if (nav.share && (!nav.canShare || nav.canShare({ files: [file] }))) {
    try {
      await nav.share({ files: [file], title, text })
      return 'shared'
    } catch (error) {
      if ((error as DOMException).name === 'AbortError') return 'shared'
    }
  }
  downloadBlob(file, file.name)
  return 'downloaded'
}
