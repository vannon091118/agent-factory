#!/usr/bin/env node
// Testzahlen in Dokumenten kommen aus dem Messartefakt, nicht aus der Hand.
// Quelle ist `docs/audits/testkette/metrics.json`; geschrieben wird nur der
// markierte Block. `--check` ist das Gate, `--write` der Generator.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(here, '../..')
const METRICS = 'docs/audits/testkette/metrics.json'
const START = '<!-- testnumbers:start -->'
const END = '<!-- testnumbers:end -->'
const TARGETS = ['CHANGELOG.md', 'factory/README.md']
const nf = new Intl.NumberFormat('de-DE')

const abs = (rel) => path.join(root, rel)
const read = (rel) => fs.readFileSync(abs(rel), 'utf8')

function loadMetrics() {
  if (!fs.existsSync(abs(METRICS))) throw new Error(`${METRICS} fehlt; npm run docs:metrics`)
  const m = JSON.parse(read(METRICS))
  for (const key of ['measuredAt', 'rotation']) {
    if (typeof m[key] !== 'string' || !m[key]) throw new Error(`${METRICS}: ${key} fehlt`)
  }
  for (const key of ['nativeExpected', 'pass', 'fail', 'notRun']) {
    if (!Number.isFinite(m[key])) throw new Error(`${METRICS}: ${key} ist keine Zahl`)
  }
  return m
}

export function renderTestNumbers(m) {
  return [
    START,
    `**Letzter Teststand (${m.measuredAt}):** ${nf.format(m.pass)} PASS · ${nf.format(m.fail)} FAIL · ${nf.format(m.notRun)} nicht gelaufen · native_expected ${nf.format(m.nativeExpected)} · Rotation ${m.rotation}. Quelle: \`${METRICS}\`.`,
    END,
  ].join('\n')
}

// Ein Windows-Checkout liefert CRLF; der erzeugte Block nutzt LF. Der Inhalt
// ist derselbe, deshalb vergleicht `--check` ohne Zeilenendungen. Vorher war
// die Pruefung auf jedem CRLF-Baum rot, ohne dass eine Zahl falsch war.
const eolFree = (text) => String(text).replace(/\r\n/g, '\n')

function replaceBlock(doc, block) {
  const start = doc.indexOf(START)
  const end = doc.indexOf(END, start + START.length)
  if (start < 0 || end < 0) throw new Error(`Marker ${START} / ${END} fehlen`)
  return doc.slice(0, start) + block + doc.slice(end + END.length)
}

function main() {
  const write = process.argv.includes('--write')
  const m = loadMetrics()
  const block = renderTestNumbers(m)
  let faults = 0
  for (const rel of TARGETS) {
    const doc = read(rel)
    if (write) {
      const next = replaceBlock(doc, block)
      if (next !== doc) fs.writeFileSync(abs(rel), next)
      console.log(`WRITE  ${rel}`)
      continue
    }
    const start = doc.indexOf(START)
    const end = doc.indexOf(END, start + START.length)
    if (start < 0 || end < 0) {
      console.error(`FAIL  ${rel}: Marker fehlen`)
      faults += 1
      continue
    }
    const current = doc.slice(start, end + END.length)
    if (eolFree(current) !== eolFree(block)) {
      console.error(`FAIL  ${rel}: Testzahlen sind veraltet; npm run docs:numbers`)
      faults += 1
    } else {
      console.log(`PASS  ${rel}: Testzahlen aus ${METRICS}`)
    }
  }
  if (faults) process.exitCode = 1
}

main()
