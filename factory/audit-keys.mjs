#!/usr/bin/env node
// Optionaler Key-Audit von der Kommandozeile: `npm run keys:audit`.
// Prueft jeden gespeicherten Key einzeln und legt Zeitstempel + Fingerprint in
// SQLite ab. Werte erscheinen nie in der Ausgabe.
import { keyValidity, runKeyAudit } from './lib/key-audit.mjs'

const args = process.argv.slice(2)
const value = (name) => {
  const index = args.indexOf(`--${name}`)
  return index >= 0 ? String(args[index + 1] || '').trim() : ''
}

if (args.includes('--help') || args.includes('-h')) {
  console.log([
    'keys:audit - jeden gespeicherten API-Key einzeln pruefen',
    '',
    'Optionen:',
    '  --provider <id>   nur diesen Provider (Default: alle konfigurierten)',
    '  --model <id>      Modell fuer den Chat-Call (Default: Provider-Default)',
    '  --json            Rohbericht statt Zeilen',
    '  --history         nur die gespeicherte Langzeit-Gueltigkeit zeigen',
    '',
    'Exit 0 = kein Key ungueltig, 1 = mindestens ein Key ungueltig.',
  ].join('\n'))
  process.exit(0)
}

if (args.includes('--history')) {
  const report = keyValidity()
  console.log(report.keys.length
    ? report.keys.map((entry) =>
      `${entry.current.padEnd(11)} ${entry.provider}/${entry.keyName} ${entry.fingerprint} ` +
      `zuletzt ${entry.lastCheckedAt} (${entry.validCount}/${entry.checks} gueltig)`).join('\n')
    : 'keine Pruefungen gespeichert')
  process.exit(0)
}

let result
try {
  result = await runKeyAudit({ provider: value('provider') || null, model: value('model') || null })
} catch (error) {
  // Ein laufender Daemon kann die Schreibsperre halten; das ist kein Bug,
  // sondern ein spaeterer Versuch.
  console.error(`Audit nicht ausgefuehrt: ${error.message}`)
  process.exit(2)
}

if (args.includes('--json')) {
  console.log(JSON.stringify(result, null, 2))
} else {
  for (const row of result.results) {
    console.log(`${row.verdict.padEnd(11)} ${row.provider}/${row.keyName}#${row.keyIndex} ${row.fingerprint} ` +
      `chat=${row.chatStatus ?? '-'} models=${row.modelsStatus ?? '-'} ${row.latencyMs ?? '-'}ms ${row.checkedAt}`)
  }
  for (const entry of result.skipped) console.log(`uebersprungen ${entry.provider}: ${entry.reason}`)
  console.log(`\n${result.summary.keys} Keys · ${result.summary.valid} gueltig · ${result.summary.invalid} ungueltig · ` +
    `${result.summary.unreachable} nicht erreichbar · ${result.summary.unknown} unklar`)
}

process.exit(result.summary.invalid > 0 ? 1 : 0)
