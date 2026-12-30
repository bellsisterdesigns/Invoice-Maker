import { useMemo, useState } from 'react'
import type { DocStatus, DocType } from '../types'
import { computeTotals, effectiveStatus } from '../lib/calc'
import { formatDate, money, statusLabel } from '../lib/format'
import { createDocument, useStore } from '../store'

export function DocumentsView({
  type,
  onOpen,
  onEdit,
}: {
  type: DocType
  onOpen: (id: string) => void
  onEdit: (id: string) => void
}) {
  const store = useStore()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<'all' | DocStatus>('all')

  const docs = useMemo(() => {
    return store.documents
      .filter((doc) => doc.type === type)
      .filter((doc) => {
        const status = effectiveStatus(doc)
        if (filter !== 'all' && status !== filter) return false
        const hay = `${doc.number} ${doc.client.name} ${doc.client.company}`.toLowerCase()
        return hay.includes(query.toLowerCase())
      })
  }, [store.documents, type, filter, query])

  const filters: Array<'all' | DocStatus> =
    type === 'invoice' ? ['all', 'draft', 'sent', 'paid', 'partial', 'overdue'] : ['all', 'draft', 'sent']

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>{type === 'invoice' ? 'Invoices' : 'Estimates'}</h1>
          <p>{docs.length} {type === 'invoice' ? 'invoice' : 'estimate'}{docs.length === 1 ? '' : 's'} on this device</p>
        </div>
      </div>
      <input className="search" placeholder="Search number or client" value={query} onChange={(e) => setQuery(e.target.value)} />
      <div className="chips" style={{ marginTop: 10 }}>
        {filters.map((item) => (
          <button key={item} className={`chip ${filter === item ? 'active' : ''}`} onClick={() => setFilter(item)}>
            {item === 'all' ? 'All' : statusLabel(item)}
          </button>
        ))}
      </div>
      {docs.length === 0 ? (
        <div className="empty card">
          <strong>No {type === 'invoice' ? 'invoices' : 'estimates'} yet</strong>
          Create one in a few taps. Everything stays on this device.
        </div>
      ) : (
        docs.map((doc) => {
          const totals = computeTotals(doc)
          const status = effectiveStatus(doc)
          return (
            <button key={doc.id} className="doc-card" onClick={() => onOpen(doc.id)}>
              <div>
                <strong>{doc.number}</strong>
                <small>{doc.client.name || 'No client'} · {formatDate(doc.issueDate)}</small>
                <div style={{ marginTop: 6 }}><span className={`badge ${status}`}>{statusLabel(status)}</span></div>
              </div>
              <div className="amount">{money(type === 'invoice' ? totals.balance : totals.total, store.business)}</div>
            </button>
          )
        })
      )}
      <button
        className="fab"
        onClick={() => {
          const doc = createDocument(type)
          onEdit(doc.id)
        }}
      >
        New {type === 'invoice' ? 'invoice' : 'estimate'}
      </button>
    </div>
  )
}
