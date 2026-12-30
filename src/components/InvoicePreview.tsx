import type { BusinessProfile, DocumentRecord } from '../types'
import { computeTotals, lineTotal } from '../lib/calc'
import { docLabel, formatDate, money, termsLabel } from '../lib/format'

export function InvoicePreview({
  document,
  business,
}: {
  document: DocumentRecord
  business: BusinessProfile
}) {
  const totals = computeTotals(document)
  const accent = business.accentColor || '#C4784A'
  const methods = business.paymentMethods.filter((m) => m.enabled)

  return (
    <article className={`preview ${business.template}`} style={{ ['--accent' as string]: accent }}>
      {business.template === 'modern' ? (
        <div className="preview-banner" style={{ background: accent }}>
          <div className="row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <h2>{business.name || 'Invoice Maker'}</h2>
              <div>{docLabel(document.type)} {document.number}</div>
            </div>
            {business.logo ? <img className="logo" src={business.logo} alt="" /> : null}
          </div>
        </div>
      ) : (
        <div className="row" style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <h2 style={{ color: business.template === 'classic' ? accent : undefined }}>{business.name || 'Invoice Maker'}</h2>
            <div className="muted">{docLabel(document.type)} {document.number}</div>
          </div>
          {business.logo ? <img className="logo" src={business.logo} alt="" /> : null}
        </div>
      )}

      <p className="small muted">
        {[business.address, business.email, business.phone, business.website].filter(Boolean).join(' · ')}
      </p>

      <div className="preview-bill">
        <div>
          <div className="label">Bill to</div>
          <strong>{document.client.name || 'Client'}</strong>
          <div className="small">{document.client.company}</div>
          <div className="small">{document.client.address}</div>
          <div className="small">{document.client.email}</div>
          <div className="small">{document.client.phone}</div>
        </div>
        <div>
          <div className="label">Details</div>
          <div className="small">Issued {formatDate(document.issueDate)}</div>
          {document.type === 'invoice' ? <div className="small">Due {formatDate(document.dueDate)}</div> : null}
          <div className="small">{termsLabel(document.paymentTerms)}</div>
          {document.convertedFrom ? <div className="small">From {document.convertedFrom}</div> : null}
        </div>
      </div>

      <div className="preview-table-wrap">
      <table>
        <thead>
          <tr>
            <th>Item</th>
            <th className="num">Qty</th>
            <th className="num">Rate</th>
            <th className="num">Amount</th>
          </tr>
        </thead>
        <tbody>
          {document.items.map((item) => (
            <tr key={item.id}>
              <td>
                <strong>{item.name || 'Item'}</strong>
                {item.description ? <div className="small muted">{item.description}</div> : null}
              </td>
              <td className="num">{item.quantity} {item.unit}</td>
              <td className="num">{money(item.unitPrice, business)}</td>
              <td className="num">{money(lineTotal(item), business)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      </div>

      <div className="totals">
        <div><span>Subtotal</span><span>{money(totals.subtotal, business)}</span></div>
        {totals.discount > 0 ? <div><span>Discount</span><span>-{money(totals.discount, business)}</span></div> : null}
        <div>
          <span>{document.taxMode === 'inclusive' ? 'Tax included' : 'Tax'} ({document.taxRate || 0}%)</span>
          <span>{money(totals.tax, business)}</span>
        </div>
        {totals.shipping > 0 ? <div><span>Shipping / fee</span><span>{money(totals.shipping, business)}</span></div> : null}
        <div className="grand" style={{ color: accent }}><span>Total</span><span>{money(totals.total, business)}</span></div>
        {document.type === 'invoice' ? (
          <>
            <div><span>Amount paid</span><span>{money(totals.amountPaid, business)}</span></div>
            <div className="grand"><span>Balance due</span><span>{money(totals.balance, business)}</span></div>
          </>
        ) : null}
      </div>

      {methods.length ? (
        <div style={{ marginTop: 16 }}>
          <div className="label">Payment methods</div>
          {methods.map((method) => (
            <div key={method.id} className="small">
              <strong>{method.label}</strong>{method.details ? ` — ${method.details}` : ''}
            </div>
          ))}
        </div>
      ) : null}

      {document.notes ? (
        <div style={{ marginTop: 16 }}>
          <div className="label">Notes</div>
          <div className="small">{document.notes}</div>
        </div>
      ) : null}

      {business.signature ? (
        <div style={{ marginTop: 16 }}>
          <img className="sign" src={business.signature} alt="Signature" />
          <div className="small muted">Authorized signature</div>
        </div>
      ) : null}
    </article>
  )
}
