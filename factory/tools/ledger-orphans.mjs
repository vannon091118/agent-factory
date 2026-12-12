// Waisen im Ledger: XP-Zeilen ohne Job-Beleg.
//
// `deleteSession` setzt `progression_ledger.ref_id` auf NULL und loescht danach
// die Job-Zeile. Die XP-Summe bleibt, der Beleg nicht. Es gibt keinen
// Nachbuch-Pfad. Dieses Werkzeug zaehlt den Schaden je Rolle und Agent — es
// repariert nichts. Ob Jobs archiviert oder Loeschungen verweigert werden,
// entscheidet der Eigentuemer (todo.md), nicht dieses Skript.
//
// Aufruf: `node factory/tools/ledger-orphans.mjs [--json]`.
import { pathToFileURL } from 'node:url'
import { all } from '../lib/db.mjs'

export function orphanLedgerRows() {
  return all(`
    SELECT role, COALESCE(agent_id, '') AS agent_id, COUNT(*) AS rows, COALESCE(SUM(xp_delta), 0) AS xp
    FROM progression_ledger
    WHERE ref_id IS NULL
    GROUP BY role, COALESCE(agent_id, '')
    ORDER BY role, agent_id
  `).map((row) => ({
    role: String(row.role),
    agentId: String(row.agent_id || ''),
    rows: Number(row.rows),
    xp: Number(row.xp),
  }))
}

export function orphanLedgerSummary(rows = orphanLedgerRows()) {
  return rows.reduce((sum, row) => ({ rows: sum.rows + row.rows, xp: sum.xp + row.xp }), { rows: 0, xp: 0 })
}

export function formatOrphanLedger(rows = orphanLedgerRows()) {
  const lines = ['role\tagent_id\tzeilen\txp_delta']
  for (const row of rows) lines.push(`${row.role}\t${row.agentId || '-'}\t${row.rows}\t${row.xp}`)
  const total = orphanLedgerSummary(rows)
  lines.push(`gesamt\t-\t${total.rows}\t${total.xp}`)
  return lines.join('\n')
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const rows = orphanLedgerRows()
  if (process.argv.includes('--json')) {
    console.log(JSON.stringify({ rows, total: orphanLedgerSummary(rows) }, null, 2))
  } else {
    console.log(formatOrphanLedger(rows))
  }
}
