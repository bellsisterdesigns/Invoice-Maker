import { useEffect, useMemo, useState } from 'react'
import { ClientView } from './views/ClientView'
import { ClientsView } from './views/ClientsView'
import { DetailView } from './views/DetailView'
import { DocumentsView } from './views/DocumentsView'
import { EditorView } from './views/EditorView'
import { ItemsView } from './views/ItemsView'
import { ReportsView } from './views/ReportsView'
import { SettingsView } from './views/SettingsView'
import { readSharePayload } from './lib/share'
import { useDocument, useStore } from './store'

type Tab = 'invoices' | 'estimates' | 'clients' | 'items' | 'reports' | 'settings'

function parseHash() {
  const hash = window.location.hash.replace(/^#/, '')
  if (hash.startsWith('view=')) return { kind: 'view' as const }
  const parts = hash.split('/').filter(Boolean)
  if (parts[0] === 'doc' && parts[1]) return { kind: 'doc' as const, id: parts[1], edit: parts[2] === 'edit' }
  if (parts[0] === 'estimates') return { kind: 'tab' as const, tab: 'estimates' as Tab }
  if (parts[0] === 'clients') return { kind: 'tab' as const, tab: 'clients' as Tab }
  if (parts[0] === 'items') return { kind: 'tab' as const, tab: 'items' as Tab }
  if (parts[0] === 'reports') return { kind: 'tab' as const, tab: 'reports' as Tab }
  if (parts[0] === 'settings') return { kind: 'tab' as const, tab: 'settings' as Tab }
  return { kind: 'tab' as const, tab: 'invoices' as Tab }
}

export default function App() {
  const store = useStore()
  const [route, setRoute] = useState(parseHash)
  const [toast, setToast] = useState('')
  const share = useMemo(() => readSharePayload(window.location.hash), [route])
  const docId = route.kind === 'doc' ? route.id : undefined
  const document = useDocument(docId)

  useEffect(() => {
    const onHash = () => {
      setRoute(parseHash())
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  useEffect(() => {
    if (!toast) return
    const t = window.setTimeout(() => setToast(''), 2200)
    return () => window.clearTimeout(t)
  }, [toast])

  function go(hash: string) {
    window.location.hash = hash
  }

  if (share) return <ClientView payload={share} />

  const tab: Tab = route.kind === 'tab' ? route.tab : route.kind === 'doc' && document?.type === 'estimate' ? 'estimates' : 'invoices'

  return (
    <div className="app-shell">
      <header className="topbar no-print">
        <img className="brand-emblem" src="./emblem.png" alt="Plumbing Co. invoice emblem" />
        <div className="brand-copy">
          <strong>Invoice Maker</strong>
          <span>{store.business.name || 'On-device invoicing'}</span>
        </div>
        <button className="icon-btn" onClick={() => go('/settings')} aria-label="Settings">⚙</button>
      </header>

      <main className="main">
        {route.kind === 'doc' && document && route.edit ? (
          <EditorView document={document} onDone={() => go(`/doc/${document.id}`)} />
        ) : null}
        {route.kind === 'doc' && document && !route.edit ? (
          <DetailView
            id={document.id}
            onBack={() => go(document.type === 'estimate' ? '/estimates' : '/invoices')}
            onEdit={() => go(`/doc/${document.id}/edit`)}
            onOpen={(id) => go(`/doc/${id}`)}
            onToast={setToast}
          />
        ) : null}
        {route.kind === 'doc' && !document ? (
          <div className="empty card"><strong>Document not found</strong></div>
        ) : null}
        {route.kind === 'tab' && (tab === 'invoices' || tab === 'estimates') ? (
          <>
            <div className="seg">
              <button className={tab === 'invoices' ? 'active' : ''} onClick={() => go('/invoices')}>Invoices</button>
              <button className={tab === 'estimates' ? 'active' : ''} onClick={() => go('/estimates')}>Estimates</button>
            </div>
            <DocumentsView
              type={tab === 'estimates' ? 'estimate' : 'invoice'}
              onOpen={(id) => go(`/doc/${id}`)}
              onEdit={(id) => go(`/doc/${id}/edit`)}
            />
          </>
        ) : null}
        {route.kind === 'tab' && tab === 'clients' ? <ClientsView onOpenDoc={(id) => go(`/doc/${id}`)} /> : null}
        {route.kind === 'tab' && tab === 'items' ? <ItemsView /> : null}
        {route.kind === 'tab' && tab === 'reports' ? <ReportsView /> : null}
        {route.kind === 'tab' && tab === 'settings' ? <SettingsView onToast={setToast} /> : null}
      </main>

      <nav className="tabbar no-print">
        <button className={tab === 'invoices' || tab === 'estimates' ? 'active' : ''} onClick={() => go('/invoices')}><span className="ico">🧾</span>Docs</button>
        <button className={tab === 'clients' ? 'active' : ''} onClick={() => go('/clients')}><span className="ico">👤</span>Clients</button>
        <button className={tab === 'items' ? 'active' : ''} onClick={() => go('/items')}><span className="ico">🧰</span>Items</button>
        <button className={tab === 'reports' ? 'active' : ''} onClick={() => go('/reports')}><span className="ico">📈</span>Reports</button>
        <button className={tab === 'settings' ? 'active' : ''} onClick={() => go('/settings')}><span className="ico">⚙️</span>Settings</button>
      </nav>

      {toast ? <div className="toast">{toast}</div> : null}
    </div>
  )
}
