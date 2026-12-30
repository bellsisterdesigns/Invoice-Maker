import { useMemo, useState } from 'react'
import type { CatalogItem, Client, DocumentRecord, LineItem } from '../types'
import { computeTotals, lineTotal } from '../lib/calc'
import { dueDateFromTerms } from '../lib/ids'
import { money, termsLabel } from '../lib/format'
import { emptyLine } from '../lib/defaults'
import { saveDocument, useStore } from '../store'

export function EditorView({
  document,
  onDone,
}: {
  document: DocumentRecord
  onDone: () => void
}) {
  const store = useStore()
  const [doc, setDoc] = useState<DocumentRecord>(document)
  const [clientQuery, setClientQuery] = useState('')
  const totals = useMemo(() => computeTotals(doc), [doc])

  const clients = store.clients.filter((client) =>
    `${client.name} ${client.company} ${client.email}`.toLowerCase().includes(clientQuery.toLowerCase()),
  )

  function patch(partial: Partial<DocumentRecord>) {
    setDoc((current) => ({ ...current, ...partial }))
  }

  function pickClient(client: Client) {
    patch({
      clientId: client.id,
      client: {
        name: client.name,
        company: client.company,
        email: client.email,
        phone: client.phone,
        address: client.address,
      },
    })
  }

  function updateItem(id: string, partial: Partial<LineItem>) {
    patch({ items: doc.items.map((item) => (item.id === id ? { ...item, ...partial } : item)) })
  }

  function addCatalogItem(item: CatalogItem) {
    patch({
      items: [
        ...doc.items.filter((line) => line.name || line.unitPrice),
        {
          id: emptyLine().id,
          itemId: item.id,
          name: item.name,
          description: item.description,
          quantity: 1,
          unitPrice: item.unitPrice,
          unit: item.unit,
          taxable: item.taxable,
        },
      ],
    })
  }

  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <h1>{doc.number}</h1>
          <p>Edit {doc.type}</p>
        </div>
        <button className="btn secondary" onClick={onDone}>Close</button>
      </div>

      <section className="card stack">
        <div className="label">Client</div>
        <input className="plain-input" placeholder="Search saved clients" value={clientQuery} onChange={(e) => setClientQuery(e.target.value)} />
        <div className="chips">
          {clients.map((client) => (
            <button key={client.id} className={`chip ${doc.clientId === client.id ? 'active' : ''}`} onClick={() => pickClient(client)}>
              {client.name || client.company}
            </button>
          ))}
        </div>
        <div className="grid-2">
          <div className="field"><label>Name</label><input value={doc.client.name} onChange={(e) => patch({ client: { ...doc.client, name: e.target.value } })} /></div>
          <div className="field"><label>Company</label><input value={doc.client.company} onChange={(e) => patch({ client: { ...doc.client, company: e.target.value } })} /></div>
        </div>
        <div className="grid-2">
          <div className="field"><label>Email</label><input value={doc.client.email} onChange={(e) => patch({ client: { ...doc.client, email: e.target.value } })} /></div>
          <div className="field"><label>Phone</label><input value={doc.client.phone} onChange={(e) => patch({ client: { ...doc.client, phone: e.target.value } })} /></div>
        </div>
        <div className="field"><label>Address</label><textarea value={doc.client.address} onChange={(e) => patch({ client: { ...doc.client, address: e.target.value } })} /></div>
      </section>

      <section className="card stack">
        <div className="grid-2">
          <div className="field">
            <label>Issue date</label>
            <input type="date" value={doc.issueDate} onChange={(e) => {
              const issueDate = e.target.value
              patch({ issueDate, dueDate: dueDateFromTerms(issueDate, doc.paymentTerms, doc.dueDate) })
            }} />
          </div>
          <div className="field">
            <label>Payment terms</label>
            <select value={doc.paymentTerms} onChange={(e) => {
              const paymentTerms = e.target.value as DocumentRecord['paymentTerms']
              patch({ paymentTerms, dueDate: dueDateFromTerms(doc.issueDate, paymentTerms, doc.dueDate) })
            }}>
              <option value="receipt">{termsLabel('receipt')}</option>
              <option value="net7">{termsLabel('net7')}</option>
              <option value="net15">{termsLabel('net15')}</option>
              <option value="net30">{termsLabel('net30')}</option>
              <option value="custom">{termsLabel('custom')}</option>
            </select>
          </div>
        </div>
        {doc.type === 'invoice' || doc.paymentTerms === 'custom' ? (
          <div className="field">
            <label>Due date</label>
            <input type="date" value={doc.dueDate} onChange={(e) => patch({ dueDate: e.target.value, paymentTerms: 'custom' })} />
          </div>
        ) : null}
      </section>

      <section className="card stack">
        <div className="label">Line items</div>
        {store.items.length ? (
          <div className="chips">
            {store.items.map((item) => (
              <button key={item.id} className="chip" onClick={() => addCatalogItem(item)}>+ {item.name}</button>
            ))}
          </div>
        ) : null}
        {doc.items.map((item) => (
          <div key={item.id} className="line-item stack">
            <div className="field"><label>Description</label><input value={item.name} onChange={(e) => updateItem(item.id, { name: e.target.value })} /></div>
            <div className="field"><label>Details</label><input value={item.description} onChange={(e) => updateItem(item.id, { description: e.target.value })} /></div>
            <div className="grid-2">
              <div className="field"><label>Qty</label><input type="number" min="0" step="0.01" value={item.quantity} onChange={(e) => updateItem(item.id, { quantity: Number(e.target.value) })} /></div>
              <div className="field"><label>Unit</label><input value={item.unit} onChange={(e) => updateItem(item.id, { unit: e.target.value })} /></div>
            </div>
            <div className="grid-2">
              <div className="field"><label>Unit price</label><input type="number" min="0" step="0.01" value={item.unitPrice} onChange={(e) => updateItem(item.id, { unitPrice: Number(e.target.value) })} /></div>
              <div className="field"><label>Line total</label><input readOnly value={money(lineTotal(item), store.business)} /></div>
            </div>
            <label className="row" style={{ alignItems: 'center' }}>
              <input type="checkbox" checked={item.taxable} onChange={(e) => updateItem(item.id, { taxable: e.target.checked })} />
              Taxable
            </label>
            <button className="btn danger" onClick={() => patch({ items: doc.items.filter((line) => line.id !== item.id) })}>Remove item</button>
          </div>
        ))}
        <button className="btn secondary" onClick={() => patch({ items: [...doc.items, emptyLine()] })}>Add line item</button>
      </section>

      <section className="card stack">
        <div className="grid-2">
          <div className="field">
            <label>Discount type</label>
            <select value={doc.discountType} onChange={(e) => patch({ discountType: e.target.value as DocumentRecord['discountType'] })}>
              <option value="percent">Percent %</option>
              <option value="flat">Flat amount</option>
            </select>
          </div>
          <div className="field"><label>Discount</label><input type="number" min="0" step="0.01" value={doc.discountValue} onChange={(e) => patch({ discountValue: Number(e.target.value) })} /></div>
        </div>
        <div className="grid-2">
          <div className="field"><label>Tax rate %</label><input type="number" min="0" step="0.01" value={doc.taxRate} onChange={(e) => patch({ taxRate: Number(e.target.value) })} /></div>
          <div className="field">
            <label>Tax mode</label>
            <select value={doc.taxMode} onChange={(e) => patch({ taxMode: e.target.value as DocumentRecord['taxMode'] })}>
              <option value="exclusive">Tax exclusive</option>
              <option value="inclusive">Tax inclusive</option>
            </select>
          </div>
        </div>
        <div className="field"><label>Shipping / extra fee</label><input type="number" min="0" step="0.01" value={doc.shipping} onChange={(e) => patch({ shipping: Number(e.target.value) })} /></div>
        <div className="field"><label>Notes / terms</label><textarea value={doc.notes} onChange={(e) => patch({ notes: e.target.value })} /></div>
      </section>

      <section className="card">
        <div className="totals" style={{ width: '100%' }}>
          <div className="row" style={{ justifyContent: 'space-between' }}><span>Subtotal</span><strong>{money(totals.subtotal, store.business)}</strong></div>
          <div className="row" style={{ justifyContent: 'space-between' }}><span>Discount</span><strong>-{money(totals.discount, store.business)}</strong></div>
          <div className="row" style={{ justifyContent: 'space-between' }}><span>Tax</span><strong>{money(totals.tax, store.business)}</strong></div>
          <div className="row" style={{ justifyContent: 'space-between' }}><span>Total</span><strong>{money(totals.total, store.business)}</strong></div>
          {doc.type === 'invoice' ? (
            <>
              <div className="row" style={{ justifyContent: 'space-between' }}><span>Amount paid</span><strong>{money(totals.amountPaid, store.business)}</strong></div>
              <div className="row" style={{ justifyContent: 'space-between' }}><span>Balance due</span><strong>{money(totals.balance, store.business)}</strong></div>
            </>
          ) : null}
        </div>
      </section>

      <button className="btn copper block" onClick={() => { saveDocument(doc); onDone() }}>Save {doc.type}</button>
    </div>
  )
}
