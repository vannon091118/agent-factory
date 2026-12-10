// Misst die Tail-Streuung des CVaR ueber eine wachsende Stichprobe.
//
// Frage: ab welchem n aendert sich `cvar` beim naechsten Lauf um weniger als
// `CVAR_STABILITY_EPSILON`? Die Zeilen entstehen durch dieselbe Buchung wie im
// Betrieb (`recordAgentWorkTelemetry`), nicht durch direktes INSERT. Ohne
// Provider-Keys sind das synthetische Laeufe durch den echten Pfad; der Bericht
// nennt das ausdruecklich, damit niemand sie fuer Betriebsmessungen haelt.
//
// Aufruf: node factory/tools/cvar-sample-size.mjs [--write]
// Writes: docs/audits/analytics/cvar-stichprobe.md (mit --write)
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
const DOC = 'docs/audits/analytics/cvar-stichprobe.md'
const CASES = 40
const BAD_EVERY = 4

// Drei schlechte Sorten und zwei gute, damit der Tail nicht aus identischen
// Werten besteht: ein konstanter Tail kann per Konstruktion nicht schwanken und
// waere als Stabilitaetsbeweis wertlos.
// Die drei Sorten liegen laut Signalformel auf verschiedenen Grundwerten:
// gesperrt 0.20, Warnung 0.34 + Contract 0.08, fehlgeschlagen 0.06.
const BAD_VARIANTS = [
  { state: 'blocked', status: 'blocked', exit: 96, contract: '' },
  { state: 'complete', status: 'complete_with_errors', exit: 0, contract: { role: 'editor', status: 'complete_with_errors' } },
  { state: 'failed', status: 'failed', exit: 1, contract: '' },
]

const TMP = mkdtempSync(path.join(os.tmpdir(), 'factory-cvar-'))
process.env.FACTORY_DATA_DIR = TMP
process.env.FACTORY_DB = path.join(TMP, 'cvar.db')

const { run, closeDb } = await import('../lib/db.mjs')
const { recordAgentWorkTelemetry } = await import('../lib/skill-telemetry.mjs')
const { cvarLowerTail } = await import('../lib/analytics/risk.mjs')
const { CVAR_STABILITY_EPSILON, cvarStability, CVAR_MIN_SAMPLES } = await import('../lib/analytics/risk.mjs')

const now = new Date().toISOString()
const stamp = now.slice(0, 10)

