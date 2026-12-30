import { useMemo } from 'react'
import { computeTotals, effectiveStatus, isOutstanding } from '../lib/calc'
import { money, monthKey, monthLabel } from '../lib/format'
import { useStore } from '../store'

export function ReportsView() {
  const store = useStore()
  const invoices = store.documents.filter((d) => d.type === 'invoice')

  const summary = useMemo(() => {
    let paid = 0
    let outstanding = 0
    let overdue = 0
    const monthly = new Map<string, number>()
    const perClient = new Map<string, { name: string; total: number; paid: number }>()

    invoices.forEach((doc) => {
      const totals = computeTotals(doc)
      paid += totals.amountPaid
      if (isOutstanding(doc)) outstanding += totals.balance
      if (effectiveStatus(doc) === 'overdue') overdue += totals.balance
      if (totals.amountPaid > 0) {
        const key = monthKey(doc.paidAt?.slice(0, 10) || doc.issueDate)
        monthly.set(key, (monthly.get(key) || 0) + totals.amountPaid)
      }
      const name = doc.client.name || doc.client.company || 'Unassigned'
      const current = perClient.get(name) || { name, total: 0, paid: 0 }
      current.total += totals.total
      current.paid += totals.amountPaid
      perClient.set(name, current)
    })

    return {
      paid,
      outstanding,
      overdue,
      monthly: [...monthly.entries()].sort((a, b) => b[0].localeCompare(a[0])),
      perClient: [...perClient.values()].sort((a, b) => b.total - a.total),
    }
  }, [invoices])

  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <h1>Reports</h1>
          <p>Paid, outstanding, and overdue balances from invoices on this device.</p>
        </div>
      </div>
      <div className="stat-grid">
        <div className="stat paid"><span>Total paid</span><strong>{money(summary.paid, store.business)}</strong></div>
        <div className="stat out"><span>Outstanding</span><strong>{money(summary.outstanding, store.business)}</strong></div>
        <div className="stat over"><span>Overdue</span><strong>{money(summary.overdue, store.business)}</strong></div>
      </div>
      <section className="card">
        <h3>Monthly revenue</h3>
        {summary.monthly.length === 0 ? <p className="muted">No payments recorded yet.</p> : summary.monthly.map(([key, value]) => (
          <div key={key} className="row" style={{ justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--line)' }}>
            <span>{monthLabel(key)}</span>
            <strong>{money(value, store.business)}</strong>
          </div>
        ))}
      </section>
      <section className="card">
        <h3>Per-client totals</h3>
        {summary.perClient.length === 0 ? <p className="muted">No invoices yet.</p> : summary.perClient.map((row) => (
          <div key={row.name} className="row" style={{ justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--line)' }}>
            <span>{row.name}</span>
            <strong>{money(row.total, store.business)}</strong>
          </div>
        ))}
      </section>
    </div>
  )
}
