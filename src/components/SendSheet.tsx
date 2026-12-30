import { useEffect, useState } from 'react'
import type { BusinessProfile, DocumentRecord } from '../types'
import { downloadPdf, pdfBlob, pdfFilename } from '../lib/pdf'
import { buildShareUrl, mailtoHref, shareMessage, sharePdfFile, smsHref } from '../lib/share'
import { markSent } from '../store'

export function SendSheet({
  document,
  business,
  onClose,
  onToast,
}: {
  document: DocumentRecord
  business: BusinessProfile
  onClose: () => void
  onToast: (message: string) => void
}) {
  const [link, setLink] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    buildShareUrl(business, document).then(setLink).catch(() => setLink(''))
  }, [business, document])

  async function sharePdf() {
    setBusy(true)
    try {
      const blob = await pdfBlob(document, business)
      const file = new File([blob], pdfFilename(document), { type: 'application/pdf' })
      const result = await sharePdfFile(file, `${document.number}`, shareMessage(business, document, link))
      onToast(result === 'shared' ? 'Share sheet opened' : 'PDF downloaded')
    } catch {
      onToast('Could not create the PDF')
    } finally {
      setBusy(false)
    }
  }

  async function copyLink() {
    const url = link || (await buildShareUrl(business, document))
    try {
      await navigator.clipboard.writeText(url)
      onToast('Client link copied')
    } catch {
      onToast(url)
    }
  }

  function offerSent() {
    if (document.status === 'draft') {
      const ok = window.confirm('Mark this document as Sent?')
      if (ok) markSent(document.id)
    } else {
      markSent(document.id)
    }
  }

  return (
    <div className="sheet-backdrop no-print" onClick={onClose}>
      <div className="sheet" onClick={(event) => event.stopPropagation()}>
        <h2>Send {document.number}</h2>
        <button className="btn copper" disabled={busy} onClick={sharePdf}>Share PDF</button>
        <button className="btn" onClick={copyLink}>Copy shareable client link</button>
        <a
          className="btn secondary"
          style={{ display: 'block', textAlign: 'center', textDecoration: 'none', marginBottom: 8 }}
          href={link ? mailtoHref(business, document, link) : undefined}
          onClick={offerSent}
        >
          Email client
        </a>
        <a
          className="btn secondary"
          style={{ display: 'block', textAlign: 'center', textDecoration: 'none', marginBottom: 8 }}
          href={link ? smsHref(document, shareMessage(business, document, link)) : undefined}
          onClick={offerSent}
        >
          Text client
        </a>
        <button className="btn secondary" onClick={() => downloadPdf(document, business)}>Download PDF</button>
        <button className="btn secondary" onClick={() => window.print()}>Print</button>
        {link ? <p className="small muted" data-share-url={link}>Client link ready. Copy it to text or email a read-only invoice page.</p> : <p className="small muted">Preparing client link…</p>}
        <button className="btn ghost" onClick={onClose}>Close</button>
      </div>
    </div>
  )
}
