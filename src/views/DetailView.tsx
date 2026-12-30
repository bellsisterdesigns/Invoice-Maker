import { useState } from 'react'
import { InvoicePreview } from '../components/InvoicePreview'
import { SendSheet } from '../components/SendSheet'
import { computeTotals, effectiveStatus } from '../lib/calc'
import { downloadPdf } from '../lib/pdf'
import { formatDateTime, money, statusLabel } from '../lib/format'
import { convertEstimate, deleteDocument, duplicateDocument, markPaid, recordPayment, useStore } from '../store'

export function DetailView({
  id,
  onBack,
  onEdit,
  onOpen,
  onToast,
}: {
  id: string
  onBack: () => void
  onEdit: () => void
  onOpen: (id: string) => void
  onToast: (message: string) => void
}) {
  const store = useStore()
  const document = store.documents.find((d) => d.id === id)
  const [sendOpen, setSendOpen] = useState(false)
  const [payOpen, setPayOpen] = useState(false)
  const [payAmount, setPayAmount] = useState('')

  if (!document) {
    return (
      <div className="empty card">
        <strong>Document not found</strong>
        <button className="btn" onClick={onBack}>Back</button>
      </div>
    )
  }

  const current = document
  const totals = computeTotals(current)
  const status = effectiveStatus(current)

  return (
    <div className="stack">
      <div className="page-head no-print">
        <div>
          <h1>{current.number}</h1>
          <p><span className={`badge ${status}`}>{statusLabel(status)}</span>{current.sentAt ? ` · Sent ${formatDateTime(current.sentAt)}` : ''}</p>
        </div>
        <button className="btn secondary" onClick={onBack}>Back</button>
      </div>

      <div className="row no-print">
        <button className="btn" onClick={onEdit}>Edit</button>
        <button className="btn secondary" onClick={() => {
          const copy = duplicateDocument(current.id)
          if (copy) onOpen(copy.id)
        }}>Duplicate</button>
        {current.type === 'estimate' ? (
          <button className="btn copper" onClick={() => {
            const invoice = convertEstimate(current.id)
            if (invoice) {
              onToast(`Converted to ${invoice.number}`)
              onOpen(invoice.id)
            }
          }}>Convert to Invoice</button>
        ) : null}
        <button className="btn copper" onClick={() => setSendOpen(true)}>Send</button>
        <button className="btn secondary" onClick={() => downloadPdf(current, store.business)}>Download PDF</button>
        <button className="btn secondary" onClick={() => window.print()}>Print</button>
        {current.type === 'invoice' && status !== 'paid' ? (
          <>
            <button className="btn" onClick={() => { markPaid(current.id); onToast('Marked paid') }}>Mark Paid</button>
            <button className="btn secondary" onClick={() => setPayOpen(true)}>Record Partial Payment</button>
          </>
        ) : null}
        <button className="btn danger" onClick={() => {
          if (window.confirm(`Delete ${current.number}?`)) {
            deleteDocument(current.id)
            onBack()
          }
        }}>Delete</button>
      </div>

      {payOpen ? (
        <div className="card stack no-print">
          <div className="field">
            <label>Payment amount</label>
            <input type="number" min="0" step="0.01" value={payAmount} onChange={(e) => setPayAmount(e.target.value)} />
          </div>
          <div className="small muted">Balance due {money(totals.balance, store.business)}</div>
          <button className="btn" onClick={() => {
            recordPayment(current.id, Number(payAmount) || 0)
            setPayOpen(false)
            setPayAmount('')
            onToast('Payment recorded')
          }}>Save payment</button>
        </div>
      ) : null}

      <InvoicePreview document={current} business={store.business} />

      {sendOpen ? (
        <SendSheet document={current} business={store.business} onClose={() => setSendOpen(false)} onToast={onToast} />
      ) : null}
    </div>
  )
}
