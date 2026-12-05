// Standard-Verifikation: E2E + Rotation, Rotations-State/Fehler-Hook und der
// run-all-Fehlerpfad laufen immer mit. Ein Teil darf den naechsten nicht
// verschlucken; der Exit ist rot, sobald ein Teil rot ist.
import { spawnSync } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const parts = ['run-all.mjs', 'rotation-state.mjs', 'run-all-self.mjs']
let failed = false
for (const part of parts) {
  const result = spawnSync(process.execPath, [path.join(here, part)], {
    stdio: 'inherit',
    env: process.env,
    timeout: 300000,
  })
  if (result.error) {
    console.error(`Verifikation ${part} konnte nicht starten: ${result.error.message}`)
    failed = true
  } else if (result.status !== 0) {
    failed = true
  }
}

// Die drei neuen Ketten werden im Standardlauf zusaetzlich gepinnt, damit ein
// zufaelliger Rotationszeiger sie nicht monatelang verdeckt. Sie laufen durch
// denselben Runner und dieselben realen Pfade wie im Rotationsbetrieb.
for (const caseId of ['session-budget-rebudget', 'compression-rebudget', '429-fallback-persisted']) {
  const result = spawnSync(process.execPath, [path.join(here, 'rotation.mjs')], {
    stdio: 'inherit',
    env: { ...process.env, FACTORY_TEST_CASE_ID: caseId },
    timeout: 120000,
  })
  if (result.error) {
    console.error(`Neuer Rotationsfall ${caseId} konnte nicht starten: ${result.error.message}`)
    failed = true
  } else if (result.status !== 0) {
    failed = true
  }
}
process.exitCode = failed ? 1 : 0
