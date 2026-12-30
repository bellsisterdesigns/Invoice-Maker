import { InvoicePreview } from '../components/InvoicePreview'
import { downloadPdf } from '../lib/pdf'
import type { SharePayload } from '../types'

export function ClientView({ payload }: { payload: SharePayload }) {
  const { business, document } = payload
  return (
    <div className="client-view">
      <div className="wrap stack">
        <div className="row no-print" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <strong>{business.name || 'Invoice'}</strong>
            <div className="small muted">Read-only {document.type} {document.number}</div>
          </div>
          <div className="row">
            <button className="btn" onClick={() => downloadPdf(document, business)}>Download PDF</button>
            <button className="btn secondary" onClick={() => window.print()}>Print</button>
          </div>
        </div>
        <InvoicePreview document={document} business={business} />
      </div>
    </div>
  )
}
