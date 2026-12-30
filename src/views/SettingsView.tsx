import { useRef, useState } from 'react'
import { SignaturePad } from '../components/SignaturePad'
import { ACCENT_SWATCHES } from '../lib/defaults'
import { fileToCompressedDataUrl } from '../lib/image'
import { exportBackup, importBackup } from '../lib/storage'
import { downloadBlob } from '../lib/share'
import { replaceData, updateBusiness, useStore } from '../store'

export function SettingsView({ onToast }: { onToast: (message: string) => void }) {
  const store = useStore()
  const business = store.business
  const fileRef = useRef<HTMLInputElement>(null)
  const backupRef = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)

  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <h1>Settings</h1>
          <p>Business profile, branding, payments, and backup. Stored only on this device.</p>
        </div>
      </div>

      <section className="card stack">
        <h3>Business profile</h3>
        <div className="field"><label>Business name</label><input value={business.name} onChange={(e) => updateBusiness({ name: e.target.value })} /></div>
        <div className="grid-2">
          <div className="field"><label>Email</label><input value={business.email} onChange={(e) => updateBusiness({ email: e.target.value })} /></div>
          <div className="field"><label>Phone</label><input value={business.phone} onChange={(e) => updateBusiness({ phone: e.target.value })} /></div>
        </div>
        <div className="field"><label>Address</label><textarea value={business.address} onChange={(e) => updateBusiness({ address: e.target.value })} /></div>
        <div className="field"><label>Website</label><input value={business.website} onChange={(e) => updateBusiness({ website: e.target.value })} /></div>
        <div className="grid-2">
          <div className="field"><label>Currency</label><input value={business.currency} onChange={(e) => updateBusiness({ currency: e.target.value.toUpperCase() })} /></div>
          <div className="field"><label>Symbol</label><input value={business.currencySymbol} onChange={(e) => updateBusiness({ currencySymbol: e.target.value })} /></div>
        </div>
        <div className="grid-2">
          <div className="field"><label>Default tax rate %</label><input type="number" min="0" step="0.01" value={business.taxRate} onChange={(e) => updateBusiness({ taxRate: Number(e.target.value) })} /></div>
          <div className="field">
            <label>Default tax mode</label>
            <select value={business.taxMode} onChange={(e) => updateBusiness({ taxMode: e.target.value as typeof business.taxMode })}>
              <option value="exclusive">Tax exclusive</option>
              <option value="inclusive">Tax inclusive</option>
            </select>
          </div>
        </div>
        <div className="field">
          <label>Default payment terms</label>
          <select value={business.paymentTerms} onChange={(e) => updateBusiness({ paymentTerms: e.target.value as typeof business.paymentTerms })}>
            <option value="receipt">Due on Receipt</option>
            <option value="net7">Net 7</option>
            <option value="net15">Net 15</option>
            <option value="net30">Net 30</option>
            <option value="custom">Custom due date</option>
          </select>
        </div>
        <div className="field"><label>Default notes / terms</label><textarea value={business.notes} onChange={(e) => updateBusiness({ notes: e.target.value })} /></div>
      </section>

      <section className="card stack">
        <h3>Logo</h3>
        {business.logo ? <img src={business.logo} alt="Company logo" style={{ maxHeight: 72 }} /> : <p className="muted">No logo uploaded.</p>}
        <input ref={fileRef} type="file" accept="image/*" hidden onChange={async (e) => {
          const file = e.target.files?.[0]
          if (!file) return
          setBusy(true)
          try {
            updateBusiness({ logo: await fileToCompressedDataUrl(file) })
            onToast('Logo saved')
          } catch {
            onToast('Could not read that image')
          } finally {
            setBusy(false)
          }
        }} />
        <div className="row">
          <button className="btn" disabled={busy} onClick={() => fileRef.current?.click()}>Upload logo</button>
          {business.logo ? <button className="btn secondary" onClick={() => updateBusiness({ logo: null })}>Remove</button> : null}
        </div>
      </section>

      <section className="card stack">
        <h3>Digital signature</h3>
        <SignaturePad value={business.signature} onChange={(signature) => updateBusiness({ signature })} />
      </section>

      <section className="card stack">
        <h3>Template & accent</h3>
        <div className="template-pick">
          {(['classic', 'modern', 'minimal'] as const).map((template) => (
            <button key={template} className={business.template === template ? 'active' : ''} onClick={() => updateBusiness({ template })}>
              {template[0].toUpperCase() + template.slice(1)}
            </button>
          ))}
        </div>
        <div className="swatches">
          {ACCENT_SWATCHES.map((color) => (
            <button key={color} className={`swatch ${business.accentColor === color ? 'active' : ''}`} style={{ background: color }} onClick={() => updateBusiness({ accentColor: color })} />
          ))}
        </div>
        <div className="field"><label>Custom accent</label><input type="color" value={business.accentColor} onChange={(e) => updateBusiness({ accentColor: e.target.value })} /></div>
      </section>

      <section className="card stack">
        <h3>Payment methods</h3>
        {business.paymentMethods.map((method) => (
          <div key={method.id} className="stack" style={{ borderBottom: '1px solid var(--line)', paddingBottom: 10 }}>
            <label className="row"><input type="checkbox" checked={method.enabled} onChange={(e) => updateBusiness({
              paymentMethods: business.paymentMethods.map((m) => m.id === method.id ? { ...m, enabled: e.target.checked } : m),
            })} /> {method.label}</label>
            <input className="plain-input" placeholder={`${method.label} details`} value={method.details} onChange={(e) => updateBusiness({
              paymentMethods: business.paymentMethods.map((m) => m.id === method.id ? { ...m, details: e.target.value } : m),
            })} />
          </div>
        ))}
      </section>

      <section className="card stack">
        <h3>Backup</h3>
        <p className="muted">Export a JSON file to back up or move your invoices, clients, items, and settings.</p>
        <button className="btn" onClick={() => {
          downloadBlob(new Blob([exportBackup(store)], { type: 'application/json' }), 'invoice-maker-backup.json')
          onToast('Backup downloaded')
        }}>Export JSON backup</button>
        <input ref={backupRef} type="file" accept="application/json" hidden onChange={async (e) => {
          const file = e.target.files?.[0]
          if (!file) return
          try {
            replaceData(importBackup(await file.text()))
            onToast('Backup imported')
          } catch (error) {
            onToast(error instanceof Error ? error.message : 'Import failed')
          }
        }} />
        <button className="btn secondary" onClick={() => backupRef.current?.click()}>Import JSON backup</button>
      </section>
    </div>
  )
}
