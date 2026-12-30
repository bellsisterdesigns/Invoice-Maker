import { useMemo, useState } from 'react'
import type { Client } from '../types'
import { emptyClient } from '../lib/defaults'
import { formatDate, money } from '../lib/format'
import { computeTotals, effectiveStatus } from '../lib/calc'
import { clientBilled, clientInvoices, deleteClient, upsertClient, useStore } from '../store'

export function ClientsView({ onOpenDoc }: { onOpenDoc: (id: string) => void }) {
  const store = useStore()
  const [query, setQuery] = useState('')
  const [editing, setEditing] = useState<Client | null>(null)
  const [openId, setOpenId] = useState<string | null>(null)

  const clients = useMemo(
    () => store.clients.filter((c) => `${c.name} ${c.company} ${c.email} ${c.phone}`.toLowerCase().includes(query.toLowerCase())),
    [store.clients, query],
  )
  const selected = store.clients.find((c) => c.id === openId)

  if (editing) {
    return (
      <div className="stack">
        <div className="page-head">
          <h1>{store.clients.some((c) => c.id === editing.id) ? 'Edit client' : 'New client'}</h1>
          <button className="btn secondary" onClick={() => setEditing(null)}>Cancel</button>
        </div>
        <div className="card stack">
          <div className="field"><label>Name</label><input value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} /></div>
          <div className="field"><label>Company</label><input value={editing.company} onChange={(e) => setEditing({ ...editing, company: e.target.value })} /></div>
          <div className="field"><label>Email</label><input value={editing.email} onChange={(e) => setEditing({ ...editing, email: e.target.value })} /></div>
          <div className="field"><label>Phone</label><input value={editing.phone} onChange={(e) => setEditing({ ...editing, phone: e.target.value })} /></div>
          <div className="field"><label>Address</label><textarea value={editing.address} onChange={(e) => setEditing({ ...editing, address: e.target.value })} /></div>
          <button className="btn copper" onClick={() => { upsertClient(editing); setEditing(null) }}>Save client</button>
        </div>
      </div>
    )
  }

  if (selected) {
    const history = clientInvoices(store, selected.id)
    return (
      <div className="stack">
        <div className="page-head">
          <div>
            <h1>{selected.name}</h1>
            <p>{selected.company}</p>
          </div>
          <button className="btn secondary" onClick={() => setOpenId(null)}>Back</button>
        </div>
        <div className="card">
          <div>{selected.email}</div>
          <div>{selected.phone}</div>
          <div className="muted">{selected.address}</div>
          <p><strong>Total billed:</strong> {money(clientBilled(store, selected.id), store.business)}</p>
          <div className="row">
            <button className="btn" onClick={() => setEditing(selected)}>Edit</button>
            <button className="btn danger" onClick={() => { deleteClient(selected.id); setOpenId(null) }}>Delete</button>
          </div>
        </div>
        <h3>History</h3>
        {history.length === 0 ? <div className="empty card">No documents yet</div> : history.map((doc) => (
          <button key={doc.id} className="doc-card" onClick={() => onOpenDoc(doc.id)}>
            <div>
              <strong>{doc.number}</strong>
              <small>{formatDate(doc.issueDate)} · {effectiveStatus(doc)}</small>
            </div>
            <div className="amount">{money(computeTotals(doc).total, store.business)}</div>
          </button>
        ))}
      </div>
    )
  }

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Clients</h1>
          <p>Save people once, add them to any invoice in one tap.</p>
        </div>
        <button className="btn copper" onClick={() => setEditing(emptyClient())}>Add</button>
      </div>
      <input className="search" placeholder="Search clients" value={query} onChange={(e) => setQuery(e.target.value)} />
      <div style={{ height: 12 }} />
      {clients.length === 0 ? <div className="empty card"><strong>No clients yet</strong>Add a client to reuse their details.</div> : null}
      {clients.map((client) => (
        <button key={client.id} className="person-card" onClick={() => setOpenId(client.id)}>
          <div>
            <strong>{client.name || 'Unnamed client'}</strong>
            <small>{client.company || client.email || 'No company'}</small>
          </div>
          <div className="amount">{money(clientBilled(store, client.id), store.business)}</div>
        </button>
      ))}
    </div>
  )
}