try {
  run("INSERT INTO agents (id, role, owner, state, jobs, tokens, created_at) VALUES ('ag-cvar', 'editor', 'messwerkzeug', 'active', 0, 0, ?)", now)
  const scores = []
  for (let index = 1; index <= CASES; index += 1) {
    const bad = index % BAD_EVERY === 0
    const variant = BAD_VARIANTS[(index / BAD_EVERY - 1) % BAD_VARIANTS.length]
    const thinGood = index % 7 === 0
    const job = bad
      ? {
          id: `cvar-job-${index}`, agent_id: 'ag-cvar', role: 'editor', job_kind: 'work',
          ...variant,
          task: 'Synthetischer Sperrfall fuer die Tail-Messung.',
          started_at: now, finished_at: now, created_at: now,
          contract: JSON.stringify(variant.contract),
        }
      : {
          id: `cvar-job-${index}`, agent_id: 'ag-cvar', role: 'editor', job_kind: 'work',
          state: 'complete', status: 'complete', exit: 0,
          task: 'Synthetischer Erfolgsfall fuer die Tail-Messung in factory/lib/analytics/risk.mjs.',
          started_at: now, finished_at: now, created_at: now,
          contract: JSON.stringify({
            role: 'editor', status: 'complete', summary: 'Synthetischer Lauf.',
            evidence: thinGood
              ? ['factory/lib/analytics/risk.mjs:1']
              : ['factory/lib/analytics/risk.mjs:1', 'npm run test', 'suite gruen', 'log sauber'],
          }),
        }
    const booked = recordAgentWorkTelemetry(job, { agentId: 'ag-cvar' })
    scores.push(Number(booked.quality_score))
  }
  const stability = cvarStability(scores)
  const overall = cvarLowerTail(scores)
  const sorted = [...scores].sort((a, b) => a - b)
  const median = sorted.length % 2
    ? sorted[(sorted.length - 1) / 2]
    : (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2

  const withValue = stability.measured
  const last = withValue.at(-1)
  const stable = stability.stableFrom
  const lines = [
    '# CVaR: Tail-Streuung und Mindeststichprobe',
    '',
    `Gemessen am ${stamp} von \`factory/tools/cvar-sample-size.mjs\`.`,
    `Quelle: \`${DOC}\` (erzeugt mit \`--write\`), nicht von Hand gepflegt.`,
    '',
    '## Was hier gemessen wurde — und was nicht',
    '',
    `Die ${CASES} Zeilen entstehen durch dieselbe Buchung wie im Betrieb`,
    '(`recordAgentWorkTelemetry`), nicht durch direktes INSERT. Ohne API-Key',
    'liefert die Fabrik keine echten Modell-Laeufe: das sind **synthetische',
    'Laeufe durch den echten Pfad**, keine Betriebsmessung. Jeder vierte Lauf ist',
    'schlecht, im Wechsel: gesperrt ohne Contract, gesperrt mit Contract-Feldern,',
    'Warnung mit duennem Nachweis. Von den guten Laeufen hat jeder siebte nur',
    'einen Evidence-Eintrag statt vier. Der Tail besteht damit aus drei',
    'verschiedenen Werten und kann wirklich schwanken.',
    '',
    `Stabilitaetsschwelle: \`CVAR_STABILITY_EPSILON = ${CVAR_STABILITY_EPSILON}\` (ein`,
    'Prozentpunkt im schlechtesten Tail).',
    '',
    '## Kennzahlen des Laufs',
    '',
    `- median: ${median.toFixed(4)}`,
    `- CVaR (Tail ${Math.round(overall.alpha * 100)} %, ${overall.tail} Zeilen): ${overall.value}`,
    `- Messungen mit Wert: ${withValue.length} von ${CASES}; davor \`null\` wegen Mindeststichprobe ${CVAR_MIN_SAMPLES}`,
    `- letzte Aenderung bei n=${last?.n}: ${last?.delta === null ? '—' : last.delta}`,
    `- stabil ab n: ${stable === null ? '**nicht erreicht** (jede weitere Zeile bewegt den Tail noch)' : stable}`,
    '',
    '## Tabelle',
    '',
    '| n | cvar | delta zum vorherigen n |',
    '|---:|---:|---:|',
    ...stability.rows.map((row) => `| ${row.n} | ${row.cvar === null ? 'null' : row.cvar} | ${row.delta === null ? '—' : row.delta} |`),
    '',
    '## Was daraus fuer die Mindeststichprobe folgt',
    '',
    stable !== null && stable >= CASES
      ? [
          `Die Schwelle liegt am Rand der Stichprobe (${stable} von ${CASES}). Mehr Zeilen`,
          'koennten sie weiter verschieben; die Zahl ist eine Messung mit Datum und',
          'keine Wahrheit. Sie steht als `CVAR_MIN_SAMPLES` in `analytics/risk.mjs`,',
          'und nur diese Konstante folgt dem Werkzeug — die Formel bleibt unberuehrt.',
        ].join('\n')
      : stable === null
      ? [
          `Ein einzelner gesperrter Lauf unter vier verschiebt den Tail weiter um`,
          `mehr als ${CVAR_STABILITY_EPSILON}. Bei dieser Mischung ist kein n unter ${CASES} stabil;`,
          'die Zahl schwankt also auch oberhalb der Mindeststichprobe mit jeder',
          'weiteren Zeile. **Die Mindeststichprobe 20 bleibt deshalb eine Setzung**',
          'und ist hier nicht als gemessen belegt. Wer sie erhoehen will, braucht',
          'einen Lauf mit echten Modell-Ergebnissen (siehe `todo.md`).',
        ].join('\n')
      : [
          `Ab n=${stable} bleibt jede weitere Aenderung unter ${CVAR_STABILITY_EPSILON}. Die`,
          `Mindeststichprobe ${CVAR_MIN_SAMPLES} liegt ${stable <= CVAR_MIN_SAMPLES ? 'damit auf der sicheren Seite' : '**darunter**'}`,
          `und ist für diese Mischung ${stable <= CVAR_MIN_SAMPLES ? 'ausreichend' : 'zu klein'}.`,
        ].join('\n'),
    '',
  ]
  const text = `${lines.join('\n')}\n`
  process.stdout.write(text)
  if (process.argv.includes('--write')) {
    const target = path.join(ROOT, DOC)
    mkdirSync(path.dirname(target), { recursive: true })
    writeFileSync(target, text)
    console.log(`[cvar-sample-size] geschrieben: ${DOC}`)
  } else {
    console.log('[cvar-sample-size] Lauf ohne --write; Doku unveraendert.')
  }
} finally {
  closeDb()
  try { rmSync(TMP, { recursive: true, force: true }) } catch {}
}
