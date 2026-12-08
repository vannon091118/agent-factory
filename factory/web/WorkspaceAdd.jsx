import React, { useEffect, useRef, useState } from 'react'

function folderName(value) {
  const parts = String(value || '').split(/[\\/]/).filter(Boolean)
  return parts.length ? parts[parts.length - 1] : ''
}

function cleanName(value) {
  return String(value || '')
    .replace(/[^A-Za-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64)
}

function joinFolder(base, name) {
  const root = String(base || '')
  return root.includes('\\')
    ? `${root.replace(/[\\/]+$/, '')}\\${name}`
    : `${root.replace(/\/+$/, '')}/${name}`
}

export function WorkspaceAdd({ store, open, initialPath = '', initialName = '', notice = '', onClose }) {
  const [step, setStep] = useState('pick')
  const [path, setPath] = useState('')
  const [listing, setListing] = useState({ path: '', parent: null, entries: [], total: 0, truncated: false })
  const [selectedPath, setSelectedPath] = useState('')
  const [name, setName] = useState('')
  const [nameTouched, setNameTouched] = useState(false)
  const [readOnly, setReadOnly] = useState(true)
  const [writeAck, setWriteAck] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const pathRef = useRef(null)
  const nameRef = useRef(null)
  const windowRef = useRef(null)
  const loadSeq = useRef(0)

  const load = async (target = '') => {
    const seq = ++loadSeq.current
    setBusy(true)
    setError('')
    try {
      const next = await store.browseWorkspace(target)
      if (seq !== loadSeq.current) return
      setListing(next)
      setPath(next.path || '')
    } catch (err) {
      if (seq !== loadSeq.current) return
      setError(err.message || 'Ordner konnte nicht gelesen werden')
      // Kein Baum unter falschem Pfad: der zuletzt gueltige Ordner bleibt die
      // sichtbare Wahrheit, der Fehler steht separat daneben.
      setPath(listing.path || '')
    } finally {
      if (seq === loadSeq.current) setBusy(false)
    }
  }

  useEffect(() => {
    if (!open) return
    setStep('pick')
    setSelectedPath('')
    setReadOnly(true)
    setWriteAck(false)
    setError('')
    setBusy(false)
    setName(cleanName(initialName) || '')
    setNameTouched(false)
    setPath(initialPath || '')
    const previousFocus = document.activeElement
    void load(initialPath || '')
    requestAnimationFrame(() => pathRef.current?.focus?.())
    // Der Dialog wird pro Oeffnen neu aufgesetzt; ein Wechsel des Startpfads
    // waehrend einer offenen Auswahl darf den Baum nicht unter dem Nutzer
    // austauschen.
    return () => {
      loadSeq.current += 1
      previousFocus?.focus?.()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  if (!open) return null

  const chooseCurrent = () => {
    if (!listing.path) return
    setSelectedPath(listing.path)
    // Ein automatisch vorgeschlagener Name folgt dem Ordner. Ein vom Nutzer
    // editierter Name bleibt stehen, auch wenn er spaeter den Ordner wechselt.
    setName((current) => (nameTouched && current.trim() ? current : cleanName(folderName(listing.path))))
    setStep('confirm')
    requestAnimationFrame(() => nameRef.current?.focus?.())
  }

  const trapDialogKeys = (event) => {
    if (event.key === 'Escape') { onClose?.(); return }
    if (event.key !== 'Tab') return
    const focusables = [...(windowRef.current?.querySelectorAll(
      'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href]',
    ) || [])].filter((node) => node.offsetParent !== null)
    if (!focusables.length) return
    const first = focusables[0]
    const last = focusables[focusables.length - 1]
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault()
      first.focus()
    }
  }

  const openTypedPath = (typed = null) => {
    // Beim Enter direkt nach dem Tippen ist der React-State noch nicht neu
    // gerendert. Der frische Input-Wert steht bereits im Event/DOM.
    const target = String(typed ?? pathRef.current?.value ?? path ?? '').trim()
    if (!target || target === listing.path) return
    void load(target)
  }

  const submit = async () => {
    if (busy || !selectedPath) return
    if (!name.trim()) { setError('Workspace-Name fehlt'); return }
    if (!readOnly && !writeAck) { setError('Schreibzugriff ist nicht bestaetigt'); return }
    setBusy(true)
    setError('')
    try {
      await store.registerWorkspace({
        name: name.trim(),
        path: selectedPath,
        readOnly,
        confirmWritable: writeAck,
      })
      onClose?.()
    } catch (err) {
      setError(err.message || 'Workspace konnte nicht registriert werden')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div
      className="workspace-overlay"
      id="workspace-add"
      role="dialog"
      aria-modal="true"
      aria-labelledby="workspace-add-title"
      onClick={(event) => { if (event.target.id === 'workspace-add') onClose?.() }}
      onKeyDown={trapDialogKeys}
    >
      <div className="workspace-window" ref={windowRef}>
        <header>
          <div>
            <span className="label">Workspace-Registry</span>
            <h2 id="workspace-add-title">{step === 'pick' ? 'Ordner auswählen' : 'Workspace bestätigen'}</h2>
          </div>
          <button className="ghost" type="button" onClick={() => onClose?.()} aria-label="Workspace-Dialog schließen">esc</button>
        </header>

        {step === 'pick' ? (
          <div className="workspace-body">
            <p className="workspace-hint">
              Wähle einen Ordner im serverseitigen Baum dieses Rechners. Der Pfad wird erst
              nach der Bestätigung registriert; bestehende Rechte und Schreibgrenzen bleiben unverändert.
            </p>
            {notice ? <p className="workspace-notice" role="status">{notice}</p> : null}
            <div className="workspace-pathrow">
              <input
                ref={pathRef}
                id="workspace-path"
                aria-label="Ordnerpfad"
                value={path}
                onChange={(event) => setPath(event.target.value)}
                onKeyDown={(event) => { if (event.key === 'Enter') openTypedPath(event.currentTarget.value) }}
                placeholder="Absoluter Pfad, z. B. C:\\Projekte\\Mein-Projekt"
                spellCheck="false"
                autoComplete="off"
              />
              <button className="ghost" type="button" onClick={() => openTypedPath()} disabled={busy}>Öffnen</button>
            </div>

            <div className="workspace-crumbs">
              <button
                className="ghost"
                type="button"
                disabled={busy || !listing.parent}
                onClick={() => load(listing.parent)}
              >
                ↑ übergeordnet
              </button>
              <span className="workspace-current" title={listing.path}>{listing.path || '—'}</span>
            </div>

            <div className="workspace-dirlist" aria-label="Unterordner">
              {listing.entries.length ? listing.entries.map((entry) => (
                <button
                  key={entry}
                  type="button"
                  className="workspace-dir"
                  disabled={busy}
                  onClick={() => load(joinFolder(listing.path, entry))}
                  title={entry}
                >
                  <span aria-hidden="true">▸</span>
                  <span>{entry}</span>
                </button>
              )) : (
                <div className="workspace-empty">{busy ? 'Lese Ordner …' : 'Keine Unterordner'}</div>
              )}
            </div>

            {listing.truncated ? (
              <p className="workspace-hint">Nur die ersten {listing.entries.length} von {listing.total} Ordnern werden angezeigt.</p>
            ) : null}
            {error ? <p className="workspace-error" role="alert">{error}</p> : null}

            <div className="workspace-actions">
              <button type="button" className="ghost" onClick={() => onClose?.()}>Abbrechen</button>
              <button type="button" className="primary" disabled={busy || !listing.path} onClick={chooseCurrent}>
                Diesen Ordner wählen
              </button>
            </div>
          </div>
        ) : (
          <div className="workspace-body">
            <p className="workspace-hint">
              Der Ordner wird als erlaubter Workspace registriert. Der Pfad ist danach
              serverseitig gebunden; die Auswahl in der Sidebar zeigt nur Name und Modus.
            </p>
            <div className="workspace-review" id="workspace-review">
              <span className="workspace-review-label">Ordner</span>
              <code>{selectedPath}</code>
            </div>
            <label className="workspace-field" htmlFor="workspace-name">
              <span>Projekt / Label</span>
              <input
                ref={nameRef}
                id="workspace-name"
                value={name}
                onChange={(event) => { setNameTouched(true); setName(cleanName(event.target.value)) }}
                maxLength={64}
                placeholder="z. B. Mein-Projekt"
                autoComplete="off"
              />
            </label>
            <label className="workspace-check">
              <input
                type="checkbox"
                checked={readOnly}
                onChange={(event) => { setReadOnly(event.target.checked); if (event.target.checked) setWriteAck(false) }}
              />
              <span>Nur lesen (empfohlen)</span>
            </label>
            {!readOnly ? (
              <label className="workspace-check workspace-write">
                <input type="checkbox" checked={writeAck} onChange={(event) => setWriteAck(event.target.checked)} />
                <span>Ich bestätige Schreibzugriff auf diesen Ordner. Agenten dürfen dort nur mit der Rollen- und Freigabeprüfung schreiben.</span>
              </label>
            ) : null}
            {error ? <p className="workspace-error" role="alert">{error}</p> : null}
            <div className="workspace-actions">
              <button type="button" className="ghost" onClick={() => setStep('pick')}>Zurück</button>
              <button
                type="button"
                className="primary"
                disabled={busy || !name.trim() || (!readOnly && !writeAck)}
                onClick={submit}
              >
                {busy ? 'Registriere …' : 'Workspace registrieren'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
