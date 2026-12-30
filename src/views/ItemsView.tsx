import { useState } from 'react'
import type { CatalogItem } from '../types'
import { emptyItem } from '../lib/defaults'
import { money } from '../lib/format'
import { deleteItem, upsertItem, useStore } from '../store'

export function ItemsView() {
  const store = useStore()
  const [editing, setEditing] = useState<CatalogItem | null>(null)

  if (editing) {
    return (
      <div className="stack">
        <div className="page-head">
          <h1>{store.items.some((i) => i.id === editing.id) ? 'Edit item' : 'New item'}</h1>
          <button className="btn secondary" onClick={() => setEditing(null)}>Cancel</button>
        </div>
        <div className="card stack">
          <div className="field"><label>Name</label><input value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} /></div>
          <div className="field"><label>Description</label><textarea value={editing.description} onChange={(e) => setEditing({ ...editing, description: e.target.value })} /></div>
          <div className="grid-2">
            <div className="field"><label>Unit price</label><input type="number" min="0" step="0.01" value={editing.unitPrice} onChange={(e) => setEditing({ ...editing, unitPrice: Number(e.target.value) })} /></div>
            <div className="field"><label>Unit label</label><input value={editing.unit} onChange={(e) => setEditing({ ...editing, unit: e.target.value })} placeholder="hr, ea, sq ft" /></div>
          </div>
          <label className="row"><input type="checkbox" checked={editing.taxable} onChange={(e) => setEditing({ ...editing, taxable: e.target.checked })} /> Taxable</label>
          <button className="btn copper" onClick={() => { upsertItem(editing); setEditing(null) }}>Save item</button>
        </div>
      </div>
    )
  }

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Items</h1>
          <p>Reusable products and services for one-tap insertion.</p>
        </div>
        <button className="btn copper" onClick={() => setEditing(emptyItem())}>Add</button>
      </div>
      {store.items.length === 0 ? <div className="empty card"><strong>No saved items</strong>Add labor, parts, or services you bill often.</div> : null}
      {store.items.map((item) => (
        <div key={item.id} className="person-card">
          <div>
            <strong>{item.name}</strong>
            <small>{item.description || item.unit} · {item.taxable ? 'Taxable' : 'Non-taxable'}</small>
          </div>
          <div className="stack" style={{ alignItems: 'flex-end' }}>
            <div className="amount">{money(item.unitPrice, store.business)} / {item.unit}</div>
            <div className="row">
              <button className="btn secondary" onClick={() => setEditing(item)}>Edit</button>
              <button className="btn danger" onClick={() => deleteItem(item.id)}>Delete</button>
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}
