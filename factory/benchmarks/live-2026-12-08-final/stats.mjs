// Reproduzierbare Auswertung der Endstand-Rohlogs. Keine neue Messung, nur
// Median/IQR/Bootstrap aus genau den Dateien, die im selben Ordner liegen.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const DIR = path.dirname(fileURLToPath(import.meta.url))
const read = (name) => fs.readFileSync(path.join(DIR, name), 'utf8').trim().split('\n').filter(Boolean).map((line) => JSON.parse(line))
const valid = (row) => (row.state === 'complete' || row.state === 'complete_with_errors') && row.exit === 0 && !row.failed
const newRows = read('new.jsonl').filter(valid)
const baseRows = read('base.jsonl').filter(valid)
const attempts = read('base-attempts.jsonl')
const q = (values, p) => {
  const a = values.slice().sort((x, y) => x - y)
  const at = (a.length - 1) * p
  const lo = Math.floor(at)
  const hi = Math.ceil(at)
  return a[lo] + (a[hi] - a[lo]) * (at - lo)
}
const median = (a) => q(a, 0.5)
const iqr = (a) => [q(a, 0.25), q(a, 0.75)]
const mean = (a) => a.reduce((sum, value) => sum + value, 0) / a.length
const sd = (a) => Math.sqrt(a.reduce((sum, value) => sum + (value - mean(a)) ** 2, 0) / (a.length - 1))
const bootstrap = (a, b) => {
  let seed = 123456789
  const random = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0
    return seed / 2 ** 32
  }
  const diffs = []
  for (let i = 0; i < 10000; i += 1) {
    const aa = Array.from({ length: a.length }, () => a[Math.floor(random() * a.length)])
    const bb = Array.from({ length: b.length }, () => b[Math.floor(random() * b.length)])
    diffs.push(median(bb) - median(aa))
  }
  diffs.sort((x, y) => x - y)
  return [diffs[250], diffs[9750]]
}
const metric = (key) => {
  const a = newRows.map((row) => row[key])
  const b = baseRows.map((row) => row[key])
  const ci = bootstrap(a, b)
  return {
    key,
    n: [a.length, b.length],
    new: { median: median(a), iqr: iqr(a), min: Math.min(...a), max: Math.max(...a), mean: mean(a), sd: sd(a) },
    base: { median: median(b), iqr: iqr(b), min: Math.min(...b), max: Math.max(...b), mean: mean(b), sd: sd(b) },
    diffMedian: median(b) - median(a),
    diffCi95: ci,
    outsideSpread: ci[0] > 0,
  }
}
console.log(JSON.stringify({
  runs: {
    new: newRows.length,
    base: baseRows.length,
    baseAttempts: attempts.length,
    baseAttemptStates: attempts.map((row) => `${row.run}:${row.state}`),
  },
  metrics: [metric('ms'), metric('tokens')],
}, null, 2))
